import { uid, nowSql } from '../util.js';
import { audit } from '../audit.js';
import { queueNotification } from '../notify.js';
import { applyBlockers } from './eligibility.js';
import { studentGroup } from './groups.js';
import { isInternship } from './pay.js';
import { RULE_BY_CODE, consequenceText, currentCycle } from './penaltyRules.js';

const ACTIVE = ['active', 'completed'];

export async function addEvent(t, caseId, actor, action, note) {
  await t.run(
    'INSERT INTO penalty_events (id, case_id, actor_email, action, note, created_at) VALUES (?,?,?,?,?,?)',
    [uid(), caseId, actor?.email ?? null, action, note || null, nowSql()]
  );
}

// ---- reading what blocks a student -------------------------------------------------------------

// Returns blockers(studentId) -> reasons[] for one job. Pass studentId to load just one student.
export async function loadPenaltyIndex(db, job, studentId = null) {
  const cases = await db.all(
    `SELECT id, student_id, rule_code, title, blocks, scope FROM penalty_cases
     WHERE status IN ('active','completed') AND blocks <> 'none'${studentId ? ' AND student_id = ?' : ''}`,
    studentId ? [studentId] : []
  );
  const hit = new Set(
    (await db.all('SELECT case_id FROM penalty_debarred_jobs WHERE job_id = ?', [job.id])).map((x) => x.case_id)
  );
  return penaltyLookup(cases,hit,job);
}

// Fetch a student's penalties once for the whole job board.
export async function studentPenaltyLookup(db,studentId) {
  const cases=await db.all("SELECT id,student_id,rule_code,title,blocks,scope FROM penalty_cases WHERE student_id=? AND status IN ('active','completed') AND blocks<>'none'",[studentId]);
  const hits=new Map();
  for(const row of await db.all('SELECT d.case_id,d.job_id FROM penalty_debarred_jobs d JOIN penalty_cases p ON p.id=d.case_id WHERE p.student_id=?',[studentId])){
    if(!hits.has(row.job_id)) hits.set(row.job_id,new Set());
    hits.get(row.job_id).add(row.case_id);
  }
  return job=>penaltyLookup(cases,hits.get(job.id)||new Set(),job)(studentId);
}
function penaltyLookup(cases,hit,job){
  const type = job.intern_6m ? 'intern_6m' : (job.job_type || 'fulltime');
  const byStudent = new Map();
  for (const c of cases) {
    const scopeOk = c.scope === 'both' || (c.scope === 'internship') === isInternship(type);
    let blocked = false;
    if (c.blocks === 'debar_companies') blocked = hit.has(c.id);
    else if (c.blocks === 'debar_cycle') blocked = scopeOk;
    else if (c.blocks === 'deregister') blocked = true;
    if (!blocked) continue;
    const why = c.blocks === 'deregister' ? 'You are deregistered from this placement cycle' : `Placement penalty ${c.rule_code}: ${c.title}`;
    if (!byStudent.has(c.student_id)) byStudent.set(c.student_id, []);
    byStudent.get(c.student_id).push(why);
  }
  return (id) => byStudent.get(id) || [];
}

// ---- creating and deciding cases ---------------------------------------------------------------

function fromRule(rule) {
  return {
    rule_code: rule.code, title: rule.title, blocks: rule.blocks, scope: rule.scope,
    flags: rule.flags.join(',') || null, debar_total: rule.total, count_category: rule.category,
  };
}

// status 'pending' = proposed by the system, 'active' = decided by an admin.
export async function createCase(t, { studentId, rule, reason, evidence, jobId, applicationId, refKey, source = 'manual', status, actor }) {
  const id = uid();
  const base = rule ? fromRule(rule) : null;
  const virtual = !rule; // the generic "absent at first step" proposal, sorted into A1/A2/A3 on confirmation
  const row = virtual
    ? { rule_code: 'ABSENT', title: 'Absent at first step (awaiting review)', blocks: 'none', scope: 'placement', flags: null, debar_total: null, count_category: null }
    : base;
  const inserted = await t.run(
      `INSERT INTO penalty_cases (id, student_id, rule_code, title, blocks, scope, flags, debar_total, debar_used, count_category,
         status, source, reason, evidence, cycle, job_id, application_id, ref_key, created_by, created_at, decided_by, decided_at)
       VALUES (?,?,?,?,?,?,?,?,0,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT (ref_key) DO NOTHING`,
      [id, studentId, row.rule_code, row.title, row.blocks, row.scope, row.flags, row.debar_total, row.count_category,
        status, source, reason || null, evidence || null, currentCycle(), jobId || null, applicationId || null, refKey || null,
        actor?.id ?? null, nowSql(), status === 'active' ? actor?.id ?? null : null, status === 'active' ? nowSql() : null]
    );
  if (!inserted.changes) return null;
  await addEvent(t, id, actor, status === 'active' ? 'imposed' : 'proposed', reason);
  if (status === 'active') await notifyImposed(t, id);
  return id;
}

export async function notifyImposed(t, caseId) {
  const c = await t.one('SELECT * FROM penalty_cases WHERE id = ?', [caseId]);
  await queueNotification(
    t, c.student_id, `Placement penalty recorded: ${c.title}`,
    `A penalty under the Placement Policy has been recorded on your account.\n\nRule ${c.rule_code}: ${c.title}\nReason: ${c.reason || 'See the portal'}\nConsequence: ${consequenceText(c)}.\n\n` +
    'You can read the details and submit an appeal from the Penalties page of the placement portal.'
  );
}

// An absence at the first step is sorted into A1, A2 or A3 by how many earlier ones this student has this cycle.
async function resolveAbsence(t, c) {
  if (c.rule_code !== 'ABSENT') return RULE_BY_CODE[c.rule_code];
  const job = c.job_id ? await t.one('SELECT job_type, intern_6m FROM jobs WHERE id = ?', [c.job_id]) : null;
  if (job && (isInternship(job.job_type) || job.intern_6m)) {
    const s = await t.one('SELECT program, batch FROM students WHERE id = ?', [c.student_id]);
    return RULE_BY_CODE[studentGroup(s) === 'prefinal_btech' ? 'B2' : 'B1'];
  }
  const prior = await t.one(
    `SELECT COUNT(*) AS n FROM penalty_cases WHERE student_id = ? AND cycle = ? AND rule_code IN ('A1','A2','A3') AND status IN ('active','completed')`,
    [c.student_id, c.cycle]
  );
  return RULE_BY_CODE[['A1', 'A2', 'A3'][Math.min(Number(prior.n), 2)]];
}

export async function confirmCase(t, c, actor, note) {
  const rule = await resolveAbsence(t, c);
  const r = fromRule(rule);
  await t.run(
    `UPDATE penalty_cases SET rule_code=?, title=?, blocks=?, scope=?, flags=?, debar_total=?, count_category=?,
       status='active', decided_by=?, decided_at=? WHERE id = ?`,
    [r.rule_code, r.title, r.blocks, r.scope, r.flags, r.debar_total, r.count_category, actor?.id ?? null, nowSql(), c.id]
  );
  await addEvent(t, c.id, actor, 'confirmed', note);
  await notifyImposed(t, c.id);
  await audit(t, actor, 'penalty.confirm', 'penalty', c.id, { rule: r.rule_code, studentId: c.student_id });
}

export async function closeCase(t, c, actor, status, note) {
  await t.run('UPDATE penalty_cases SET status = ?, closed_at = ?, decided_by = ?, decided_at = ? WHERE id = ?',
    [status, nowSql(), actor?.id ?? null, nowSql(), c.id]);
  await addEvent(t, c.id, actor, status, note);
  await audit(t, actor, `penalty.${status}`, 'penalty', c.id, { studentId: c.student_id, note });
  // The student only hears about a case once it was imposed, so closing a never-confirmed proposal is silent.
  if ((status === 'lifted' || status === 'dismissed') && c.status !== 'pending') {
    await queueNotification(
      t, c.student_id, `Placement penalty ${status === 'lifted' ? 'lifted' : 'withdrawn'}: ${c.title}`,
      `The penalty "${c.title}" (${c.rule_code}) on your account has been ${status === 'lifted' ? 'lifted' : 'withdrawn'}.\n\nNote from the placement office: ${note}`
    );
  }
}

// ---- hooks used by the rest of the module ------------------------------------------------------

// A job has just opened: it counts against every active "next N companies" debarment that applies to it.
export async function consumeDebarments(t, job) {
  const type = job.intern_6m ? 'intern_6m' : (job.job_type || 'fulltime');
  const cases = await t.all(
    `SELECT * FROM penalty_cases WHERE status = 'active' AND blocks = 'debar_companies' AND debar_used < debar_total`
  );
  for (const c of cases) {
    if (c.count_category && c.count_category !== job.category) continue;
    if (c.scope !== 'both' && (c.scope === 'internship') !== isInternship(type)) continue;
    const s = await t.one('SELECT * FROM students WHERE id = ?', [c.student_id]);
    if (!s || applyBlockers(s, { ...job, status: 'open' }).length) continue;
    await t.run('INSERT INTO penalty_debarred_jobs (case_id, job_id) VALUES (?,?)', [c.id, job.id]);
    const used = Number(c.debar_used) + 1;
    const done = used >= Number(c.debar_total);
    await t.run('UPDATE penalty_cases SET debar_used = ?, status = ?, closed_at = ? WHERE id = ?',
      [used, done ? 'completed' : 'active', done ? nowSql() : null, c.id]);
    if (done) await addEvent(t, c.id, null, 'completed', `All ${c.debar_total} companies counted`);
  }
}

// After attendance is marked: propose cases for absences, and withdraw the proposal if it is corrected.
// create=false only dismisses proposals that were corrected; it never proposes a new penalty.
export async function flagAbsences(t, round, actor, { create = true } = {}) {
  const rows = await t.all(
    `SELECT ar.id AS ar_id, ar.attendance, a.id AS application_id, a.student_id, a.status
     FROM application_rounds ar JOIN applications a ON a.id = ar.application_id WHERE ar.round_id = ?`,
    [round.id]
  );
  for (const x of rows) {
    const refKey = `absent:${x.ar_id}`;
    if (x.attendance === 'absent' && x.status !== 'withdrawn') {
      if (!create) continue;
      if (round.seq === 1) {
        await createCase(t, { studentId: x.student_id, rule: null, jobId: round.job_id, applicationId: x.application_id, refKey, source: 'system', status: 'pending', actor,
          reason: `Absent at the first step "${round.name}" after registering.` });
      } else {
        await createCase(t, { studentId: x.student_id, rule: RULE_BY_CODE.A4, jobId: round.job_id, applicationId: x.application_id, refKey, source: 'system', status: 'pending', actor,
          reason: `Absent at round ${round.seq} "${round.name}" after being shortlisted.` });
      }
    } else if (x.attendance !== 'absent') {
      const open = await t.one("SELECT * FROM penalty_cases WHERE ref_key = ? AND status = 'pending'", [refKey]);
      if (open) await closeCase(t, open, actor, 'dismissed', 'Attendance was corrected');
    }
  }
}

