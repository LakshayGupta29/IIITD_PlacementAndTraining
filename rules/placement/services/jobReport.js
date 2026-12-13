// Builds the admin job report as a PDF (A4, several pages if needed) with no library.
// Standard Helvetica fonts, so the widths below (per 1000 units, ASCII 32..126) are enough to wrap text.
const REG = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const BOLD = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];

const W = 595.28, H = 841.89, M = 40, TOP = 96, BOTTOM = 52;
const GREEN = '#047857', INK = '#14201a', MUTED = '#66726b', SOFT = '#f3f5f3', LINE = '#d3dad3';

const latin = (s) => String(s ?? '').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...')
  .replace(/\r/g, '').replace(/[^\n\x20-\x7E\xA0-\xFF]/g, '?');
const esc = (s) => s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
const tw = (s, size, bold) => { let t = 0; for (const ch of s) { const c = ch.charCodeAt(0); t += (c >= 32 && c <= 126 ? (bold ? BOLD : REG)[c - 32] : 556); } return (t * size) / 1000; };
const hex = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(3)).join(' ');
const n2 = (n) => Number(n.toFixed(2));

// Breaks text into lines no wider than maxW (long words are split).
function wrapLines(text, maxW, size, bold) {
  const out = [];
  for (const para of latin(text).split('\n')) {
    let line = '';
    for (let word of para.split(/\s+/).filter(Boolean)) {
      while (tw(word, size, bold) > maxW) {
        let k = word.length; while (k > 1 && tw(word.slice(0, k), size, bold) > maxW) k--;
        if (line) { out.push(line); line = ''; }
        out.push(word.slice(0, k)); word = word.slice(k);
      }
      const test = line ? `${line} ${word}` : word;
      if (tw(test, size, bold) > maxW && line) { out.push(line); line = word; } else line = test;
    }
    out.push(line);
  }
  return out.length ? out : [''];
}

export function buildJobReport({ title = 'Training & Placement @ IIITD', sections, heading, subheading, generated, footer }) {
  const pages = [];
  let ops; let y;
  const newPage = () => { ops = []; pages.push(ops); y = TOP; };
  const Y = (v) => n2(H - v);
  const rect = (x, top, w, h, c) => ops.push(`${hex(c)} rg ${n2(x)} ${Y(top + h)} ${n2(w)} ${n2(h)} re f`);
  const put = (s, x, base, size, color, bold) => ops.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${hex(color)} rg ${n2(x)} ${Y(base)} Td (${esc(latin(s))}) Tj ET`);
  const need = (h) => { if (y + h > H - BOTTOM) newPage(); };

  newPage();
  // heading block (first page only)
  for (const l of wrapLines(heading, W - 2 * M, 17, true)) { put(l, M, y + 12, 17, INK, true); y += 22; }
  y -= 4;
  for (const l of wrapLines(subheading || '', W - 2 * M, 10.5, false)) { if (l) { put(l, M, y + 12, 10.5, MUTED, false); y += 15; } }
  y += 8;

  const section = (name) => { need(60); rect(M, y, W - 2 * M, 20, GREEN); put(name.toUpperCase(), M + 8, y + 14, 9.5, '#ffffff', true); y += 28; };
  const KW = 150; const VW = W - 2 * M - KW - 16;
  const pair = (k, v, i) => {
    const lines = wrapLines(v == null || v === '' ? '-' : String(v), VW, 10, false);
    const hgt = Math.max(1, lines.length) * 13 + 8;
    need(hgt);
    if (i % 2 === 0) rect(M, y, W - 2 * M, hgt, SOFT);
    put(k, M + 8, y + 14, 9, MUTED, true);
    lines.forEach((l, j) => put(l, M + KW + 8, y + 14 + j * 13, 10, INK, false));
    y += hgt;
  };
  const table = (head, rows, widths) => {
    const total = widths.reduce((a, b) => a + b, 0); const sc = (W - 2 * M) / total; const ws = widths.map((w) => w * sc);
    const cell = (cols, bold, fill, color) => {
      const wrapped = cols.map((c, i) => wrapLines(c == null || c === '' ? '-' : String(c), ws[i] - 12, 9.5, bold));
      const hgt = Math.max(...wrapped.map((l) => l.length)) * 12.5 + 8;
      need(hgt); if (fill) rect(M, y, W - 2 * M, hgt, fill);
      let x = M; wrapped.forEach((ls, i) => { ls.forEach((l, j) => put(l, x + 6, y + 13 + j * 12.5, 9.5, color, bold)); x += ws[i]; });
      y += hgt; ops.push(`${hex(LINE)} RG 0.5 w ${M} ${Y(y)} m ${n2(W - M)} ${Y(y)} l S`);
    };
    cell(head, true, '#e5ede8', INK);
    rows.forEach((r) => cell(r, false, null, INK));
  };

  for (const s of sections) {
    section(s.name);
    if (s.pairs) s.pairs.forEach(([k, v], i) => pair(k, v, i));
    if (s.table) table(s.table.head, s.table.rows, s.table.widths);
    if (s.text !== undefined) {
      const ls = wrapLines(s.text || '-', W - 2 * M - 16, 10, false);
      for (const l of ls) { need(14); put(l, M + 8, y + 11, 10, INK, false); y += 13.5; }
      y += 4;
    }
    y += 12;
  }

  // header and footer on every page, then assemble
  pages.forEach((p, i) => {
    ops = p;
    const keep = ops.splice(0);
    rect(0, 0, W, 64, GREEN);
    put(title, M, 32, 15, '#ffffff', true);
    put('Job report', M, 50, 10, '#d1fae5', false);
    const g = latin(generated || ''); put(g, W - M - tw(g, 9, false), 32, 9, '#d1fae5', false);
    const hdr = ops.splice(0);
    put(`${latin(footer || '')}`, M, H - 28, 8, MUTED, false);
    const pg = `Page ${i + 1} of ${pages.length}`; put(pg, W - M - tw(pg, 8, false), H - 28, 8, MUTED, false);
    const ftr = ops.splice(0);
    p.push(...hdr, ...keep, ...ftr);
  });

  const parts = []; const off = []; let len = 0;
  const push = (s) => { const b = Buffer.from(s, 'latin1'); parts.push(b); len += b.length; };
  const nPages = pages.length; const first = 5 + nPages; // object numbers: 1 catalog, 2 pages, 3 F1, 4 F2, then pages and contents
  const obj = (i, body) => { off[i] = len; push(`${i} 0 obj\n${body}\nendobj\n`); };
  push('%PDF-1.4\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Kids [${pages.map((_, i) => `${5 + i} 0 R`).join(' ')}] /Count ${nPages} >>`);
  obj(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  obj(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  pages.forEach((_, i) => obj(5 + i, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${first + i} 0 R >>`));
  pages.forEach((p, i) => { const body = p.join('\n'); obj(first + i, `<< /Length ${Buffer.byteLength(body, 'latin1')} >>\nstream\n${body}\nendstream`); });
  const total = first + nPages; const xref = len;
  push(`xref\n0 ${total}\n0000000000 65535 f \n${Array.from({ length: total - 1 }, (_, k) => `${String(off[k + 1]).padStart(10, '0')} 00000 n \n`).join('')}`);
  push(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return Buffer.concat(parts);
}

const CATEGORY = { A_PLUS: 'A+ company', A: 'A company', B: 'B company', INTERN: 'Intern company', DREAM: 'Dream company' };
const JOB_TYPE = { fulltime: 'Full-time', internship: 'Internship', intern_6m: '6-month internship', intern_6m_ft: '6-month internship + FT', dream: 'Dream company' };
const KIND = { test: 'Test', interview: 'Interview', ppt: 'PPT', gd: 'PPT', other: 'Other' };
const PROG = { BTech: 'B.Tech', MTech: 'M.Tech' };
const Q_KIND = { text: 'Short answer', choice: 'Choose one', multi: 'Choose several', file: 'File upload' };
const val = (v, suffix = '') => (v == null || v === '' ? 'Not set' : `${v}${suffix}`);

// `job` is the jobDto the API returns (with rounds and applicantCount); `fmt` formats a stored date for people.
export function jobReportPdf(job, { fmt = (d) => String(d), generated = '', groupLabel = (c) => c } = {}) {
  const programs = job.targetPrograms?.length ? job.targetPrograms : ['BTech', 'MTech'];
  const crit = (prog) => {
    const b = prog === 'BTech';
    return [
      [`${PROG[prog]} minimum CGPA`, val(b ? (job.minCgpaBtech ?? job.minCgpa) : (job.minCgpaMtech ?? job.minCgpa))],
      [`${PROG[prog]} minimum 10th %`, val(b ? job.min10thBtech : job.min10thMtech)],
      [`${PROG[prog]} minimum 12th %`, val(b ? job.min12thBtech : job.min12thMtech)],
      ...(b ? [] : [['M.Tech minimum B.Tech CGPA', val(job.minBtechCgpaMtech)]]),
      [`${PROG[prog]} allowed branches`, (b ? job.allowedBranchesBtech : job.allowedBranchesMtech)?.length ? (b ? job.allowedBranchesBtech : job.allowedBranchesMtech).join(', ') : 'All branches'],
    ];
  };
  const sections = [
    { name: 'Job', pairs: [
      ['Company', job.company], ['Position', job.title], ['Status', (job.status || '').toUpperCase()],
      ['Job type', JOB_TYPE[job.jobType] || job.jobType], ['Company category', CATEGORY[job.category] || 'Not set'],
      ['Location', val(job.location)], ['Pay', val(job.ctcText)],
      ['Application deadline', job.applyDeadline ? fmt(job.applyDeadline) : 'Not set'],
      ['Applicants so far', job.applicantCount == null ? '-' : job.applicantCount],
    ] },
    { name: 'Who can apply', pairs: [
      ['Cycle', job.cycleName ? `${job.cycleName}${job.cycleBatch ? ` (batch ${job.cycleBatch})` : ''}` : 'Not set'],
      ['Programs', programs.map((p) => PROG[p] || p).join(', ')],
      ...(job.targetGroups?.length ? [['Student groups', job.targetGroups.map(groupLabel).join(', ')]] : []),
      ['Maximum backlogs', val(job.maxBacklogs)],
      ['Disability-only job', job.disabilityOnly ? 'Yes' : 'No'],
      ...programs.flatMap(crit),
    ] },
    { name: 'Description', text: job.description || 'No description added.' },
    { name: `Attachments (${job.attachments?.length || 0})`, ...(job.attachments?.length
      ? { table: { head: ['File', 'Size'], rows: job.attachments.map((a) => [a.name, `${Math.max(1, Math.round(a.size / 1024))} KB`]), widths: [4, 1] } }
      : { text: 'None' }) },
    { name: `Additional questions (${job.questions?.length || 0})`, ...(job.questions?.length
      ? { table: { head: ['#', 'Question', 'Type', 'Required', 'Options'], rows: job.questions.map((q, i) => [i + 1, q.label, Q_KIND[q.kind] || q.kind, q.required ? 'Yes' : 'No', (q.options || []).join(', ')]), widths: [0.5, 4, 1.5, 1.2, 3.5] } }
      : { text: 'None' }) },
    { name: `Rounds (${job.rounds?.length || 0})`, ...(job.rounds?.length
      ? { table: { head: ['#', 'Round', 'Type', 'Date and time', 'Venue', 'Status'], rows: job.rounds.map((r) => [r.seq, r.name, KIND[r.kind] || r.kind, r.scheduledAt ? fmt(r.scheduledAt) : 'Not set', r.venue || 'Not set', r.status]), widths: [0.5, 3, 1.3, 2.4, 2.4, 1.2] } }
      : { text: 'No rounds added yet.' }) },
  ];
  return buildJobReport({
    heading: `${job.title} - ${job.company}`,
    subheading: [JOB_TYPE[job.jobType], job.location].filter(Boolean).join('  |  '),
    sections, generated, footer: `${job.company} / ${job.title}`,
  });
}
