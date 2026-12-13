import { applyBlockers } from './eligibility.js';
import { loadPenaltyIndex } from './penalties.js';
import { cycleScope } from './cycles.js';

// Placement statistics. The one rule worth knowing is how "eligible companies" is counted:
//   a job counts for a student when they meet its criteria (CGPA, marks, branch, cycle, ...) AND
//   either they applied to it, or no penalty stopped them from sitting for it.
// So a student who meets the criteria of 8 jobs but was debarred from 5 of them (and did not apply) is eligible for 3;
// the other 5 are reported separately as "blocked by a penalty". Draft jobs never count.
// Students who were placed stop being eligible from then on, so jobs created after their placement are left out.

const STUDENT_COLS = `s.id, s.roll_number, s.name, s.email, s.status, s.eligible_for_placement, s.banned, s.cgpa, s.backlogs, s.branch, s.batch, s.program,
  s.is_disabled, s.eligible_6m_intern, s.tenth_percent, s.twelfth_percent, s.btech_cgpa, s.placed_at`;

const num = (v) => Number(v || 0);

// Loads everything once. `studentIds` limits it to some students (used for a single profile).
export async function loadStats(db, query = {}, { studentIds = null } = {}) {
  const sc = await cycleScope(db, query);
  const jobs = await db.all(
    `SELECT j.*, c.name AS company_name, cy.name AS cycle_name FROM jobs j JOIN companies c ON c.id = j.company_id
     LEFT JOIN placement_cycles cy ON cy.id = j.cycle_id WHERE j.status <> 'draft'${sc.jobSql} ORDER BY j.created_at`,
    sc.jobArgs
  );
  const idSql = studentIds ? ` AND s.id IN (${studentIds.map(() => '?').join(',')})` : '';
  const students = studentIds && !studentIds.length ? [] : await db.all(
    `SELECT ${STUDENT_COLS} FROM students s WHERE s.purged_at IS NULL${sc.studentSql}${idSql} ORDER BY s.roll_number`,
    [...sc.studentArgs, ...(studentIds || [])]
  );
  const jobIds = new Set(jobs.map((j) => j.id));
  const ids = new Set(students.map((s) => s.id));
  const apps = (await db.all('SELECT id, job_id, student_id, status, applied_at, withdraw_comment, withdrawn_by_student FROM applications')).filter((a) => jobIds.has(a.job_id) && ids.has(a.student_id));
  const rounds = (await db.all('SELECT id, job_id, seq, name, kind, status FROM job_rounds ORDER BY job_id, seq')).filter((r) => jobIds.has(r.job_id));
  const appIds = new Set(apps.map((a) => a.id));
  const results = (await db.all('SELECT application_id, round_id, attendance, outcome FROM application_rounds')).filter((x) => appIds.has(x.application_id));
  const offers = (await db.all('SELECT application_id, student_id, job_id, status FROM offers')).filter((o) => jobIds.has(o.job_id) && ids.has(o.student_id));
  const cases = (await db.all(
    `SELECT id, student_id, rule_code, title, blocks, scope, status, job_id, created_at FROM penalty_cases WHERE status IN ('pending','active','completed')`
  )).filter((c) => ids.has(c.student_id));

  // eligibility matrix: state[studentId][jobId] = 'eligible' | 'blocked' | 'no'
  const appliedKey = new Set(apps.map((a) => `${a.student_id}|${a.job_id}`));
  const state = new Map(students.map((s) => [s.id, new Map()]));
  for (const job of jobs) {
    const probe = { ...job, status: 'open', apply_deadline: null };
    const penalised = await loadPenaltyIndex(db, probe, studentIds && studentIds.length === 1 ? studentIds[0] : null);
    for (const st of students) {
      const sRow = st.placed_at ? { ...st, eligible_for_placement: 1 } : st; // accepting an offer clears the flag; that is not a criteria failure
      const applied = appliedKey.has(`${st.id}|${job.id}`);
      if (st.placed_at && !applied && job.created_at && String(job.created_at) > String(st.placed_at)) { state.get(st.id).set(job.id, 'no'); continue; }
      if (applyBlockers(sRow, probe).length) { state.get(st.id).set(job.id, applied ? 'eligible' : 'no'); continue; }
      state.get(st.id).set(job.id, !applied && penalised(st.id).length ? 'blocked' : 'eligible');
    }
  }
  return { jobs, students, apps, rounds, results, offers, cases, state };
}

// One summary object per student, computed from the loaded data.
export function summarise(data) {
  const { students, apps, rounds, results, offers, cases, state } = data;
  const roundsByJob = new Map();
  for (const r of rounds) { if (!roundsByJob.has(r.job_id)) roundsByJob.set(r.job_id, []); roundsByJob.get(r.job_id).push(r); }
  const appById = new Map(apps.map((a) => [a.id, a]));
  const per = new Map(students.map((s) => [s.id, {
    eligible: 0, blocked: 0, applied: 0, withdrawn: 0, roundsAttended: 0, roundsAbsent: 0, roundsShortlisted: 0,
    selected: 0, offers: 0, placed: !!s.placed_at, penalties: 0,
  }]));
  for (const s of students) {
    const p = per.get(s.id);
    for (const v of state.get(s.id).values()) { if (v === 'eligible') p.eligible++; else if (v === 'blocked') p.blocked++; }
  }
  for (const a of apps) {
    const p = per.get(a.student_id);
    if (a.status === 'withdrawn') p.withdrawn++; else p.applied++;
    if (['selected', 'offered', 'placed'].includes(a.status)) p.selected++;
    if (a.status === 'placed') p.placed = true;
  }
  for (const x of results) {
    const a = appById.get(x.application_id); if (!a) continue;
    const p = per.get(a.student_id);
    if (x.attendance === 'present') p.roundsAttended++;
    if (x.attendance === 'absent') p.roundsAbsent++;
    if (x.outcome === 'shortlisted') p.roundsShortlisted++;
  }
  for (const o of offers) if (o.status !== 'rescinded') per.get(o.student_id).offers++;
  for (const c of cases) if (c.status !== 'pending') per.get(c.student_id).penalties++;
  return per;
}

const rate = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0);
const avg = (a, b) => (b ? Math.round((a / b) * 10) / 10 : 0);

// Totals for the whole cycle plus one row per program and branch.
export function overview(data) {
  const per = summarise(data);
  const { students, jobs, apps, results, offers } = data;
  const sum = (list, f) => list.reduce((a, s) => a + f(per.get(s.id)), 0);
  const row = (list) => {
    const n = list.length;
    const applicants = list.filter((s) => per.get(s.id).applied > 0).length;
    const placed = list.filter((s) => per.get(s.id).placed).length;
    return {
      students: n,
      placed,
      placedRate: rate(placed, n),
      applicants,
      applicationsTotal: sum(list, (p) => p.applied),
      avgApplications: avg(sum(list, (p) => p.applied), n),
      avgEligible: avg(sum(list, (p) => p.eligible), n),
      eligibleTotal: sum(list, (p) => p.eligible),
      blockedTotal: sum(list, (p) => p.blocked),
      roundsAttended: sum(list, (p) => p.roundsAttended),
      roundsAbsent: sum(list, (p) => p.roundsAbsent),
      shortlisted: sum(list, (p) => p.roundsShortlisted),
      selected: list.filter((s) => per.get(s.id).selected > 0).length,
      offers: sum(list, (p) => p.offers),
      withPenalty: list.filter((s) => per.get(s.id).penalties > 0).length,
    };
  };
  const tally = (key) => { const m = {}; for (const j of jobs) { const k = key(j); m[k] = (m[k] || 0) + 1; } return m; };
  const groups = new Map();
  for (const s of students) { const k = `${s.program}|${s.branch}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(s); }
  const branches = [...groups.entries()].map(([k, list]) => { const [program, branch] = k.split('|'); return { program, branch, ...row(list) }; })
    .sort((a, b) => a.program.localeCompare(b.program) || a.branch.localeCompare(b.branch));
  return {
    totals: {
      ...row(students),
      jobs: jobs.length,
      jobsOpen: jobs.filter((j) => j.status === 'open').length,
      companies: new Set(jobs.map((j) => j.company_id)).size,
      applicationsAll: apps.length,
      roundsRecords: results.length,
      offersAll: offers.length,
      offersAccepted: offers.filter((o) => o.status === 'accepted').length,
    },
    jobTypes: tally((j) => (j.job_type === 'intern_6m_ft' ? 'intern_6m_ft' : j.intern_6m ? 'intern_6m' : j.job_type || 'fulltime')),
    categories: tally((j) => j.category || 'none'),
    branches,
  };
}

// The full profile of one student.
export function profile(data, studentId) {
  const s = data.students.find((x) => x.id === studentId);
  if (!s) return null;
  const per = summarise(data).get(s.id);
  const roundsOf = (jobId) => data.rounds.filter((r) => r.job_id === jobId);
  const jobs = data.jobs.map((j) => {
    const st = data.state.get(s.id).get(j.id);
    const a = data.apps.find((x) => x.job_id === j.id && x.student_id === s.id);
    const rs = roundsOf(j.id);
    const mine = a ? data.results.filter((x) => x.application_id === a.id) : [];
    const offer = a ? data.offers.find((o) => o.application_id === a.id && o.status !== 'rescinded') : null;
    return {
      jobId: j.id, company: j.company_name, title: j.title, jobType: j.job_type, category: j.category || null, jobStatus: j.status,
      eligibility: st === 'eligible' ? 'eligible' : st === 'blocked' ? 'blocked_by_penalty' : 'not_eligible',
      applied: !!a, applicationStatus: a?.status || null, appliedAt: a?.applied_at || null,
      withdrawnBy: a?.status === 'withdrawn' ? (a.withdrawn_by_student ? 'student' : 'placement cell') : null,
      roundsTotal: rs.length,
      roundsAttended: mine.filter((x) => x.attendance === 'present').length,
      roundsAbsent: mine.filter((x) => x.attendance === 'absent').length,
      rounds: rs.map((r) => { const x = mine.find((m) => m.round_id === r.id); return { seq: r.seq, name: r.name, kind: r.kind, attendance: x?.attendance || null, outcome: x?.outcome || null }; }),
      offer: offer ? offer.status : null,
    };
  });
  const rel = jobs.filter((j) => j.eligibility !== 'not_eligible' || j.applied);
  return {
    student: { id: s.id, rollNo: s.roll_number, name: s.name, email: s.email, program: s.program, branch: s.branch, batch: s.batch, cgpa: s.cgpa == null ? null : Number(s.cgpa), backlogs: num(s.backlogs), placedAt: s.placed_at || null, status: s.status },
    summary: {
      eligibleJobs: per.eligible, blockedByPenalty: per.blocked, applied: per.applied, withdrawn: per.withdrawn,
      roundsAttended: per.roundsAttended, roundsAbsent: per.roundsAbsent, roundsShortlisted: per.roundsShortlisted,
      selected: per.selected, offers: per.offers, placed: per.placed, penalties: per.penalties,
      applyRate: rate(per.applied, per.eligible),
    },
    penalties: data.cases.filter((c) => c.student_id === s.id).map((c) => ({ id: c.id, ruleCode: c.rule_code, title: c.title, status: c.status, blocks: c.blocks, createdAt: c.created_at })),
    jobs: rel,
  };
}
