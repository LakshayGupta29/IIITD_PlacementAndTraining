// The API sends UTC 'YYYY-MM-DD HH:MM:SS'.
export const parseDate = (s) => (s ? new Date(String(s).replace(' ', 'T') + 'Z') : null);
const p2 = (n) => String(n).padStart(2, '0');
// Every date in the app is dd/mm/yyyy; times are 24-hour hh:mm.
export const fmtDay = (s) => {
  const d = parseDate(s);
  return d ? `${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()}` : '';
};
export const fmt = (s) => {
  const d = parseDate(s);
  return d ? `${fmtDay(s)}, ${p2(d.getHours())}:${p2(d.getMinutes())}` : '';
};

export const GROUP_LABELS = {
  final_btech: 'Final-year B.Tech',
  prefinal_btech: 'Pre-final-year B.Tech',
  final_mtech: 'Final-year M.Tech',
  other: 'Other',
};
export const groupText = (codes) => (codes && codes.length ? `For: ${codes.map((c) => GROUP_LABELS[c] || c).join(', ')}` : '');

// "2026-10-25T14:30" (what the forms keep) <-> "25/10/2026 14:30" (what people type)
export const localToText = (v) => {
  const m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/);
  return m ? `${m[3]}/${m[2]}/${m[1]} ${m[4] || '00'}:${m[5] || '00'}` : '';
};
export const textToLocal = (t) => {
  const m = String(t || '').trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ T]+(\d{1,2}):(\d{2}))?$/);
  if (!m) return null;
  const [, d, mo, y, h = '0', mi = '0'] = m;
  const dt = new Date(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi));
  if (dt.getFullYear() !== Number(y) || dt.getMonth() !== Number(mo) - 1 || dt.getDate() !== Number(d) || Number(h) > 23 || Number(mi) > 59) return null;
  return `${y}-${p2(mo)}-${p2(d)}T${p2(h)}:${mi.padStart(2, '0')}`;
};
// API date (UTC 'YYYY-MM-DD HH:MM:SS') -> the local "YYYY-MM-DDTHH:mm" the forms keep.
export const apiToLocal = (s) => {
  const d = parseDate(s);
  return d ? `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}` : '';
};
// <input type="datetime-local"> gives local time with no zone; convert to ISO (UTC) for the API.
export const localToIso = (v) => (v ? new Date(v).toISOString() : '');

export function downloadCsv(name, rows) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const text = rows.map((r) => r.map(esc).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
  a.download = name;
  a.click();
}

export const CATEGORY_LABEL = { A_PLUS: 'A+ company', A: 'A company', B: 'B company', INTERN: 'Intern company', DREAM: 'Dream company' };
export const JOB_TYPE_LABEL = { fulltime: 'Full-time', internship: 'Internship', intern_6m: '6-month internship', intern_6m_ft: '6-month internship + FT', dream: 'Dream company' };
const PROG_LABEL = { BTech: 'B.Tech', MTech: 'M.Tech' };

// Short facts about who can apply, with B.Tech and M.Tech rules shown separately when they differ.
export function criteriaText(j) {
  const out = [];
  const rule = (cgpa, branches) => [cgpa != null && `CGPA ≥ ${cgpa}`, branches.length > 0 && branches.join(' / ')].filter(Boolean).join(', ');
  const bt = rule(j.minCgpaBtech ?? j.minCgpa, j.allowedBranchesBtech.length ? j.allowedBranchesBtech : j.allowedBranches);
  const mt = rule(j.minCgpaMtech ?? j.minCgpa, j.allowedBranchesMtech.length ? j.allowedBranchesMtech : j.allowedBranches);
  const progs = j.targetPrograms?.length ? j.targetPrograms : ['BTech', 'MTech'];
  const marks = (t10, t12, bc) => [t10 != null && `10th ≥ ${t10}%`, t12 != null && `12th ≥ ${t12}%`, bc != null && `B.Tech CGPA ≥ ${bc}`].filter(Boolean).join(', ');
  const bt2 = [bt, marks(j.min10thBtech, j.min12thBtech, null)].filter(Boolean).join(', ');
  const mt2 = [mt, marks(j.min10thMtech, j.min12thMtech, j.minBtechCgpaMtech)].filter(Boolean).join(', ');
  if (bt2 === mt2) { if (bt2) out.push(bt2); }
  else {
    if (progs.includes('BTech') && bt2) out.push(`B.Tech: ${bt2}`);
    if (progs.includes('MTech') && mt2) out.push(`M.Tech: ${mt2}`);
  }
  if (j.maxBacklogs != null) out.push(`≤ ${j.maxBacklogs} backlogs`);
  return out;
}
export { PROG_LABEL };

export const KIND_LABEL = { test: 'Test', interview: 'Interview', ppt: 'PPT', gd: 'PPT', other: 'Other' };
