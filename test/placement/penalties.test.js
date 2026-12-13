process.env.PLACEMENT_FINAL_YEAR = '2027';
import test from 'node:test';
import assert from 'node:assert/strict';
import { startApp, PDF } from './helpers.js';

async function setup() {
  const h = await startApp();
  const admin = await h.addAuthUser('admin@iiitd.test', 'admin');
  const scp = await h.addStudent({ roll: 'S1', name: 'Sam Coordinator', role: 'scp' });
  const resume = async (s) => (await h.call('POST', '/resumes', { token: s.token, form: PDF() })).body.id;
  const job = async (title, extra = {}, rounds = [{ name: 'PPT' }, { name: 'Interview', kind: 'interview' }]) => {
    const j = (await h.call('POST', '/jobs', { token: admin, body: { companyName: `Co ${title}`, title, rounds, category: 'A_PLUS', ...extra } })).body;
    return j;
  };
  const open = (j) => h.call('PATCH', `/jobs/${j.id}`, { token: admin, body: { status: 'open' } });
  const apply = async (j, s) => h.call('POST', `/jobs/${j.id}/apply`, { token: s.token, body: { resumeId: s.resume || (s.resume = await resume(s)) } });
  const round1 = async (j) => (await h.call('GET', `/jobs/${j.id}`, { token: admin })).body.rounds[0].id;
  const mark = async (j, s, attendance) =>
    h.call('POST', `/rounds/${await round1(j)}/attendance`, { token: scp.token, body: { studentId: s.id, attendance, note: 'test run' } });
  const closeAtt = async (j) => h.call('POST', `/rounds/${await round1(j)}/attendance/close`, { token: scp.token });
  return { h, admin, scp, job, open, apply, round1, mark, closeAtt };
}

test('withdrawal: a student can withdraw before the deadline, not after; an admin always can with a reason', async () => {
  const { h, admin, job, open, apply } = await setup();
  const a = await h.addStudent({ roll: 'W1', name: 'A' });
  const b = await h.addStudent({ roll: 'W2', name: 'B' });
  const c = await h.addStudent({ roll: 'W3', name: 'C' });
  const future = new Date(Date.now() + 86400000).toISOString().slice(0, 16);
  const j = await job('Win', { applyDeadline: future });
  await open(j);
  for (const s of [a, b, c]) assert.equal((await apply(j, s)).status, 201);
  const mineOf = async (s) => (await h.call('GET', '/applications/mine', { token: s.token })).body[0];
  const ma = await mineOf(a);
  assert.equal(ma.canWithdraw, true);
  // someone else's application is off limits
  assert.equal((await h.call('POST', `/applications/${ma.id}/withdraw`, { token: b.token, body: {} })).status, 403);
  // own application, no reason needed
  assert.equal((await h.call('POST', `/applications/${ma.id}/withdraw`, { token: a.token, body: {} })).status, 200);
  const after = await mineOf(a);
  assert.equal(after.status, 'withdrawn');
  assert.equal(after.canWithdraw, false);
  assert.equal(after.withdrawComment, 'Withdrawn by the student');
  assert.equal((await h.call('POST', `/applications/${ma.id}/withdraw`, { token: a.token, body: {} })).status, 409);
  const listed = (await h.call('GET', '/jobs', { token: a.token })).body.find((x) => x.id === j.id);
  assert.equal(listed.canApply, true, 'the apply button comes back after a self-withdrawal');
  // re-applying before the deadline revives the same application
  assert.equal((await apply(j, a)).status, 201);
  const back = await mineOf(a);
  assert.equal(back.id, ma.id);
  assert.equal(back.status, 'active');
  assert.equal(back.withdrawComment, null);
  assert.equal(back.canWithdraw, true);
  assert.equal((await h.call('POST', `/applications/${ma.id}/withdraw`, { token: a.token, body: {} })).status, 200);
  // deadline passes: the student is refused, the admin still can
  await h.db.run('UPDATE jobs SET apply_deadline = ? WHERE id = ?', ['2000-01-01 00:00:00', j.id]);
  const mb = await mineOf(b);
  assert.equal(mb.canWithdraw, false);
  assert.equal((await apply(j, a)).status, 422, 'no re-applying after the deadline');
  const late = await h.call('POST', `/applications/${mb.id}/withdraw`, { token: b.token, body: {} });
  assert.equal(late.status, 409);
  assert.match(late.body.error, /deadline/);
  assert.equal((await h.call('POST', `/applications/${mb.id}/withdraw`, { token: admin, body: {} })).status, 400, 'admin needs a reason');
  const mc = await mineOf(c);
  assert.equal((await h.call('POST', `/applications/${mc.id}/withdraw`, { token: admin, body: { comment: 'Student request by email' } })).status, 200);
  const rows = (await h.call('GET', `/jobs/${j.id}/applications`, { token: admin })).body;
  assert.equal(rows.find((x) => x.student.rollNo === 'W3').withdrawComment, 'Student request by email');
  // admin-withdrawn applications can't be reopened by the student
  await h.db.run('UPDATE jobs SET apply_deadline = ? WHERE id = ?', [future.replace('T', ' ') + ':00', j.id]);
  const again = await apply(j, c);
  assert.equal(again.status, 409);
  assert.match(again.body.error, /placement cell/);
  await h.stop();
});

test('absence at the first step: pending case, admin confirms, strikes escalate, next N A+ companies are blocked', async () => {
  const { h, admin, job, open, apply, mark, closeAtt, round1 } = await setup();
  const x = await h.addStudent({ roll: 'X1', name: 'Xavier' });
  const y = await h.addStudent({ roll: 'Y1', name: 'Yara' });
  const J1 = await job('First', {}, [{ name: 'PPT' }]);
  await open(J1);
  await apply(J1, x); await apply(J1, y);
  await mark(J1, x, 'absent'); await mark(J1, y, 'absent');
  assert.equal((await h.call('GET', '/penalties?status=pending', { token: admin })).body.length, 0, 'nothing is proposed until attendance is closed');
  assert.equal((await closeAtt(J1)).status, 200);
  let pending = (await h.call('GET', '/penalties?status=pending', { token: admin })).body;
  assert.equal(pending.length, 2);
  // corrected attendance withdraws the proposal
  const r1 = await round1(J1);
  assert.equal((await mark(J1, y, 'present')).status, 403, 'a closed round is locked for the coordinator');
  assert.equal((await h.call('POST', `/rounds/${r1}/attendance`, { token: admin, body: { studentId: y.id, attendance: 'present', note: 'was there' } })).status, 200);
  pending = (await h.call('GET', '/penalties?status=pending', { token: admin })).body;
  assert.equal(pending.length, 1);
  assert.equal((await h.call('GET', '/penalties?status=dismissed', { token: admin })).body.length, 1);

  assert.equal((await h.call('POST', `/penalties/${pending[0].id}/confirm`, { token: x.token })).status, 403);
  assert.equal((await h.call('POST', `/penalties/${pending[0].id}/confirm`, { token: admin, body: {} })).status, 200);
  const mine = (await h.call('GET', '/penalties/mine', { token: x.token })).body;
  assert.equal(mine[0].ruleCode, 'A1');
  assert.equal(mine[0].debarTotal, 5);
  assert.match(mine[0].consequence, /next 5 A\+ companies/);

  // an A category job does not count; the next five A+ jobs do; the sixth is open again
  const Acat = await job('Cat A', { category: 'A' }, [{ name: 'T' }]); await open(Acat);
  assert.equal((await apply(Acat, x)).status, 201);
  const ks = [];
  for (let i = 1; i <= 6; i++) { const k = await job(`K${i}`, {}, [{ name: 'T' }]); await open(k); ks.push(k); }
  for (const k of ks.slice(0, 5)) {
    const r = await apply(k, x);
    assert.equal(r.status, 422);
    assert.match(r.body.error, /penalty A1/i);
  }
  const listing = (await h.call('GET', '/jobs', { token: x.token })).body.find((j) => j.id === ks[0].id);
  assert.equal(listing.canApply, false);
  assert.equal((await apply(ks[5], x)).status, 201);
  assert.equal((await h.call('GET', '/penalties/mine', { token: x.token })).body[0].status, 'completed');
  assert.equal((await apply(ks[0], y)).status, 201, 'others are unaffected');

  // second absence is sorted into A2 (next 10)
  await mark(ks[5], x, 'absent'); await closeAtt(ks[5]);
  const p2 = (await h.call('GET', '/penalties?status=pending', { token: admin })).body[0];
  await h.call('POST', `/penalties/${p2.id}/confirm`, { token: admin, body: {} });
  const second = (await h.call('GET', `/penalties/${p2.id}`, { token: admin })).body;
  assert.equal(second.ruleCode, 'A2');
  assert.equal(second.debarTotal, 10);
  assert.ok(second.events.length >= 2);
  await h.stop();
});

test('internship absence is sorted by year; manual cases, deregistration, lifting and appeals', async () => {
  const { h, admin, job, open, apply, mark, closeAtt } = await setup();
  await h.addAuthUser('boss@iiitd.test', 'super_admin');
  const fin = await h.addStudent({ roll: 'F1', name: 'Final', batch: 2027 });
  const pre = await h.addStudent({ roll: 'P1', name: 'Pre', batch: 2028 });
  const I = await job('Intern', { jobType: 'internship', category: undefined }, [{ name: 'T' }]);
  await open(I);
  await apply(I, fin); await apply(I, pre);
  await mark(I, fin, 'absent'); await mark(I, pre, 'absent'); await closeAtt(I);
  for (const p of (await h.call('GET', '/penalties?status=pending', { token: admin })).body) await h.call('POST', `/penalties/${p.id}/confirm`, { token: admin, body: {} });
  const all = (await h.call('GET', '/penalties?status=active', { token: admin })).body;
  assert.equal(all.find((p) => p.student.rollNo === 'F1').ruleCode, 'B1');
  assert.equal(all.find((p) => p.student.rollNo === 'P1').ruleCode, 'B2');
  // B1 stops internships only, so a full-time job is still open to the final-year student
  const FT = await job('Fulltime', {}, [{ name: 'T' }]); await open(FT);
  assert.equal((await apply(FT, fin)).status, 201);
  const I2 = await job('Intern 2', { jobType: 'internship' }, [{ name: 'T' }]); await open(I2);
  assert.equal((await apply(I2, fin)).status, 422);

  const z = await h.addStudent({ roll: 'Z1', name: 'Zed' });
  const J = await job('Open', {}, [{ name: 'T' }]); await open(J);
  assert.equal((await h.call('POST', '/penalties', { token: z.token, body: { rollNumber: 'Z1', ruleCode: 'D1', reason: 'x' } })).status, 403);
  assert.equal((await h.call('POST', '/penalties', { token: admin, body: { rollNumber: 'Z1', ruleCode: 'NOPE', reason: 'x' } })).status, 400);
  const made = await h.call('POST', '/penalties', { token: admin, body: { rollNumber: 'Z1', ruleCode: 'D1', reason: 'Proxy in the online test', jobId: J.id } });
  assert.equal(made.status, 201);
  const blocked = await apply(J, z);
  assert.equal(blocked.status, 422);
  assert.match(blocked.body.error, /deregistered/);

  // appeal and escalation
  const id = made.body.id;
  assert.equal((await h.call('POST', `/penalties/${id}/appeal`, { token: z.token, body: { text: 'short' } })).status, 400);
  assert.equal((await h.call('POST', `/penalties/${id}/appeal`, { token: fin.token, body: { text: 'not my case at all' } })).status, 404);
  assert.equal((await h.call('POST', `/penalties/${id}/appeal`, { token: z.token, body: { text: 'I was not the person in that test.' } })).status, 200);
  await new Promise((r) => setTimeout(r, 50));
  const opened = h.sent.filter((m) => /^Job opened:/.test(m.subject));
  assert.ok(opened.length >= 1, 'admins are emailed when a job opens');
  assert.deepEqual(opened[0].to, ['admin@iiitd.test']);
  assert.equal(opened[0].attachments[0].contentType, 'application/pdf');
  assert.equal(opened[0].attachments[0].content.subarray(0, 5).toString(), '%PDF-', 'the job report is attached');
  const appeals = h.sent.filter((m) => /^Penalty appeal:/.test(m.subject));
  assert.equal(appeals.length, 1, 'admins are emailed about the appeal');
  assert.deepEqual(appeals[0].to, ['admin@iiitd.test']);
  assert.match(appeals[0].subject, /Penalty appeal: Zed/);
  assert.match(appeals[0].text, /not the person in that test/);
  for (let i = 0; i < 3; i++) assert.equal((await h.call('POST', `/penalties/${id}/escalate`, { token: admin, body: { note: 'Reviewed' } })).status, 200);
  assert.equal((await h.call('POST', `/penalties/${id}/escalate`, { token: admin, body: { note: 'again' } })).status, 409);
  const d = (await h.call('GET', `/penalties/${id}`, { token: admin })).body;
  assert.equal(d.escalationLabel, 'Director');
  assert.equal((await h.call('GET', '/penalties?appealed=1', { token: admin })).body.length, 1);

  // lifting needs a note, and restores access
  assert.equal((await h.call('POST', `/penalties/${id}/lift`, { token: admin, body: {} })).status, 400);
  assert.equal((await h.call('POST', `/penalties/${id}/lift`, { token: admin, body: { note: 'Identity verified' } })).status, 200);
  assert.equal((await apply(J, z)).status, 201);
  assert.equal((await h.call('POST', `/penalties/${id}/lift`, { token: admin, body: { note: 'again' } })).status, 409);

  // flag-only rule: recorded but does not block
  const f = await h.call('POST', '/penalties', { token: admin, body: { rollNumber: 'Z1', ruleCode: 'C6', reason: 'Offer letter missing' } });
  const mine = (await h.call('GET', '/penalties/mine', { token: z.token })).body.find((p) => p.id === f.body.id);
  assert.match(mine.consequence, /No-Dues/);
  const J3 = await job('Another', {}, [{ name: 'T' }]); await open(J3);
  assert.equal((await apply(J3, z)).status, 201);
  assert.ok((await h.call('GET', '/penalties/rules', { token: admin })).body.rules.length > 20);
  await h.stop();
});

test('close attendance: pending become absent, only an admin reopens, and a reopened round never penalises', async () => {
  const { h, admin, scp, job, open, apply, round1, closeAtt } = await setup();
  const p = await h.addStudent({ roll: 'C1', name: 'Present' });
  const q = await h.addStudent({ roll: 'C2', name: 'Quiet' });
  const J = await job('Closer', {}, [{ name: 'T' }]); await open(J);
  await apply(J, p); await apply(J, q);
  const rid = await round1(J);
  await h.call('POST', `/rounds/${rid}/attendance`, { token: scp.token, body: { studentId: p.id, attendance: 'present', note: 'seen' } });
  assert.equal((await closeAtt(J)).status, 200);
  assert.equal((await closeAtt(J)).status, 409, 'already closed');
  const detail = (await h.call('GET', `/rounds/${rid}`, { token: admin })).body;
  assert.ok(detail.attendanceClosedAt);
  assert.equal(detail.participants.find((x) => x.rollNo === 'C2').attendance, 'absent');
  assert.equal((await h.call('GET', '/penalties?status=pending', { token: admin })).body.length, 1);
  // locked for staff, no new session, only an admin reopens
  assert.equal((await h.call('POST', `/rounds/${rid}/sessions`, { token: scp.token })).status, 409);
  assert.equal((await h.call('POST', `/rounds/${rid}/attendance/reopen`, { token: scp.token })).status, 403);
  assert.equal((await h.call('POST', `/rounds/${rid}/attendance/reopen`, { token: admin })).status, 200);
  assert.equal((await h.call('POST', `/rounds/${rid}/sessions`, { token: scp.token })).status, 201);
  // marking after a reopen: the earlier proposal is dismissed on the next close, and nothing new is proposed
  await h.call('POST', `/rounds/${rid}/attendance`, { token: scp.token, body: { studentId: q.id, attendance: 'present', note: 'late but here' } });
  await h.call('POST', `/rounds/${rid}/attendance`, { token: scp.token, body: { studentId: p.id, attendance: 'absent', note: 'left' } });
  assert.equal((await h.call('GET', '/penalties?status=pending', { token: admin })).body.length, 1, 'no new penalty while reopened');
  assert.equal((await closeAtt(J)).status, 200);
  const pend = (await h.call('GET', '/penalties?status=pending', { token: admin })).body;
  assert.equal(pend.length, 0, 'q was corrected, and p is not penalised after a reopen');
  await h.stop();
});

test('scheduled close happens on its own and can be cleared', async () => {
  const { h, admin, scp, job, open, apply, round1 } = await setup();
  const s1 = await h.addStudent({ roll: 'D1', name: 'D' });
  const J = await job('Timed', {}, [{ name: 'T' }]); await open(J);
  await apply(J, s1);
  const rid = await round1(J);
  const soon = new Date(Date.now() + 3600_000).toISOString();
  assert.equal((await h.call('POST', `/rounds/${rid}/attendance/schedule-close`, { token: scp.token, body: { at: '2001-01-01T00:00:00Z' } })).status, 400, 'past time refused');
  assert.equal((await h.call('POST', `/rounds/${rid}/attendance/schedule-close`, { token: scp.token, body: { at: soon } })).status, 200);
  assert.ok((await h.call('GET', `/rounds/${rid}`, { token: admin })).body.attendanceCloseAt);
  assert.equal((await h.call('POST', `/rounds/${rid}/attendance/schedule-close`, { token: scp.token, body: { at: null } })).status, 200);
  assert.equal((await h.call('GET', `/rounds/${rid}`, { token: admin })).body.attendanceCloseAt, null);
  await h.call('POST', `/rounds/${rid}/attendance/schedule-close`, { token: scp.token, body: { at: soon } });
  await h.db.run('UPDATE job_rounds SET attendance_close_at = ? WHERE id = ?', ['2001-01-01 00:00:00', rid]);
  const after = (await h.call('GET', `/rounds/${rid}`, { token: admin })).body;
  assert.ok(after.attendanceClosedAt, 'closed by the timer');
  assert.equal(after.participants[0].attendance, 'absent');
  assert.equal((await h.call('GET', '/penalties?status=pending', { token: admin })).body.length, 1);
  await h.stop();
});

test('no selection closes the whole process', async () => {
  const { h, admin, job, open, apply, round1 } = await setup();
  const s1 = await h.addStudent({ roll: 'N1', name: 'N' });
  const J = await job('Nobody', {}, [{ name: 'T' }, { name: 'Interview', kind: 'interview' }]); await open(J);
  await apply(J, s1);
  const rid = await round1(J);
  assert.equal((await h.call('POST', `/rounds/${rid}/shortlist/confirm`, { token: admin, body: { studentIds: [] } })).status, 400);
  const res = await h.call('POST', `/rounds/${rid}/shortlist/confirm`, { token: admin, body: { noSelection: true } });
  assert.equal(res.status, 200);
  assert.equal(res.body.rejected, 1);
  assert.equal(res.body.processClosed, true);
  const job2 = (await h.call('GET', `/jobs/${J.id}`, { token: admin })).body;
  assert.equal(job2.status, 'closed');
  assert.ok(job2.rounds.every((r) => r.status === 'done'));
  assert.equal((await h.call('GET', '/applications/mine', { token: s1.token })).body[0].status, 'rejected');
  await h.stop();
});

test('6-month internship + FT type and the PPT round kind', async () => {
  const { h, admin, job } = await setup();
  const j = await job('Combo', { jobType: 'intern_6m_ft', ctcMin: 12, stipendMin: 50000 }, [{ name: 'Deck', kind: 'ppt' }]);
  const full = (await h.call('GET', `/jobs/${j.id}`, { token: admin })).body;
  assert.equal(full.jobType, 'intern_6m_ft');
  assert.equal(full.intern6m, true);
  assert.match(full.ctcText, /Stipend.*CTC/);
  assert.equal(full.rounds[0].kind, 'ppt');
  const gd = await h.call('POST', '/jobs', { token: admin, body: { companyName: 'X', title: 'Y', category: 'A', rounds: [{ name: 'R', kind: 'gd' }] } });
  assert.equal(gd.status, 400);
  await h.stop();
});

test('a penalty never pulls a student out of processes they are already in; it only blocks new applications', async () => {
  const { h, admin, scp, job, open, apply, round1 } = await setup();
  const s = await h.addStudent({ roll: 'K1', name: 'Kay' });
  const live = await job('Live', {}, [{ name: 'T' }, { name: 'Interview', kind: 'interview' }]); await open(live);
  assert.equal((await apply(live, s)).status, 201);
  const made = await h.call('POST', '/penalties', { token: admin, body: { rollNumber: 'K1', ruleCode: 'D1', reason: 'Proxy' } });
  assert.equal(made.status, 201);
  const mine = (await h.call('GET', '/applications/mine', { token: s.token })).body[0];
  assert.equal(mine.status, 'active', 'still in the process');
  const rid = await round1(live);
  assert.equal((await h.call('POST', `/rounds/${rid}/attendance`, { token: scp.token, body: { studentId: s.id, attendance: 'present', note: 'here' } })).status, 200);
  assert.equal((await h.call('POST', `/rounds/${rid}/shortlist/confirm`, { token: admin, body: { studentIds: [s.id] } })).status, 200);
  assert.equal((await h.call('GET', '/applications/mine', { token: s.token })).body[0].currentRoundSeq ?? 2, 2);
  const next = await job('Next', {}, [{ name: 'T' }]); await open(next);
  assert.equal((await apply(next, s)).status, 422, 'new applications are blocked');
  await h.stop();
});

test('additional questions: admin defines them, students answer when applying, admin sees the answers', async () => {
  const { h, admin, job, open, apply } = await setup();
  const s = await h.addStudent({ roll: 'Q1', name: 'Quinn' });
  const j = await job('Asks', { questions: [
    { label: 'Aadhaar number', kind: 'text' },
    { label: 'Preferred role', kind: 'choice', options: ['Backend', 'Frontend', 'Data'] },
    { label: 'Skills', kind: 'multi', options: ['Go', 'Java'], required: false },
  ] }, [{ name: 'T' }]);
  const detail = (await h.call('GET', `/jobs/${j.id}`, { token: admin })).body;
  assert.equal(detail.questions.length, 3);
  assert.deepEqual(detail.questions[1].options, ['Backend', 'Frontend', 'Data']);
  assert.equal((await h.call('POST', '/jobs', { token: admin, body: { companyName: 'Z', title: 'Z', category: 'A', rounds: [{ name: 'R' }], questions: [{ label: 'Pick', kind: 'choice', options: ['only one'] }] } })).status, 400);
  await open(j);
  const listed = (await h.call('GET', '/jobs', { token: s.token })).body.find((x) => x.id === j.id);
  assert.equal(listed.questions.length, 3, 'students get the questions with the job');
  const [qa, qb, qc] = listed.questions;
  const rid = (await h.call('POST', '/resumes', { token: s.token, form: PDF() })).body.id;
  const go = (answers) => h.call('POST', `/jobs/${j.id}/apply`, { token: s.token, body: { resumeId: rid, answers } });
  assert.equal((await go({})).status, 400, 'required questions must be answered');
  assert.equal((await go({ [qa.id]: '1234 5678 9012', [qb.id]: 'Mobile' })).status, 400, 'choice must be listed');
  assert.equal((await go({ [qa.id]: '1234 5678 9012', [qb.id]: 'Data', [qc.id]: ['Go', 'Java'] })).status, 201);
  const rows = (await h.call('GET', `/jobs/${j.id}/applications`, { token: admin })).body;
  assert.deepEqual(rows[0].answers.map((a) => [a.question, a.answer]), [['Aadhaar number', '1234 5678 9012'], ['Preferred role', 'Data'], ['Skills', 'Go, Java']]);
  // editing: keep one question, drop the rest, add a new one
  const upd = await h.call('PATCH', `/jobs/${j.id}`, { token: admin, body: { questions: [{ id: qb.id, label: 'Preferred role?', kind: 'choice', options: ['Backend', 'Data'] }, { label: 'Notice', kind: 'text', required: false }] } });
  assert.equal(upd.status, 200);
  const after = (await h.call('GET', `/jobs/${j.id}`, { token: admin })).body.questions;
  assert.deepEqual(after.map((x) => x.label), ['Preferred role?', 'Notice']);
  assert.equal(after[0].id, qb.id);
  await h.stop();
});

test('eligible students list for a job', async () => {
  const { h, admin, job, open, apply } = await setup();
  const a = await h.addStudent({ roll: 'E1', name: 'Eli' });
  const b = await h.addStudent({ roll: 'E2', name: 'Eve' });
  const c = await h.addStudent({ roll: 'E3', name: 'Low', cgpa: 5 });
  const j = await job('Picky', { minCgpaBtech: 7 }, [{ name: 'T' }]);
  await open(j);
  await apply(j, a);
  const list = (await h.call('GET', `/jobs/${j.id}/eligible`, { token: admin })).body;
  const byRoll = Object.fromEntries(list.map((x) => [x.rollNo, x.applicationStatus]));
  assert.equal(byRoll.E1, 'active');
  assert.equal(byRoll.E2, null);
  assert.equal('E3' in byRoll, false, 'below the CGPA bar');
  assert.equal((await h.call('GET', `/jobs/${j.id}/eligible`, { token: a.token })).status, 403);
  await h.stop();
});
