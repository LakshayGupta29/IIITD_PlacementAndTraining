import { parse } from 'csv-parse/sync';

const ROLL_RE = /roll|regist|reg_?no|enrol|usn|student.?id/i;
const EMAIL_RE = /mail/i;
const NAME_RE = /name/i;

export const normRoll = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export const normEmail = (s) => String(s || '').trim().toLowerCase();
export const normName = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

function classifyCell(v) {
  if (v.includes('@')) return 'email';
  if (/[a-z]/i.test(v) && /\d/.test(v) && !/\s/.test(v)) return 'roll';
  if (/^\d{4,}$/.test(v)) return 'roll';
  return 'name';
}

// Reads a CSV of any shape. If the first row looks like a header, columns are picked by header
// name (roll number, email, name, in any combination). Otherwise every cell is classified on its own.
export function parseShortlist(buffer) {
  const records = parse(buffer, {
    bom: true,
    skip_empty_lines: true,
    relax_column_count: true,
    trim: true,
  });
  if (!records.length) return { rows: [], columns: [] };

  const first = records[0];
  const headerCols = { roll: -1, email: -1, name: -1 };
  first.forEach((h, i) => {
    if (headerCols.email < 0 && EMAIL_RE.test(h)) headerCols.email = i;
    else if (headerCols.roll < 0 && ROLL_RE.test(h)) headerCols.roll = i;
    else if (headerCols.name < 0 && NAME_RE.test(h)) headerCols.name = i;
  });
  const hasHeader = Object.values(headerCols).some((i) => i >= 0);

  const rows = [];
  const dataRows = hasHeader ? records.slice(1) : records;
  dataRows.forEach((rec, idx) => {
    const rowNo = idx + (hasHeader ? 2 : 1);
    const row = { rowNo, roll: '', email: '', name: '' };
    if (hasHeader) {
      if (headerCols.roll >= 0) row.roll = rec[headerCols.roll] || '';
      if (headerCols.email >= 0) row.email = rec[headerCols.email] || '';
      if (headerCols.name >= 0) row.name = rec[headerCols.name] || '';
    } else {
      for (const cell of rec) {
        if (!cell) continue;
        const kind = classifyCell(cell);
        if (!row[kind]) row[kind] = cell;
      }
    }
    if (row.roll || row.email || row.name) rows.push(row);
  });
  const columns = hasHeader
    ? Object.entries(headerCols).filter(([, i]) => i >= 0).map(([k]) => k)
    : ['auto-detected'];
  return { rows, columns };
}

// participants: students in this round. everyone: all students, used only to tell the admin
// "this person exists but is not in this round". Matching order: roll number, email, name.
export function matchRows(rows, participants, everyone = []) {
  const byRoll = new Map(participants.map((p) => [normRoll(p.rollNo), p]));
  const byEmail = new Map(participants.filter((p) => p.email).map((p) => [normEmail(p.email), p]));
  const byName = new Map();
  for (const p of participants) {
    const k = normName(p.name);
    if (!k) continue;
    byName.set(k, [...(byName.get(k) || []), p]);
  }
  const everyRoll = new Set(everyone.map((p) => normRoll(p.rollNo)));
  const everyEmail = new Set(everyone.filter((p) => p.email).map((p) => normEmail(p.email)));

  const seen = new Map();
  return rows.map((row) => {
    const out = { ...row, status: 'not_found', matchedBy: null, student: null, candidates: [], warning: null };
    let hit = null;
    if (row.roll && byRoll.has(normRoll(row.roll))) {
      hit = byRoll.get(normRoll(row.roll));
      out.matchedBy = 'roll';
    } else if (row.email && byEmail.has(normEmail(row.email))) {
      hit = byEmail.get(normEmail(row.email));
      out.matchedBy = 'email';
    } else if (row.name) {
      const list = byName.get(normName(row.name)) || [];
      if (list.length === 1) {
        hit = list[0];
        out.matchedBy = 'name';
      } else if (list.length > 1) {
        out.status = 'ambiguous';
        out.candidates = list;
        return out;
      }
    }
    if (!hit) {
      const known = (row.roll && everyRoll.has(normRoll(row.roll))) || (row.email && everyEmail.has(normEmail(row.email)));
      if (known) out.status = 'not_in_round';
      return out;
    }
    out.student = hit;
    if (row.name && out.matchedBy !== 'name' && normName(row.name) !== normName(hit.name)) {
      out.warning = `Name in file ("${row.name}") differs from "${hit.name}"`;
    }
    if (seen.has(hit.studentId)) {
      out.status = 'duplicate';
      out.warning = `Same student as row ${seen.get(hit.studentId)}`;
      return out;
    }
    seen.set(hit.studentId, row.rowNo);
    out.status = 'matched';
    return out;
  });
}
