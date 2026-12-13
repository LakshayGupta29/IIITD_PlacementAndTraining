process.env.PLACEMENT_FINAL_YEAR = '2027';
import test from 'node:test';
import assert from 'node:assert/strict';
import { startApp, PDF } from './helpers.js';
import { studentGroup, parseGroups } from '../../rules/placement/services/groups.js';
import { fmtIst } from '../../rules/placement/util.js';

test('student groups partition by program and batch', () => {
  assert.equal(studentGroup({ program: 'BTech', batch: 2027 }, 2027), 'final_btech');
  assert.equal(studentGroup({ program: 'BTech', batch: 2028 }, 2027), 'prefinal_btech');
  assert.equal(studentGroup({ program: 'MTech', batch: 2027 }, 2027), 'final_mtech');
  assert.equal(studentGroup({ program: 'MTech', batch: 2028 }, 2027), 'other');
  assert.equal(studentGroup({ program: 'PhD', batch: 2027 }, 2027), 'other');
  assert.deepEqual(parseGroups('final_btech,other'), ['final_btech', 'other']);
});

test('fmtIst converts UTC to dd/mm/yyyy hh:mm IST', () => {
  assert.equal(fmtIst('2026-10-05 14:30:00'), '05/10/2026 20:00 IST');
  assert.equal(fmtIst('2026-12-31 20:00:00'), '01/01/2027 01:30 IST');
});

test('target groups gate applying; job delete rules', async () => {
  const h = await startApp();
  const admin = await h.addAuthUser('admin@iiitd.test', 'admin');
  const fin = await h.addStudent({ roll: 'F1', name: 'Fin', batch: 2027 });
  const pre = await h.addStudent({ roll: 'P1', name: 'Pre', batch: 2028 });
  const mt = await h.addStudent({ roll: 'M1', name: 'Mt', batch: 2027, program: 'MTech' });
  const res = {};
  for (const [k, s] of Object.entries({ fin, pre, mt })) {
    const r = await h.call('POST', '/resumes', { token: s.token, form: PDF() });
    res[k] = r.body.id;
  }
  const meta = await h.call('GET', '/jobs/meta', { token: admin });
  assert.equal(meta.body.finalYear, 2027);
  assert.equal(meta.body.groups.length, 4);

  const bad = await h.call('POST', '/jobs', { token: admin, body: { companyName: 'X', title: 'Bad', rounds: [{ name: 'T' }], targetGroups: ['nope'] } });
  assert.equal(bad.status, 400);

  const job = (await h.call('POST', '/jobs', { token: admin, body: { companyName: 'X', title: 'Fin only', rounds: [{ name: 'T' }], targetGroups: ['final_btech', 'final_mtech'] } })).body;
  assert.deepEqual(job.targetGroups, ['final_btech', 'final_mtech']);
  assert.equal((await h.call('PATCH', `/jobs/${job.id}`, { token: admin, body: { status: 'open' } })).status, 200);
  const ap = (u) => h.call('POST', `/jobs/${job.id}/apply`, { token: u.token, body: { resumeId: res[u === fin ? 'fin' : u === pre ? 'pre' : 'mt'] } });
  assert.equal((await ap(pre)).status, 422);
  assert.equal((await ap(fin)).status, 201);
  assert.equal((await ap(mt)).status, 201);

  // open to everyone when no group ticked
  const open = (await h.call('POST', '/jobs', { token: admin, body: { companyName: 'Y', title: 'Anyone', rounds: [{ name: 'T' }] } })).body;
  await h.call('PATCH', `/jobs/${open.id}`, { token: admin, body: { status: 'open' } });
  assert.equal((await h.call('POST', `/jobs/${open.id}/apply`, { token: pre.token, body: { resumeId: res.pre } })).status, 201);

  // delete: needs admin, applicants need force
  assert.equal((await h.call('DELETE', `/jobs/${job.id}`, { token: fin.token })).status, 403);
  assert.equal((await h.call('DELETE', `/jobs/${job.id}`, { token: admin })).status, 409);
  assert.equal((await h.call('DELETE', `/jobs/${job.id}?force=1`, { token: admin })).status, 200);
  assert.equal((await h.call('GET', `/jobs/${job.id}`, { token: admin })).status, 404);
  assert.equal((await h.db.one('SELECT COUNT(*) c FROM applications WHERE job_id = ?', [job.id])).c, 0);
  const empty = (await h.call('POST', '/jobs', { token: admin, body: { companyName: 'Z', title: 'Empty', rounds: [{ name: 'T' }] } })).body;
  assert.equal((await h.call('DELETE', `/jobs/${empty.id}`, { token: admin })).status, 200);
  await h.stop();
});
