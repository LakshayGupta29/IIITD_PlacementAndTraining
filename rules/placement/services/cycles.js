// Placement cycles. A cycle is a named batch + programs, for example "2027_Finalyear" = batch 2027, B.Tech and M.Tech.
// Every job belongs to one cycle, and a student can only see or apply to jobs of the cycle they belong to.
// A cycle's batch and programs never change after it is created (jobs copy them), so a student can never slip
// into another cycle's jobs by an edit.
export const PROGRAMS = ['BTech', 'MTech'];
export const PROGRAM_LABEL = { BTech: 'B.Tech', MTech: 'M.Tech' };

export const parseList = (csv) => String(csv || '').split(',').map((s) => s.trim()).filter(Boolean);

export const inCycle = (student, cycle) =>
  Number(student.batch) === Number(cycle.batch) && parseList(cycle.programs).includes(String(student.program));

// Why a student is outside the cycle of this job (empty = inside, or the job has no cycle).
export function cycleBlockers(student, job) {
  if (!job.cycle_id) return [];
  const why = [];
  if (!inCycle(student, { batch: job.cycle_batch, programs: job.cycle_programs })) {
    why.push(`This job is for the ${job.cycle_name || 'another'} cycle (batch ${job.cycle_batch}), not yours`);
  }
  const only = parseList(job.target_programs);
  if (only.length && !only.includes(String(student.program))) {
    why.push(`This job is for ${only.map((p) => PROGRAM_LABEL[p] || p).join(' / ')} students`);
  }
  return why;
}

// ?cycle=<id> | none | (absent = everything). Returns SQL fragments for jobs and students.
export async function cycleScope(db, query) {
  const raw = query?.cycle;
  if (!raw) return { jobSql: '', jobArgs: [], studentSql: '', studentArgs: [], cycle: null };
  if (raw === 'none') return { jobSql: ' AND j.cycle_id IS NULL', jobArgs: [], studentSql: '', studentArgs: [], cycle: null };
  const cycle = await db.one('SELECT * FROM placement_cycles WHERE id = ?', [raw]);
  if (!cycle) return { jobSql: ' AND 1 = 0', jobArgs: [], studentSql: ' AND 1 = 0', studentArgs: [], cycle: null };
  const progs = parseList(cycle.programs);
  return {
    jobSql: ' AND j.cycle_id = ?', jobArgs: [cycle.id],
    studentSql: ` AND s.batch = ? AND s.program IN (${progs.map(() => '?').join(',')})`, studentArgs: [cycle.batch, ...progs],
    cycle,
  };
}
