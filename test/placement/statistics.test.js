process.env.PLACEMENT_FINAL_YEAR = '2027';
import test from 'node:test';
import assert from 'node:assert/strict';
import { startApp, PDF } from './helpers.js';

async function setup() {
  const h = await startApp();
  const admin = await h.addAuthUser('admin@iiitd.test', 'admin');
  const scp = await h.addStudent({ roll: 'S1', name: 'Sam Coordinator', role: 'scp', cgpa: 3 });
  const resume = async (s) => (await h.call('POST', '/resumes', { token: s.token, form: PDF() })).body.id;
  const jobs = [];
  for (let i = 1; i <= 4; i++) {
    const j = (await h.call('POST', '/jobs', { token: admin, body: { companyName: `Co${i}`, title: `Role ${i}`, minCgpa: 7, rounds: [{ name: 'Test' }, { name: 'Interview', kind: 'interview' }] } })).body;
    await h.call('PATCH', `/jobs/${j.id}`, { token: admin, body: { status: 'open' } });
    jobs.push(j);
  }
  const apply = async (j, s) => h.call('POST', `/jobs/${j.id}/apply`, { token: s.token, body: { resumeId: s.resume || (s.resume = await resume(s)) } });
  return { h, admin, scp, jobs, apply };
}

test('statistics: penalties lower the eligible count, applied jobs still count, profile shows rounds', async () => {
  const { h, admin, scp, jobs, apply } = await setup();
  const a = await h.addStudent({ roll: 'A1', name: 'Asha Alpha', cgpa: 8 });
  const b = await h.addStudent({ roll: 'B1', name: 'Bala Beta', cgpa: 5 });
  const c = await h.addStudent({ roll: 'C1', name: 'Chitra Gamma', cgpa: 9, branch: 'ECE' });
  assert.equal((await apply(jobs[0], a)).status, 201);
  assert.equal((await apply(jobs[2], c)).status, 201);
  const r1 = (await h.call('GET', `/jobs/${jobs[0].id}`, { token: admin })).body.rounds[0].id;
  const mk = await h.call('POST', `/rounds/${r1}/attendance`, { token: scp.token, body: { studentId: a.id, attendance: 'present', note: 'test run' } });
  assert.equal(mk.status, 200, mk.text);

  // before any penalty: A and C are eligible for all 4, B for none
  let ov = (await h.call('GET', '/statistics/overview', { token: admin })).body;
  assert.equal(ov.totals.jobs, 4);
  assert.equal(ov.totals.students, 4);
  let pa = (await h.call('GET', `/statistics/students/${a.id}`, { token: admin })).body;
  assert.equal(pa.summary.eligibleJobs, 4);
  assert.equal(pa.summary.blockedByPenalty, 0);

  // a penalty debars A and C from jobs 3 and 4 (C already applied to job 3, so it still counts for C)
  for (const s of [a, c]) {
    await h.db.run(
      `INSERT INTO penalty_cases (id, student_id, rule_code, title, blocks, scope, status, source, created_at) VALUES (?,?,?,?,?,?,?,?,?)`,
      [`case-${s.id}`, s.id, 'A1', 'Absent', 'debar_companies', 'both', 'active', 'manual', h.nowSql()]
    );
    for (const j of [jobs[2], jobs[3]]) await h.db.run('INSERT INTO penalty_debarred_jobs (case_id, job_id) VALUES (?,?)', [`case-${s.id}`, j.id]);
  }
  pa = (await h.call('GET', `/statistics/students/${a.id}`, { token: admin })).body;
  assert.equal(pa.summary.eligibleJobs, 2, 'eligible for 4, debarred from 2 -> sits for 2');
  assert.equal(pa.summary.blockedByPenalty, 2);
  assert.equal(pa.summary.applied, 1);
  assert.equal(pa.summary.roundsAttended, 1);
  assert.equal(pa.summary.penalties, 1);
  const j1 = pa.jobs.find((x) => x.jobId === jobs[0].id);
  assert.equal(j1.applied, true);
  assert.equal(j1.roundsTotal, 2);
  assert.equal(j1.roundsAttended, 1);
  assert.equal(pa.jobs.filter((x) => x.eligibility === 'blocked_by_penalty').length, 2);
  const pc = (await h.call('GET', `/statistics/students/${c.id}`, { token: admin })).body;
  assert.equal(pc.summary.eligibleJobs, 3, 'job 3 still counts because C applied before the penalty');
  assert.equal(pc.summary.blockedByPenalty, 1);
  const pb = (await h.call('GET', `/statistics/students/${b.id}`, { token: admin })).body;
  assert.equal(pb.summary.eligibleJobs, 0);
  assert.equal(pb.jobs.length, 0);

  ov = (await h.call('GET', '/statistics/overview', { token: admin })).body;
  assert.equal(ov.totals.eligibleTotal, 2 + 3);
  assert.equal(ov.totals.blockedTotal, 3);
  assert.equal(ov.totals.applicationsTotal, 2);
  assert.equal(ov.totals.withPenalty, 2);
  const cse = ov.branches.find((x) => x.branch === 'CSE' && x.program === 'BTech');
  const ece = ov.branches.find((x) => x.branch === 'ECE');
  assert.equal(cse.students, 3);
  assert.equal(cse.applicants, 1);
  assert.equal(ece.students, 1);
  assert.equal(ece.eligibleTotal, 3);
  assert.equal(ov.jobTypes.fulltime, 4);

  // search and access
  const found = (await h.call('GET', '/statistics/students?q=asha', { token: admin })).body;
  assert.equal(found.length, 1);
  assert.equal(found[0].rollNo, 'A1');
  assert.deepEqual((await h.call('GET', '/statistics/students?q=a', { token: admin })).body, []);
  assert.equal((await h.call('GET', '/statistics/overview', { token: a.token })).status, 403);
  assert.equal((await h.call('GET', '/statistics/overview', { token: scp.token })).status, 403);
  assert.equal((await h.call('GET', '/statistics/students/99999', { token: admin })).status, 404);
  await h.stop();
});

test('statistics: a placed student keeps the jobs they could sit for and ignores later ones', async () => {
  const { h, admin, jobs } = await setup();
  const p = await h.addStudent({ roll: 'P1', name: 'Placed Person', cgpa: 9 });
  await h.db.run("UPDATE students SET eligible_for_placement = 0, ineligibility_reason = 'Other', placed_at = ? WHERE id = ?", ['2000-01-01 00:00:00', p.id]);
  let pp = (await h.call('GET', `/statistics/students/${p.id}`, { token: admin })).body;
  assert.equal(pp.summary.eligibleJobs, 0, 'every job was created after the placement');
  await h.db.run("UPDATE students SET placed_at = ? WHERE id = ?", ['2999-01-01 00:00:00', p.id]);
  pp = (await h.call('GET', `/statistics/students/${p.id}`, { token: admin })).body;
  assert.equal(pp.summary.eligibleJobs, jobs.length);
  assert.equal(pp.summary.placed, true);
  await h.stop();
});

test('job report PDF: admins download it, students and coordinators cannot', async () => {
  const { h, admin, scp, jobs } = await setup();
  const a = await h.addStudent({ roll: 'R1', name: 'Reader', cgpa: 9 });
  const res = await fetch(`${h.base}/api/placement/jobs/${jobs[0].id}/report.pdf`, { headers: { Authorization: `Bearer ${admin}` } });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'application/pdf');
  assert.match(res.headers.get('content-disposition'), /job-report-Co1-Role-1\.pdf/);
  assert.equal(Buffer.from(await res.arrayBuffer()).subarray(0, 5).toString(), '%PDF-');
  assert.equal((await h.call('GET', `/jobs/${jobs[0].id}/report.pdf`, { token: a.token })).status, 403);
  assert.equal((await h.call('GET', `/jobs/${jobs[0].id}/report.pdf`, { token: scp.token })).status, 403);
  await h.stop();
});
