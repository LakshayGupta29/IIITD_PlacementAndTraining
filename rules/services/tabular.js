// Lets every "upload a CSV" feature also accept an Excel .xlsx file. An .xlsx is read here and turned into CSV text,
// so the existing CSV code (headers, validation, previews) works on it unchanged. No extra npm package is needed.
// Only the first sheet is used. Old .xls files (the pre-2007 format) are not supported.
import zlib from 'node:zlib';

const MAX_UNZIPPED = 50 * 1024 * 1024;

export function isXlsx(buffer, name = '') {
  const zip = buffer?.length > 4 && buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04;
  return zip && (/\.xlsx$/i.test(name) || !/\.(csv|txt)$/i.test(name));
}

// A file name that is acceptable for a table upload.
export const isTableName = (name = '') => /\.(csv|xlsx)$/i.test(name);

// ---------- minimal ZIP reader (central directory, stored or deflated entries) ----------
function readZip(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('This file is not a valid .xlsx');
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const files = new Map();
  for (let n = 0; n < count; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('This file is not a valid .xlsx');
    const method = buf.readUInt16LE(p + 10);
    const csize = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28), extraLen = buf.readUInt16LE(p + 30), commentLen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen);
    files.set(name, { method, csize, local });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return (name) => {
    const f = files.get(name);
    if (!f) return null;
    const start = f.local + 30 + buf.readUInt16LE(f.local + 26) + buf.readUInt16LE(f.local + 28);
    const raw = buf.subarray(start, start + f.csize);
    if (f.method === 0) return raw.toString('utf8');
    if (f.method === 8) return zlib.inflateRawSync(raw, { maxOutputLength: MAX_UNZIPPED }).toString('utf8');
    throw new Error('This .xlsx uses an unsupported compression');
  };
}

const unescapeXml = (s) => s
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&amp;/g, '&');

// Text inside <t> elements of one <si> or <is>, joining rich-text runs.
const textOf = (xml) => [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => unescapeXml(m[1])).join('');

function colIndex(ref) {
  let n = 0;
  for (const ch of ref.replace(/[^A-Za-z]/g, '').toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

const BUILTIN_DATE_IDS = new Set([14, 15, 16, 17, 18, 19, 20, 21, 22, 45, 46, 47]);
function dateStyles(zipGet) {
  const xml = zipGet('xl/styles.xml');
  const out = new Set();
  if (!xml) return out;
  const custom = new Map();
  for (const m of xml.matchAll(/<numFmt\s[^>]*numFmtId="(\d+)"[^>]*formatCode="([^"]*)"/g)) custom.set(Number(m[1]), unescapeXml(m[2]));
  const cellXfs = /<cellXfs[^>]*>([\s\S]*?)<\/cellXfs>/.exec(xml)?.[1] || '';
  [...cellXfs.matchAll(/<xf\s[^>]*?numFmtId="(\d+)"/g)].forEach((m, i) => {
    const id = Number(m[1]);
    const code = (custom.get(id) || '').replace(/"[^"]*"|\[[^\]]*\]|\\./g, '');
    if (BUILTIN_DATE_IDS.has(id) || (custom.has(id) && /[ymdhs]/i.test(code))) out.add(i);
  });
  return out;
}

const serialToText = (v) => {
  const d = new Date(Math.round((Number(v) - 25569) * 86400000));
  if (Number.isNaN(d.getTime())) return String(v);
  const iso = d.toISOString();
  return Number(v) % 1 === 0 ? iso.slice(0, 10) : iso.slice(0, 19).replace('T', ' ');
};

export function xlsxToRows(buffer) {
  const get = readZip(buffer);
  const shared = [];
  const sst = get('xl/sharedStrings.xml');
  if (sst) for (const m of sst.matchAll(/<si(?:\s[^>]*)?>([\s\S]*?)<\/si>/g)) shared.push(textOf(m[1]));
  const dates = dateStyles(get);

  // First sheet in workbook order.
  let sheetPath = 'xl/worksheets/sheet1.xml';
  const wb = get('xl/workbook.xml'), rels = get('xl/_rels/workbook.xml.rels');
  const first = wb && /<sheet\s[^>]*r:id="([^"]+)"/.exec(wb);
  if (first && rels) {
    const rel = [...rels.matchAll(/<Relationship\s[^>]*>/g)].map((m) => m[0]).find((t) => new RegExp(`Id="${first[1]}"`).test(t));
    const target = rel && /Target="([^"]+)"/.exec(rel)?.[1];
    if (target) sheetPath = target.startsWith('/') ? target.slice(1) : `xl/${target.replace(/^\.\//, '')}`;
  }
  const sheet = get(sheetPath);
  if (!sheet) throw new Error('The first sheet of this .xlsx could not be found');

  const rows = [];
  for (const rm of sheet.matchAll(/<row\b[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const row = [];
    for (const cm of (rm[1] || '').matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attrs = cm[1], inner = cm[2] || '';
      const ref = /\br="([A-Za-z]+\d+)"/.exec(attrs)?.[1];
      const type = /\bt="([^"]+)"/.exec(attrs)?.[1];
      const style = Number(/\bs="(\d+)"/.exec(attrs)?.[1] ?? -1);
      const v = /<v(?:\s[^>]*)?>([\s\S]*?)<\/v>/.exec(inner)?.[1];
      let val = '';
      if (type === 's') val = shared[Number(v)] ?? '';
      else if (type === 'inlineStr') val = textOf(inner);
      else if (type === 'str' || type === 'e') val = v == null ? '' : unescapeXml(v);
      else if (type === 'b') val = v === '1' ? 'TRUE' : 'FALSE';
      else if (v != null) val = dates.has(style) ? serialToText(v) : v;
      const idx = ref ? colIndex(ref) : row.length;
      while (row.length < idx) row.push('');
      row[idx] = val;
    }
    while (row.length && String(row[row.length - 1]).trim() === '') row.pop();
    rows.push(row);
  }
  while (rows.length && !rows[rows.length - 1].length) rows.pop();
  return rows;
}

const csvCell = (v) => (/[",\r\n]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : String(v));

// A Buffer of CSV text for an .xlsx; any other file is returned untouched.
export function toCsvBuffer(buffer, name = '') {
  if (!isXlsx(buffer, name)) return buffer;
  let rows;
  try { rows = xlsxToRows(buffer); } catch (e) { throw new Error(e.message || 'This .xlsx could not be read'); }
  if (!rows.some((r) => r.some((c) => String(c).trim() !== ''))) throw new Error('The spreadsheet is empty');
  return Buffer.from(rows.map((r) => r.map(csvCell).join(',')).join('\n'), 'utf8');
}
