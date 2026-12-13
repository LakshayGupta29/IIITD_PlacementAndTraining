process.env.PLACEMENT_FINAL_YEAR = '2027';
import test from 'node:test';
import assert from 'node:assert/strict';
import { startApp, PDF, csv } from './helpers.js';

test('students only see jobs for their own group; admins can edit pay, deadline and round dates', async () => {
  const h = await startApp();
  const admin = await h.addAuthUser('admin@iiitd.test', 'admin');
  const fin = await h.addStudent({ roll: 'F1', name: 'Fin', batch: 2027 });
  const pre = await h.addStudent({ roll: 'P1', name: 'Pre', batch: 2028 });
  const mt = await h.addStudent({ roll: 'M1', name: 'Mt', batch: 2027, program: 'MTech' });
  const mk = async (title, targetGroups) => {
    const j = (await h.call('POST', '/jobs', { token: admin, body: { companyName: 'Co', title, targetGroups, ctcText: '10 LPA', rounds: [{ name: 'PPT', scheduledAt: '2026-11-10T10:00:00Z', venue: 'Hall A' }] } })).body;
    await h.call('PATCH', `/jobs/${j.id}`, { token: admin, body: { status: 'open' } });
    return j;
  };
  const jFinal = await mk('Final only', ['final_btech']);
  await mk('Pre only', ['prefinal_btech']);
  await mk('MTech only', ['final_mtech']);
  await mk('Everyone', []);
  const titles = async (s) => (await h.call('GET', '/jobs', { token: s.token })).body.map((j) => j.title).sort();
  assert.deepEqual(await titles(fin), ['Everyone', 'Final only']);
  assert.deepEqual(await titles(pre), ['Everyone', 'Pre only']);
  assert.deepEqual(await titles(mt), ['Everyone', 'MTech only']);

  // a student who applied keeps seeing the job even after the groups change
  const up = (await h.call('POST', '/resumes', { token: fin.token, form: PDF() })).body;
  assert.equal((await h.call('POST', `/jobs/${jFinal.id}/apply`, { token: fin.token, body: { resumeId: up.id } })).status, 201);
  await h.call('PATCH', `/jobs/${jFinal.id}`, { token: admin, body: { targetGroups: ['prefinal_btech'] } });
  assert.ok((await titles(fin)).includes('Final only'));

  // edit compensation and deadline
  const edited = await h.call('PATCH', `/jobs/${jFinal.id}`, { token: admin, body: { ctcText: '14 LPA', applyDeadline: '2026-12-01T12:00:00Z' } });
  assert.equal(edited.status, 200, edited.text);
  assert.equal(edited.body.ctcText, '14 LPA');
  assert.match(edited.body.applyDeadline, /2026-12-01/);

  // delay a round: the date moves and the applicant is queued a notification
  const rid = (await h.call('GET', `/jobs/${jFinal.id}`, { token: admin })).body.rounds[0].id;
  const before = (await h.db.all("SELECT * FROM placement_notifications")).length;
  const moved = await h.call('PATCH', `/jobs/rounds/${rid}`, { token: admin, body: { scheduledAt: '2026-11-15T10:00:00Z', venue: 'Hall B' } });
  assert.equal(moved.status, 200, moved.text);
  assert.match(moved.body.scheduledAt, /2026-11-15/);
  assert.equal(moved.body.venue, 'Hall B');
  const after = await h.db.all("SELECT subject, body FROM placement_notifications");
  assert.equal(after.length, before + 1);
  assert.match(after[after.length - 1].body, /15\/11\/2026/);
  // students cannot edit
  assert.equal((await h.call('PATCH', `/jobs/${jFinal.id}`, { token: fin.token, body: { ctcText: '99' } })).status, 403);
  await h.stop();
});

test('in-app bell: notifications are listed per student, can be read, and are private', async () => {
  const h = await startApp();
  const admin = await h.addAuthUser('admin@iiitd.test', 'admin');
  const a = await h.addStudent({ roll: 'A1', name: 'Asha', batch: 2027 });
  const b = await h.addStudent({ roll: 'B1', name: 'Ben', batch: 2027 });
  const j = (await h.call('POST', '/jobs', { token: admin, body: { companyName: 'Co', title: 'T', rounds: [{ name: 'PPT' }] } })).body;
  await h.call('PATCH', `/jobs/${j.id}`, { token: admin, body: { status: 'open' } }); // everyone eligible is told
  const mine = (await h.call('GET', '/notifications', { token: a.token })).body;
  assert.equal(mine.unread, 1);
  assert.match(mine.items[0].subject, /New opening/);
  assert.equal((await h.call('POST', `/notifications/${mine.items[0].id}/read`, { token: b.token })).status, 404, 'not someone else\'s');
  assert.equal((await h.call('POST', `/notifications/${mine.items[0].id}/read`, { token: a.token })).status, 200);
  assert.equal((await h.call('GET', '/notifications', { token: a.token })).body.unread, 0);
  assert.equal((await h.call('GET', '/notifications', { token: b.token })).body.unread, 1);
  await h.call('POST', '/notifications/read-all', { token: b.token });
  assert.equal((await h.call('GET', '/notifications', { token: b.token })).body.unread, 0);
  assert.equal((await h.call('GET', '/notifications', { token: admin })).status, 403);
  await h.stop();
});

test('rounds: live and past views, move to past and back, past rounds cannot start attendance', async () => {
  const h = await startApp();
  const admin = await h.addAuthUser('admin@iiitd.test', 'admin');
  const scp = await h.addStudent({ roll: 'S1', name: 'Sam', role: 'scp', batch: 2027 });
  const a = await h.addStudent({ roll: 'A1', name: 'Asha', batch: 2027 });
  const j = (await h.call('POST', '/jobs', { token: admin, body: { companyName: 'Co', title: 'T', rounds: [{ name: 'PPT' }, { name: 'Interview', kind: 'interview' }] } })).body;
  await h.call('PATCH', `/jobs/${j.id}`, { token: admin, body: { status: 'open' } });
  const up = (await h.call('POST', '/resumes', { token: a.token, form: PDF() })).body;
  await h.call('POST', `/jobs/${j.id}/apply`, { token: a.token, body: { resumeId: up.id } });
  const rid = (await h.call('GET', `/jobs/${j.id}`, { token: admin })).body.rounds[0].id;

  const names = async (view) => (await h.call('GET', `/rounds?view=${view}`, { token: admin })).body.map((r) => r.name);
  assert.deepEqual(await names('live'), ['PPT', 'Interview']); // running plus upcoming
  assert.deepEqual(await names('past'), []);
  // a code is running, then the round is moved to past: sessions end, the round leaves the live tab
  assert.equal((await h.call('POST', `/rounds/${rid}/static-code`, { token: admin, body: {} })).status, 201);
  assert.equal((await h.call('POST', `/rounds/${rid}/archive`, { token: scp.token })).status, 403, 'scp cannot end an admin static code');
  assert.equal((await h.call('POST', `/rounds/${rid}/archive`, { token: admin })).status, 200);
  assert.deepEqual(await names('live'), ['Interview']);
  const past = (await h.call('GET', '/rounds?view=past', { token: admin })).body;
  assert.deepEqual(past.map((r) => r.name), ['PPT']);
  assert.equal(past[0].archived, true);
  assert.equal((await h.call('POST', `/rounds/${rid}/sessions`, { token: scp.token })).status, 409);
  assert.equal((await h.call('POST', '/attendance/code', { token: a.token, body: { code: 'AAAAAAAA' } })).status, 400);
  // and back
  assert.equal((await h.call('POST', `/rounds/${rid}/unarchive`, { token: admin })).status, 200);
  assert.deepEqual(await names('live'), ['PPT', 'Interview']);
  assert.equal((await h.call('POST', `/rounds/${rid}/archive`, { token: a.token })).status, 403, 'students cannot');
  await h.stop();
});

test('shortlisting still works for a round that was moved to past', async () => {
  const h = await startApp();
  const admin = await h.addAuthUser('admin@iiitd.test', 'admin');
  const a = await h.addStudent({ roll: 'A1', name: 'Asha', batch: 2027 });
  const j = (await h.call('POST', '/jobs', { token: admin, body: { companyName: 'Co', title: 'T', rounds: [{ name: 'PPT' }] } })).body;
  await h.call('PATCH', `/jobs/${j.id}`, { token: admin, body: { status: 'open' } });
  const up = (await h.call('POST', '/resumes', { token: a.token, form: PDF() })).body;
  await h.call('POST', `/jobs/${j.id}/apply`, { token: a.token, body: { resumeId: up.id } });
  const rid = (await h.call('GET', `/jobs/${j.id}`, { token: admin })).body.rounds[0].id;
  assert.equal((await h.call('POST', `/rounds/${rid}/archive`, { token: admin })).status, 200);
  const pv = await h.call('POST', `/rounds/${rid}/shortlist/preview`, { token: admin, form: csv('roll\nA1\n') });
  assert.equal(pv.status, 200, pv.text);
  const conf = await h.call('POST', `/rounds/${rid}/shortlist/confirm`, { token: admin, body: { studentIds: [a.id] } });
  assert.equal(conf.status, 200, conf.text);
  assert.equal(conf.body.shortlisted, 1);
  const past = (await h.call('GET', '/rounds?view=past', { token: admin })).body;
  assert.equal(past.length, 1, 'a finalised round stays in the past list');
  await h.stop();
});

test('updating the shortlist of a finalised round: add, remove, and the safety checks', async () => {
  const h = await startApp();
  const admin = await h.addAuthUser('admin@iiitd.test', 'admin');
  const st = {};
  for (const n of ['A', 'B', 'C']) st[n] = await h.addStudent({ roll: `${n}1`, name: n, batch: 2027 });
  const j = (await h.call('POST', '/jobs', { token: admin, body: { companyName: 'Co', title: 'T', rounds: [{ name: 'PPT' }, { name: 'Interview', kind: 'interview' }] } })).body;
  await h.call('PATCH', `/jobs/${j.id}`, { token: admin, body: { status: 'open' } });
  for (const s of Object.values(st)) {
    const up = (await h.call('POST', '/resumes', { token: s.token, form: PDF() })).body;
    await h.call('POST', `/jobs/${j.id}/apply`, { token: s.token, body: { resumeId: up.id } });
  }
  const rounds = (await h.call('GET', `/jobs/${j.id}`, { token: admin })).body.rounds;
  const [r1, r2] = rounds.map((r) => r.id);
  const upd = (rid, ids) => h.call('POST', `/rounds/${rid}/shortlist/update`, { token: admin, body: { studentIds: ids } });
  assert.equal((await upd(r1, [st.A.id])).status, 409, 'not finalised yet');
  // finalise by hand: A and B go through, C is out
  assert.equal((await h.call('POST', `/rounds/${r1}/shortlist/confirm`, { token: admin, body: { studentIds: [st.A.id, st.B.id] } })).status, 200);
  const inR2 = async () => (await h.call('GET', `/rounds/${r2}`, { token: admin })).body.participants.map((p) => p.name).sort();
  assert.deepEqual(await inR2(), ['A', 'B']);
  // add C, remove B
  const res = await upd(r1, [st.A.id, st.C.id]);
  assert.equal(res.status, 200, res.text);
  assert.deepEqual([res.body.added, res.body.removed], [1, 1]);
  assert.deepEqual(await inR2(), ['A', 'C']);
  const apps = (await h.call('GET', `/jobs/${j.id}/applications`, { token: admin })).body;
  assert.deepEqual(apps.map((a) => [a.student.rollNo, a.status]).sort(), [['A1', 'active'], ['B1', 'rejected'], ['C1', 'active']]);
  // C's notification
  assert.ok((await h.call('GET', '/notifications', { token: st.C.token })).body.items.some((n) => /corrected/.test(n.body)));
  // A is marked in round 2, so A cannot be removed; nothing changes
  await h.db.run("UPDATE application_rounds SET attendance = 'present' WHERE round_id = ? AND application_id IN (SELECT id FROM applications WHERE student_id = ?)", [r2, st.A.id]);
  const blocked = await upd(r1, [st.C.id]);
  assert.equal(blocked.status, 409);
  assert.match(blocked.body.error, /already marked/);
  assert.deepEqual(await inR2(), ['A', 'C']);
  // outsiders are refused
  const o = await h.addStudent({ roll: 'O1', name: 'Out', batch: 2027 });
  assert.equal((await upd(r1, [st.A.id, o.id])).status, 400);
  // students cannot
  assert.equal((await h.call('POST', `/rounds/${r1}/shortlist/update`, { token: st.A.token, body: { studentIds: [] } })).status, 403);
  // once the next round is finalised, round 1's shortlist is locked
  assert.equal((await h.call('POST', `/rounds/${r2}/shortlist/confirm`, { token: admin, body: { studentIds: [st.A.id] } })).status, 200);
  assert.equal((await upd(r1, [st.A.id, st.C.id])).status, 409);
  await h.stop();
});
