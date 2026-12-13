import test from 'node:test';
import assert from 'node:assert/strict';
import { startApp, PDF } from './helpers.js';

test('static passcode: admin only, optional window, typed by students, revocable', async () => {
  const h = await startApp();
  const admin = await h.addAuthUser('admin@iiitd.test', 'admin');
  const scp = await h.addStudent({ roll: 'S1', name: 'Sam', role: 'scp' });
  const a = await h.addStudent({ roll: 'A1', name: 'Asha' });
  const b = await h.addStudent({ roll: 'B1', name: 'Ben' });
  const out = await h.addStudent({ roll: 'O1', name: 'Outsider' });
  const j = (await h.call('POST', '/jobs', { token: admin, body: { companyName: 'Co', title: 'T', rounds: [{ name: 'PPT' }] } })).body;
  await h.call('PATCH', `/jobs/${j.id}`, { token: admin, body: { status: 'open' } });
  for (const s of [a, b]) {
    const up = (await h.call('POST', '/resumes', { token: s.token, form: PDF() })).body;
    await h.call('POST', `/jobs/${j.id}/apply`, { token: s.token, body: { resumeId: up.id } });
  }
  const rid = (await h.call('GET', `/jobs/${j.id}`, { token: admin })).body.rounds[0].id;

  // only an admin can generate or read it
  assert.equal((await h.call('POST', `/rounds/${rid}/static-code`, { token: scp.token, body: {} })).status, 403);
  assert.equal((await h.call('GET', `/rounds/${rid}/static-code`, { token: scp.token })).status, 403);
  assert.equal((await h.call('GET', `/rounds/${rid}/static-code`, { token: admin })).body, null);
  assert.equal((await h.call('POST', `/rounds/${rid}/static-code`, { token: admin, body: { endsAt: '2020-01-01T00:00:00Z' } })).status, 400);

  const made = await h.call('POST', `/rounds/${rid}/static-code`, { token: admin, body: {} });
  assert.equal(made.status, 201, made.text);
  const code = made.body.passcode;
  assert.match(code, /^[A-HJKMNP-Z2-9]{8}$/);
  // the round detail that placecom/SCP can read never carries the passcode
  const detail = await h.call('GET', `/rounds/${rid}`, { token: scp.token });
  assert.ok(!JSON.stringify(detail.body).includes(code));

  // students type it (case and dashes do not matter); wrong codes never lock anyone out
  const typed = (s, c) => h.call('POST', '/attendance/code', { token: s.token, body: { code: c } });
  for (let i = 0; i < 8; i++) assert.equal((await typed(a, 'ZZZZ-ZZZZ')).status, 400);
  const pretty = `${code.slice(0, 4)}-${code.slice(4)}`.toLowerCase();
  assert.equal((await typed(a, pretty)).status, 200);
  assert.equal((await typed(a, code)).body.already, true);
  assert.equal((await typed(out, code)).status, 403, 'not on the list');
  const row = (await h.call('GET', `/rounds/${rid}`, { token: scp.token })).body.participants.find((p) => p.rollNo === 'A1');
  assert.equal(row.attendance, 'present');
  assert.equal(row.markedVia, 'code');
  assert.equal((await h.call('GET', `/rounds/${rid}/static-code`, { token: admin })).body.markedCount, 1);

  // an SCP cannot turn it off; an admin can, and then it stops working
  const id = made.body.id;
  assert.equal((await h.call('POST', `/sessions/${id}/close`, { token: scp.token })).status, 403);
  assert.equal((await h.call('POST', `/sessions/${id}/close`, { token: admin })).status, 200);
  assert.equal((await typed(b, code)).status, 409);

  // a new code replaces the old; a window that has not started, or has ended, is refused
  const future = await h.call('POST', `/rounds/${rid}/static-code`, { token: admin, body: { startsAt: new Date(Date.now() + 3600e3).toISOString() } });
  assert.equal((await typed(b, future.body.passcode)).status, 409);
  const live = await h.call('POST', `/rounds/${rid}/static-code`, { token: admin, body: { startsAt: new Date(Date.now() - 3600e3).toISOString(), endsAt: new Date(Date.now() + 3600e3).toISOString() } });
  assert.equal((await typed(b, future.body.passcode)).status, 409, 'replaced code is off');
  await h.db.run("UPDATE attendance_sessions SET ends_at = '2020-01-01 00:00:00' WHERE id = ?", [live.body.id]);
  const expired = await typed(b, live.body.passcode);
  assert.equal(expired.status, 409);
  assert.match(expired.body.error, /expired/);
  // the dynamic QR is unaffected by static codes
  assert.equal((await h.call('POST', `/rounds/${rid}/sessions`, { token: scp.token })).status, 201);
  await h.stop();
});

test('attendance options: student picks the process; wrong process and repeat marks are refused', async () => {
  const h = await startApp();
  const admin = await h.addAuthUser('admin@iiitd.test', 'admin');
  const a = await h.addStudent({ roll: 'A1', name: 'Asha' });
  const rounds = [];
  for (const co of ['One', 'Two']) {
    const j = (await h.call('POST', '/jobs', { token: admin, body: { companyName: co, title: 'T', rounds: [{ name: 'PPT' }] } })).body;
    await h.call('PATCH', `/jobs/${j.id}`, { token: admin, body: { status: 'open' } });
    const up = (await h.call('POST', '/resumes', { token: a.token, form: PDF() })).body;
    await h.call('POST', `/jobs/${j.id}/apply`, { token: a.token, body: { resumeId: up.id } });
    rounds.push((await h.call('GET', `/jobs/${j.id}`, { token: admin })).body.rounds[0].id);
  }
  const opts = async () => (await h.call('GET', '/attendance/options', { token: a.token })).body;
  assert.deepEqual(await opts(), [], 'nothing open yet');
  const c1 = (await h.call('POST', `/rounds/${rounds[0]}/static-code`, { token: admin, body: {} })).body.passcode;
  const c2 = (await h.call('POST', `/rounds/${rounds[1]}/static-code`, { token: admin, body: {} })).body.passcode;
  let o = await opts();
  assert.equal(o.length, 2);
  assert.ok(o.every((x) => x.present === false));
  // code of process 2 while process 1 is selected
  const wrong = await h.call('POST', '/attendance/code', { token: a.token, body: { code: c2, roundId: rounds[0] } });
  assert.equal(wrong.status, 409);
  assert.match(wrong.body.error || wrong.body.message || wrong.text, /not the process you selected/);
  const ok = await h.call('POST', '/attendance/code', { token: a.token, body: { code: c1, roundId: rounds[0] } });
  assert.equal(ok.status, 200);
  assert.ok(!ok.body.already);
  const again = await h.call('POST', '/attendance/code', { token: a.token, body: { code: c1, roundId: rounds[0] } });
  assert.equal(again.body.already, true);
  assert.match(again.body.round, /One/);
  o = await opts();
  assert.deepEqual(o.map((x) => x.present).sort(), [false, true]);
  h.stop();
});
