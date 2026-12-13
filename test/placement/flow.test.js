import test from 'node:test';
import assert from 'node:assert/strict';
import { startApp, PDF, csv } from './helpers.js';
import { makePayload } from '../../rules/placement/services/attendance.js';

async function setup() {
  const h = await startApp();
  const admin = await h.addAuthUser('admin@iiitd.test', 'admin');
  const superAdmin = await h.addAuthUser('root@iiitd.test', 'super_admin');
  const scp = (await h.addStudent({ roll: 'S1', name: 'Sam Coordinator', role: 'scp' }));
  const r = {
    r1: await h.addStudent({ roll: 'R1', name: 'Asha Rao', cgpa: 8.5 }),
    r2: await h.addStudent({ roll: 'R2', name: 'Ben Thomas', cgpa: 7 }),
    r3: await h.addStudent({ roll: 'R3', name: 'Cara Dsouza', branch: 'ECE', cgpa: 9 }),
    r4: await h.addStudent({ roll: 'R4', name: 'Dev Patel', cgpa: 5 }),
  };
  return { h, admin, superAdmin, scp, r };
}

const mkJob = (h, admin, title, rounds, extra = {}) =>
  h.call('POST', '/jobs', { token: admin, body: { companyName: `Co ${title}`, title, rounds, ...extra } });

test('role boundaries: students cannot reach admin routes, scp can run attendance but not shortlists', async () => {
  const { h, admin, superAdmin, scp, r } = await setup();
  assert.equal((await h.call('GET', '/jobs')).status, 401);
  assert.equal((await h.call('GET', '/admin/stats', { token: r.r1.token })).status, 403);
  assert.equal((await h.call('POST', '/jobs', { token: r.r1.token, body: {} })).status, 403);
  assert.equal((await h.call('GET', '/admin/stats', { token: superAdmin })).status, 200);
  assert.equal((await h.call('GET', '/rounds', { token: r.r1.token })).status, 403);
  assert.equal((await h.call('GET', '/rounds', { token: scp.token })).status, 200);
  // an admin has no student profile, so student-only endpoints refuse
  assert.equal((await h.call('GET', '/applications/mine', { token: admin })).status, 404);
  assert.equal((await h.call('GET', '/resumes/mine', { token: admin })).status, 403);
  await h.stop();
});

test('full drive: apply, QR attendance, shortlist by mixed ids, offer, accept makes student ineligible', async () => {
  const { h, admin, scp, r } = await setup();
  const tok = Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v.token]));

  const resumes = {};
  for (const u of ['r1', 'r2', 'r3', 'r4']) {
    const up = await h.call('POST', '/resumes', { token: tok[u], form: PDF() });
    assert.equal(up.status, 201, up.text);
    resumes[u] = up.body.id;
  }
  const notPdf = new FormData();
  notPdf.append('file', new Blob(['hello'], { type: 'application/pdf' }), 'evil.pdf');
  assert.equal((await h.call('POST', '/resumes', { token: tok.r1, form: notPdf })).status, 400);

  const A = (await mkJob(h, admin, 'Job A', [{ name: 'Online test' }, { name: 'Interview', kind: 'interview' }], { minCgpa: 6, allowedBranches: ['CSE', 'ECE'], batch: 2027 })).body;
  const B = (await mkJob(h, admin, 'Job B', [{ name: 'Test' }])).body;
  assert.equal(A.status, 'draft');

  assert.equal((await h.call('GET', '/jobs', { token: tok.r1 })).body.length, 0, 'drafts are hidden');
  for (const j of [A, B]) assert.equal((await h.call('PATCH', `/jobs/${j.id}`, { token: admin, body: { status: 'open' } })).status, 200);

  // R4 has cgpa 5 < 6
  const r4A = (await h.call('GET', '/jobs', { token: tok.r4 })).body.find((j) => j.id === A.id);
  assert.equal(r4A.canApply, false);
  assert.match(r4A.blockers[0], /Minimum CGPA/);
  assert.equal((await h.call('POST', `/jobs/${A.id}/apply`, { token: tok.r4, body: { resumeId: resumes.r4 } })).status, 422);

  for (const u of ['r1', 'r2', 'r3']) assert.equal((await h.call('POST', `/jobs/${A.id}/apply`, { token: tok[u], body: { resumeId: resumes[u] } })).status, 201);
  assert.equal((await h.call('POST', `/jobs/${A.id}/apply`, { token: tok.r1, body: { resumeId: resumes.r1 } })).status, 409);
  for (const u of ['r1', 'r3']) assert.equal((await h.call('POST', `/jobs/${B.id}/apply`, { token: tok[u], body: { resumeId: resumes[u] } })).status, 201);
  assert.equal((await h.call('POST', `/jobs/${B.id}/apply`, { token: tok.r2, body: { resumeId: resumes.r1 } })).status, 400, "someone else's resume");

  // ----- round 1 attendance, run by an SCP (student on duty) -----
  const rounds = (await h.call('GET', `/jobs/${A.id}`, { token: admin })).body.rounds;
  const r1id = rounds[0].id;
  const sess = (await h.call('POST', `/rounds/${r1id}/sessions`, { token: scp.token })).body;
  const tokenResp = (await h.call('GET', `/sessions/${sess.id}/token`, { token: scp.token })).body;
  assert.equal(tokenResp.total, 3);
  assert.ok(tokenResp.expiresInMs > 0 && tokenResp.expiresInMs <= 5000);

  const mine = (await h.call('GET', '/applications/mine', { token: tok.r1 })).body.find((a) => a.jobId === A.id);
  assert.equal(mine.rounds[0].attendanceOpen, true);
  assert.equal(mine.rounds[1].reached, false);

  const mark = (u, payload) => h.call('POST', '/attendance/mark', { token: tok[u], body: { payload } });
  assert.equal((await mark('r1', tokenResp.payload)).status, 200);
  assert.equal((await mark('r1', tokenResp.payload)).body.already, true);
  assert.equal((await mark('r2', makePayload({ id: sess.id, secret: 'f'.repeat(64) }))).status, 400, 'forged code');
  assert.equal((await mark('r4', tokenResp.payload)).status, 403, 'not on the list');
  assert.equal((await mark('r3', (await h.call('GET', `/sessions/${sess.id}/token`, { token: scp.token })).body.payload)).status, 200);

  const bad = await h.call('POST', `/rounds/${r1id}/attendance`, { token: scp.token, body: { studentId: r.r2.id, attendance: 'present' } });
  assert.equal(bad.status, 400, 'manual override needs a reason');
  const ok = await h.call('POST', `/rounds/${r1id}/attendance`, { token: scp.token, body: { studentId: r.r2.id, attendance: 'present', note: 'Phone battery died' } });
  assert.equal(ok.status, 200);

  assert.equal((await h.call('POST', `/sessions/${sess.id}/close`, { token: scp.token })).status, 200);
  assert.equal((await mark('r1', tokenResp.payload)).status, 409, 'closed session');

  // ----- shortlist: R1 by roll number, R3 by name only; R2 dropped. SCP may not do this. -----
  const form = () => csv('Roll,Name\nR1,\n,cara dsouza\nR9,Ghost\n');
  assert.equal((await h.call('POST', `/rounds/${r1id}/shortlist/preview`, { token: scp.token, form: form() })).status, 403);
  const preview = await h.call('POST', `/rounds/${r1id}/shortlist/preview`, { token: admin, form: form() });
  assert.equal(preview.status, 200, preview.text);
  assert.equal(preview.body.summary.matched, 2);
  assert.equal(preview.body.summary.notFound, 1);
  const ids = preview.body.rows.filter((x) => x.status === 'matched').map((x) => x.student.studentId);
  assert.equal((await h.call('POST', `/rounds/${r1id}/shortlist/confirm`, { token: admin, body: { studentIds: [...ids, r.r4.id] } })).status, 400, 'non-participant refused');
  const confirm = await h.call('POST', `/rounds/${r1id}/shortlist/confirm`, { token: admin, body: { studentIds: ids } });
  assert.equal(confirm.status, 200, confirm.text);
  assert.deepEqual([confirm.body.shortlisted, confirm.body.rejected], [2, 1]);
  assert.equal((await h.call('POST', `/rounds/${r1id}/shortlist/confirm`, { token: admin, body: { studentIds: ids } })).status, 409, 'cannot finalise twice');

  assert.equal((await h.call('GET', `/jobs/${A.id}`, { token: admin })).body.status, 'closed');
  const apps = (await h.call('GET', `/jobs/${A.id}/applications`, { token: admin })).body;
  assert.deepEqual(apps.map((a) => [a.student.rollNo, a.status]), [['R1', 'active'], ['R2', 'rejected'], ['R3', 'active']]);
  const round2 = (await h.call('GET', `/jobs/${A.id}`, { token: admin })).body.rounds[1];
  assert.equal(round2.status, 'active');
  assert.equal(round2.participants, 2);

  // ----- round 2 -> final selection -----
  const s2 = (await h.call('POST', `/rounds/${round2.id}/sessions`, { token: scp.token })).body;
  const t2 = (await h.call('GET', `/sessions/${s2.id}/token`, { token: scp.token })).body.payload;
  assert.equal((await mark('r1', t2)).status, 200);
  assert.equal((await mark('r2', t2)).status, 403, 'rejected student is not on round 2');
  const final = await h.call('POST', `/rounds/${round2.id}/shortlist/confirm`, { token: admin, body: { studentIds: [apps[0].student.id] } });
  assert.equal(final.status, 200, final.text);
  assert.equal(final.body.nextRound, null);
  const after = (await h.call('GET', `/jobs/${A.id}/applications`, { token: admin })).body;
  assert.deepEqual(after.map((a) => a.status), ['selected', 'rejected', 'rejected']);

  // ----- Job B: both go through; R1 ends up with two offers -----
  const bRound = (await h.call('GET', `/jobs/${B.id}`, { token: admin })).body.rounds[0];
  const bApps = (await h.call('GET', `/jobs/${B.id}/applications`, { token: admin })).body;
  assert.equal((await h.call('POST', `/rounds/${bRound.id}/shortlist/confirm`, { token: admin, body: { studentIds: bApps.map((a) => a.student.id) } })).status, 200);

  const appA = after.find((a) => a.student.rollNo === 'R1');
  const appB = bApps.find((a) => a.student.rollNo === 'R1');
  const offerA = (await h.call('POST', '/offers', { token: admin, body: { applicationId: appA.id, ctcText: '12 LPA' } })).body;
  const offerB = (await h.call('POST', '/offers', { token: admin, body: { applicationId: appB.id } })).body;
  assert.equal(offerA.status, 'pending');
  assert.equal((await h.call('POST', '/offers', { token: admin, body: { applicationId: after.find((a) => a.student.rollNo === 'R2').id } })).status, 409);

  const [x, y] = await Promise.all([
    h.call('POST', `/offers/${offerA.id}/accept`, { token: tok.r1 }),
    h.call('POST', `/offers/${offerB.id}/accept`, { token: tok.r1 }),
  ]);
  assert.deepEqual([x.status, y.status].sort(), [200, 409]);
  const winnerIsA = x.status === 200;
  const offers = (await h.call('GET', '/offers/mine', { token: tok.r1 })).body;
  assert.equal(offers.filter((o) => o.status === 'accepted').length, 1);
  assert.equal(offers.filter((o) => o.status === 'rescinded').length, 1);

  // the existing Anthropod eligibility columns reflect it, so the student dashboard shows "Not Eligible"
  const row = await h.db.one('SELECT * FROM students WHERE id = ?', [r.r1.id]);
  assert.equal(row.eligible_for_placement, 0);
  assert.equal(row.ineligibility_reason, 'Other');
  assert.equal(row.ineligibility_comment, 'Accepted an offer');
  assert.ok(row.placed_at);

  const myApps = (await h.call('GET', '/applications/mine', { token: tok.r1 })).body;
  assert.deepEqual(myApps.map((a) => a.status).sort(), ['placed', 'withdrawn']);
  assert.equal(myApps.find((a) => a.jobId === (winnerIsA ? A.id : B.id)).status, 'placed');

  const C = (await mkJob(h, admin, 'Job C', [{ name: 'Test' }])).body;
  await h.call('PATCH', `/jobs/${C.id}`, { token: admin, body: { status: 'open' } });
  const cView = (await h.call('GET', '/jobs', { token: tok.r1 })).body.find((j) => j.id === C.id);
  assert.equal(cView.canApply, false);
  assert.match(cView.blockers.join(' '), /not eligible/);
  assert.equal((await h.call('POST', `/jobs/${C.id}/apply`, { token: tok.r1, body: { resumeId: resumes.r1 } })).status, 422);

  // rescinding the accepted offer restores eligibility
  const acceptedId = offers.find((o) => o.status === 'accepted').id;
  assert.equal((await h.call('POST', `/offers/${acceptedId}/rescind`, { token: admin })).status, 200);
  const back = await h.db.one('SELECT * FROM students WHERE id = ?', [r.r1.id]);
  assert.deepEqual([back.eligible_for_placement, back.ineligibility_reason, back.placed_at], [1, null, null]);
  assert.equal((await h.call('GET', '/applications/mine', { token: tok.r1 })).body.filter((a) => a.status === 'selected').length, 1);

  const audit = (await h.call('GET', '/admin/audit', { token: admin })).body;
  const actions = new Set(audit.map((a) => a.action));
  for (const a of ['job.create', 'round.finalise', 'offer.accept', 'offer.rescind', 'attendance.manual']) assert.ok(actions.has(a), a);
  assert.ok(audit.some((a) => a.actor_email === 'admin@iiitd.test'));
  await h.stop();
});

test('rescinding does not restore a student who was banned in the meantime', async () => {
  const { h, admin, r } = await setup();
  const J = (await mkJob(h, admin, 'J', [{ name: 'T' }])).body;
  await h.call('PATCH', `/jobs/${J.id}`, { token: admin, body: { status: 'open' } });
  const up = (await h.call('POST', '/resumes', { token: r.r1.token, form: PDF() })).body;
  await h.call('POST', `/jobs/${J.id}/apply`, { token: r.r1.token, body: { resumeId: up.id } });
  const rid = (await h.call('GET', `/jobs/${J.id}`, { token: admin })).body.rounds[0].id;
  await h.call('POST', `/rounds/${rid}/shortlist/confirm`, { token: admin, body: { studentIds: [r.r1.id] } });
  const app = (await h.call('GET', `/jobs/${J.id}/applications`, { token: admin })).body[0];
  const offer = (await h.call('POST', '/offers', { token: admin, body: { applicationId: app.id } })).body;
  await h.call('POST', `/offers/${offer.id}/accept`, { token: r.r1.token });
  // an admin bans them using the existing flow (reason becomes 'Ban')
  await h.db.run("UPDATE students SET banned = 1, ineligibility_reason = 'Ban', ineligibility_comment = 'Misconduct' WHERE id = ?", [r.r1.id]);
  await h.call('POST', `/offers/${offer.id}/rescind`, { token: admin });
  const row = await h.db.one('SELECT * FROM students WHERE id = ?', [r.r1.id]);
  assert.equal(row.eligible_for_placement, 0, 'still ineligible because of the ban');
  assert.equal(row.placed_at, null);
  await h.stop();
});

test('inactive, banned and ineligible students cannot apply; only admins flip inactive', async () => {
  const { h, admin, r } = await setup();
  const J = (await mkJob(h, admin, 'J', [{ name: 'T' }])).body;
  await h.call('PATCH', `/jobs/${J.id}`, { token: admin, body: { status: 'open' } });
  const up = (await h.call('POST', '/resumes', { token: r.r2.token, form: PDF() })).body;

  assert.equal((await h.call('PATCH', `/students/${r.r2.id}/status`, { token: r.r2.token, body: { status: 'inactive' } })).status, 403);
  const off = await h.call('PATCH', `/students/${r.r2.id}/status`, { token: admin, body: { status: 'inactive' } });
  assert.equal(off.status, 200);
  assert.ok(off.body.inactiveSince);
  const blocked = await h.call('POST', `/jobs/${J.id}/apply`, { token: r.r2.token, body: { resumeId: up.id } });
  assert.equal(blocked.status, 422);
  assert.match(blocked.body.error, /inactive/);

  const on = await h.call('PATCH', `/students/${r.r2.id}/status`, { token: admin, body: { status: 'active' } });
  assert.equal(on.body.inactiveSince, null);
  await h.db.run("UPDATE students SET banned = 1, eligible_for_placement = 0, ineligibility_reason = 'Ban' WHERE id = ?", [r.r2.id]);
  const banned = await h.call('POST', `/jobs/${J.id}/apply`, { token: r.r2.token, body: { resumeId: up.id } });
  assert.equal(banned.status, 422);
  assert.match(banned.body.error, /suspended/);
  await h.db.run("UPDATE students SET banned = 0, eligible_for_placement = 1, ineligibility_reason = NULL WHERE id = ?", [r.r2.id]);
  assert.equal((await h.call('POST', `/jobs/${J.id}/apply`, { token: r.r2.token, body: { resumeId: up.id } })).status, 201);
  await h.stop();
});

test('attendance: bad scans are refused but never lock the student out', async () => {
  const { h, admin, scp, r } = await setup();
  const J = (await mkJob(h, admin, 'J', [{ name: 'T' }])).body;
  await h.call('PATCH', `/jobs/${J.id}`, { token: admin, body: { status: 'open' } });
  const up = (await h.call('POST', '/resumes', { token: r.r1.token, form: PDF() })).body;
  await h.call('POST', `/jobs/${J.id}/apply`, { token: r.r1.token, body: { resumeId: up.id } });
  const rid = (await h.call('GET', `/jobs/${J.id}`, { token: admin })).body.rounds[0].id;
  const sess = (await h.call('POST', `/rounds/${rid}/sessions`, { token: scp.token })).body;
  const good = (await h.call('GET', `/sessions/${sess.id}/token`, { token: scp.token })).body.payload;
  const forged = `${sess.id}.${good.split('.')[1]}.${'0'.repeat(20)}`;
  for (let i = 0; i < 8; i++) assert.equal((await h.call('POST', '/attendance/mark', { token: r.r1.token, body: { payload: forged } })).status, 400);
  assert.equal((await h.call('POST', '/attendance/mark', { token: r.r1.token, body: { payload: good } })).status, 200);
  await h.stop();
});

test('a placecom member can apply like any student (QR needs a duty, see the round gating test)', async () => {
  const h = await startApp();
  const admin = await h.addAuthUser('admin@iiitd.test', 'admin');
  const pc = await h.addStudent({ roll: 'P1', name: 'Pia Placecom', role: 'placecom' });
  const J = (await mkJob(h, admin, 'J', [{ name: 'T' }])).body;
  await h.call('PATCH', `/jobs/${J.id}`, { token: admin, body: { status: 'open' } });
  const up = (await h.call('POST', '/resumes', { token: pc.token, form: PDF() })).body;
  assert.equal((await h.call('POST', `/jobs/${J.id}/apply`, { token: pc.token, body: { resumeId: up.id } })).status, 201);
  assert.equal((await h.call('GET', '/rounds', { token: pc.token })).status, 200);
  // admin list of jobs
  assert.equal((await h.call('GET', '/jobs/manage', { token: admin })).body.length, 1);
  assert.equal((await h.call('GET', '/jobs/manage', { token: pc.token })).status, 403);
  await h.stop();
});

test('QR for a round: SCP and admin always, placecom only when assigned that round by a duty', async () => {
  const { h, admin, scp, r } = await setup();
  const p1 = await h.addStudent({ roll: 'P1', name: 'Pia Placecom', role: 'placecom' });
  const p2 = await h.addStudent({ roll: 'P2', name: 'Paul Placecom', role: 'placecom' });
  const job = (await mkJob(h, admin, 'Gate', [{ name: 'Test', kind: 'test' }])).body;
  await h.call('PATCH', `/jobs/${job.id}`, { token: admin, body: { status: 'open' } });
  const rid = (await h.call('GET', `/jobs/${job.id}`, { token: admin })).body.rounds[0].id;
  // Nobody has applied yet: the round is not live for anyone.
  assert.equal((await h.call('GET', '/rounds', { token: scp.token })).body.length, 0);
  const resume = (await h.call('POST', '/resumes', { token: r.r1.token, form: PDF() })).body;
  assert.equal((await h.call('POST', `/jobs/${job.id}/apply`, { token: r.r1.token, body: { resumeId: resume.id } })).status, 201);
  assert.equal((await h.call('GET', '/rounds', { token: scp.token })).body.length, 1, 'SCP sees it');
  assert.equal((await h.call('GET', '/rounds', { token: p1.token })).body.length, 0, 'placecom without duty sees nothing');
  assert.equal((await h.call('POST', `/rounds/${rid}/sessions`, { token: p1.token })).status, 403);
  await h.db.run("INSERT INTO duties (assigned_to_student_id, round_id,duty_group_id,assigned_by_email,company_name,duty_type,duty_date) VALUES (?, ?,'fixture','a@example.test','Fixture','PPT',CURRENT_DATE)", [p1.id, rid]);
  assert.equal((await h.call('GET', '/rounds', { token: p1.token })).body.length, 1, 'assigned placecom sees it');
  assert.equal((await h.call('GET', '/rounds', { token: p2.token })).body.length, 0, 'other placecom still blind');
  assert.equal((await h.call('POST', `/rounds/${rid}/sessions`, { token: p2.token })).status, 403);
  const sess = await h.call('POST', `/rounds/${rid}/sessions`, { token: p1.token });
  assert.ok([200, 201].includes(sess.status), 'assigned placecom starts QR');
  assert.equal((await h.call('GET', `/sessions/${sess.body.id}/token`, { token: p1.token })).status, 200);
  assert.equal((await h.call('GET', `/sessions/${sess.body.id}/token`, { token: p2.token })).status, 403);
  assert.equal((await h.call('GET', `/sessions/${sess.body.id}/token`, { token: scp.token })).status, 200);
  await h.db.run("UPDATE duties SET status = 'completed'");
  assert.equal((await h.call('GET', '/rounds', { token: p1.token })).body.length, 0, 'completed duty no longer grants QR');
  await h.stop();
});
