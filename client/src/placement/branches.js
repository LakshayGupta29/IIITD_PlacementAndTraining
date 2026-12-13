// Branches per program (same lists as the server). Typed values are matched ignoring letter case and extra spaces.
export const BTECH_BRANCHES = ['CSE', 'CSAI', 'CSAM', 'CSD', 'CSEcon', 'CSB', 'CSSS', 'ECE', 'EVE'];
export const MTECH_BRANCHES = [
  'CSE',
  'CSE specialization in AI',
  'CSE Research',
  'ECE',
  'ECE specialization in VLSI and Embedded systems',
  'ECE specialization in Communication',
  'ECE specialization in Machine Learning',
  'Computational Biology',
];
export const BRANCHES_BY_PROGRAM = { BTech: BTECH_BRANCHES, MTech: MTECH_BRANCHES };
const norm = (v) => String(v ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
export const canonicalBranch = (value, program) => {
  const lists = program ? [BRANCHES_BY_PROGRAM[program] || []] : [BTECH_BRANCHES, MTECH_BRANCHES];
  for (const l of lists) { const hit = l.find((b) => norm(b) === norm(value)); if (hit) return hit; }
  return null;
};
