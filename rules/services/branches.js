// Branches per program. B.Tech uses short codes; M.Tech uses the full specialisation names.
// Files and forms may type them in any letter case or spacing; they are stored exactly as written below.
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

export const normBranch = (v) => String(v ?? '').trim().replace(/\s+/g, ' ').toLowerCase();

// The exact stored name for a typed branch, or null when it is not a branch of that program
// (program omitted = either program's list).
export function canonicalBranch(value, program) {
  const want = normBranch(value);
  const lists = program ? [BRANCHES_BY_PROGRAM[program] || []] : [BTECH_BRANCHES, MTECH_BRANCHES];
  for (const list of lists) {
    const hit = list.find((b) => normBranch(b) === want);
    if (hit) return hit;
  }
  return null;
}
