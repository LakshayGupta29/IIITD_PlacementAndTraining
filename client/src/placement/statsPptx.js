import { CATEGORY_LABEL, JOB_TYPE_LABEL } from './util.js';

// Builds presentation decks from the statistics API data. pptxgenjs is loaded only when someone presses Export,
// so it never slows the normal pages down.
const GREEN = '047857'; const INK = '172018'; const MUTED = '667085'; const SOFT = 'F3F5F3'; const AMBER = 'A15C07'; const RED = 'B42318';
const FONT = 'Calibri';
const PROG = { BTech: 'B.Tech', MTech: 'M.Tech' };
const ELIG = { eligible: 'Eligible', blocked_by_penalty: 'Blocked by penalty', not_eligible: 'Not eligible' };

const load = async () => { const m = await import('pptxgenjs'); return new (m.default || m)(); };

function base(pptx, title, sub) {
  pptx.layout = 'LAYOUT_WIDE'; // 13.33 x 7.5 in
  pptx.title = title;
  pptx.defineSlideMaster({
    title: 'MAIN', background: { color: 'FFFFFF' },
    objects: [
      { rect: { x: 0, y: 0, w: 13.33, h: 0.35, fill: { color: GREEN } } },
      { text: { text: 'Training & Placement @ IIITD', options: { x: 0.5, y: 7.05, w: 6, h: 0.3, fontFace: FONT, fontSize: 10, color: MUTED } } },
    ],
    slideNumber: { x: 12.3, y: 7.05, fontFace: FONT, fontSize: 10, color: MUTED },
  });
  const s = pptx.addSlide();
  s.background = { color: GREEN };
  s.addText(title, { x: 0.8, y: 2.4, w: 11.7, h: 1.4, fontFace: FONT, fontSize: 44, bold: true, color: 'FFFFFF', fit: 'shrink' });
  s.addText(sub, { x: 0.8, y: 3.9, w: 11.7, h: 0.8, fontFace: FONT, fontSize: 20, color: 'D1FAE5' });
  s.addText('Training & Placement @ IIITD', { x: 0.8, y: 6.4, w: 11.7, h: 0.4, fontFace: FONT, fontSize: 14, color: 'D1FAE5' });
}

const slide = (pptx, heading) => {
  const s = pptx.addSlide({ masterName: 'MAIN' });
  s.addText(heading, { x: 0.5, y: 0.5, w: 12.3, h: 0.7, fontFace: FONT, fontSize: 28, bold: true, color: INK, fit: 'shrink' });
  return s;
};

// A row of number tiles: [[label, value], ...]
function tiles(s, items, { y = 1.5, perRow = 4, h = 1.35 } = {}) {
  const gap = 0.25; const w = (12.33 - gap * (perRow - 1)) / perRow;
  items.forEach(([label, value, color], i) => {
    const x = 0.5 + (i % perRow) * (w + gap); const yy = y + Math.floor(i / perRow) * (h + gap);
    s.addShape('roundRect', { x, y: yy, w, h, fill: { color: SOFT }, line: { color: 'E3E8E1', width: 1 }, rectRadius: 0.1 });
    s.addText(String(value), { x, y: yy + 0.12, w, h: h * 0.55, fontFace: FONT, fontSize: 32, bold: true, color: color || GREEN, align: 'center', valign: 'middle', fit: 'shrink' });
    s.addText(label, { x, y: yy + h * 0.62, w, h: h * 0.3, fontFace: FONT, fontSize: 13, color: MUTED, align: 'center', valign: 'middle', fit: 'shrink' });
  });
}

// Long tables are split over several slides.
function tableSlides(pptx, heading, head, rows, { colW, perSlide = 10, fontSize = 14, align } = {}) {
  const chunks = []; for (let i = 0; i < Math.max(rows.length, 1); i += perSlide) chunks.push(rows.slice(i, i + perSlide));
  chunks.forEach((chunk, k) => {
    const s = slide(pptx, chunks.length > 1 ? `${heading} (${k + 1}/${chunks.length})` : heading);
    const hdr = head.map((t, i) => ({ text: t, options: { bold: true, color: 'FFFFFF', fill: { color: GREEN }, align: align?.[i] || 'left' } }));
    const body = chunk.map((r, ri) => r.map((c, i) => ({ text: String(c ?? '-'), options: { color: INK, fill: { color: ri % 2 ? 'FFFFFF' : SOFT }, align: align?.[i] || 'left' } })));
    s.addTable([hdr, ...body], { x: 0.5, y: 1.4, w: 12.33, colW, fontFace: FONT, fontSize, border: { type: 'solid', color: 'E3E8E1', pt: 0.5 }, valign: 'middle', rowH: 0.42 });
  });
}

export async function overviewDeck(data, cycleName) {
  const pptx = await load();
  const t = data.totals;
  base(pptx, 'Placement statistics', `${cycleName || 'All cycles'}  |  ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}`);

  let s = slide(pptx, 'Overall');
  tiles(s, [
    ['Students', t.students], ['Placed', t.placed], ['Placement rate', `${t.placedRate}%`], ['Students who applied', t.applicants],
    ['Jobs', t.jobs], ['Companies', t.companies], ['Applications', t.applicationsTotal], ['Offers', t.offers],
  ]);
  s.addText(`Eligible slots per student: ${t.avgEligible} on average, after penalties. ${t.blockedTotal} slots were blocked by penalties.`, { x: 0.5, y: 5.2, w: 12.3, h: 0.6, fontFace: FONT, fontSize: 16, color: MUTED });

  s = slide(pptx, 'Rounds and penalties');
  tiles(s, [
    ['Rounds attended', t.roundsAttended], ['Rounds missed', t.roundsAbsent, RED], ['Shortlisted', t.shortlisted], ['Students selected', t.selected],
    ['Offers accepted', t.offersAccepted], ['Students with a penalty', t.withPenalty, AMBER], ['Avg applications / student', t.avgApplications], ['Avg eligible jobs / student', t.avgEligible],
  ]);

  const types = Object.entries(data.jobTypes); const cats = Object.entries(data.categories);
  if (types.length || cats.length) {
    s = slide(pptx, 'Jobs by type and category');
    if (types.length) s.addChart('bar', [{ name: 'Jobs', labels: types.map(([k]) => JOB_TYPE_LABEL[k] || k), values: types.map(([, v]) => v) }], { x: 0.5, y: 1.4, w: 6, h: 5.2, barDir: 'bar', chartColors: [GREEN], showValue: true, showTitle: true, title: 'By type', titleFontSize: 14, catAxisLabelFontSize: 12, valAxisHidden: true, valGridLine: { style: 'none' }, showLegend: false });
    if (cats.length) s.addChart('bar', [{ name: 'Jobs', labels: cats.map(([k]) => CATEGORY_LABEL[k] || 'No category'), values: cats.map(([, v]) => v) }], { x: 6.8, y: 1.4, w: 6, h: 5.2, barDir: 'bar', chartColors: ['1D4ED8'], showValue: true, showTitle: true, title: 'By category', titleFontSize: 14, catAxisLabelFontSize: 12, valAxisHidden: true, valGridLine: { style: 'none' }, showLegend: false });
  }

  const b = data.branches;
  if (b.length) {
    const label = (x) => `${PROG[x.program] || x.program} ${x.branch}`;
    s = slide(pptx, 'Placement rate by branch');
    s.addChart('bar', [{ name: 'Placed %', labels: b.map(label), values: b.map((x) => x.placedRate) }], { x: 0.5, y: 1.4, w: 12.3, h: 5.3, chartColors: [GREEN], showValue: true, dataLabelFormatCode: '0.0"%"', catAxisLabelFontSize: 12, valAxisMaxVal: 100, valAxisLabelFormatCode: '0"%"', showLegend: false });
    tableSlides(pptx, 'Branch-wise statistics',
      ['Branch', 'Students', 'Applied', 'Placed', 'Placed %', 'Applications', 'Avg eligible', 'Blocked', 'Rounds attended', 'Offers'],
      b.map((x) => [label(x), x.students, x.applicants, x.placed, `${x.placedRate}%`, x.applicationsTotal, x.avgEligible, x.blockedTotal, x.roundsAttended, x.offers]),
      { colW: [1.9, 1, 1, 1, 1.1, 1.3, 1.3, 1.1, 1.5, 1.13], align: ['left', 'center', 'center', 'center', 'center', 'center', 'center', 'center', 'center', 'center'] });
  }
  return pptx.write({ outputType: 'blob' });
}

export async function studentDeck(p) {
  const pptx = await load();
  const st = p.student; const m = p.summary;
  base(pptx, st.name, `${st.rollNo}  |  ${PROG[st.program] || st.program} ${st.branch}  |  Batch ${st.batch}  |  CGPA ${st.cgpa ?? '-'}`);

  let s = slide(pptx, 'Placement profile');
  tiles(s, [
    ['Eligible companies', m.eligibleJobs], ['Blocked by penalty', m.blockedByPenalty, m.blockedByPenalty ? AMBER : GREEN], ['Applied', m.applied], ['Withdrawn', m.withdrawn],
    ['Rounds attended', m.roundsAttended], ['Rounds missed', m.roundsAbsent, m.roundsAbsent ? RED : GREEN], ['Shortlisted', m.roundsShortlisted], ['Offers', m.offers],
  ]);
  s.addText(
    `${st.name} was eligible for ${m.eligibleJobs} compan${m.eligibleJobs === 1 ? 'y' : 'ies'} after penalties${m.blockedByPenalty ? ` (${m.blockedByPenalty} more were blocked by penalties)` : ''} and applied to ${m.applied} (${m.applyRate}%). ${m.placed ? 'Placed.' : 'Not placed yet.'}`,
    { x: 0.5, y: 5.2, w: 12.3, h: 0.9, fontFace: FONT, fontSize: 16, color: MUTED });

  tableSlides(pptx, 'Companies', ['Company', 'Role', 'Eligibility', 'Applied', 'Rounds attended', 'Status'],
    p.jobs.map((j) => [j.company, j.title, ELIG[j.eligibility], j.applied ? 'Yes' : 'No', j.applied ? `${j.roundsAttended} of ${j.roundsTotal}` : '-', j.offer ? `Offer ${j.offer}` : (j.applicationStatus || '-')]),
    { colW: [2.6, 3, 1.9, 1, 1.6, 2.23], perSlide: 9 });

  if (p.penalties.length) tableSlides(pptx, 'Penalties', ['Rule', 'Penalty', 'Status'], p.penalties.map((x) => [x.ruleCode, x.title, x.status]), { colW: [1.5, 8, 2.83] });
  return pptx.write({ outputType: 'blob' });
}

export function saveBlob(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
