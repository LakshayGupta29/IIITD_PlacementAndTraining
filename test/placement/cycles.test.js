process.env.PLACEMENT_FINAL_YEAR = '2027';
import test from 'node:test';
import assert from 'node:assert/strict';
import { startApp, PDF } from './helpers.js';

test('cycles: separation of 2027 and 2028 batches, scoping, immutability', async () => {
  const h = await startApp();
  const admin = await h.addAuthUser('admin@iiitd.test', 'admin');
  const b27 = await h.addStudent({ roll: 'B27', name: 'Final BTech', batch: 2027, program: 'BTech' });
  const m27 = await h.addStudent({ roll: 'M27', name: 'Final MTech', batch: 2027, program: 'MTech' });
  const b28 = await h.addStudent({ roll: 'B28', name: 'Prefinal', batch: 2028, program: 'BTech' });
  for (const s of [b27, m27, b28]) s.resume = (await h.call('POST', '/resumes', { token: s.token, form: PDF() })).body.id;

  const mkJob = (body) => h.call('POST', '/jobs', { token: admin, body: { companyName: 'Acme', rounds: [{ name: 'T' }], ...body } });

  // Legacy path: no cycles exist yet, so a job can be created without one.
  const legacy = await mkJob({ title: 'Legacy' });
  assert.equal(legacy.status, 201);
  assert.equal(legacy.body.cycleId, null);

  // Creating cycles.
  const c27 = await h.call('POST', '/cycles', { token: admin, body: { name: '2027_Finalyear', batch: 2027, programs: ['BTech', 'MTech'] } });
  assert.equal(c27.status, 201);
  const c28 = await h.call('POST', '/cycles', { token: admin, body: { name: '2028_Prefinal year', batch: 2028, programs: ['BTech'] } });
  assert.equal(c28.status, 201);
  assert.equal((await h.call('POST', '/cycles', { token: admin, body: { name: '2027_Finalyear', batch: 2030, programs: ['BTech'] } })).status, 409);
  assert.equal((await h.call('POST', '/cycles', { token: admin, body: { name: 'Overlap', batch: 2027, programs: ['MTech'] } })).status, 409);
  assert.equal((await h.call('POST', '/cycles', { token: admin, body: { name: 'Bad', batch: 2029, programs: ['PhD'] } })).status, 400);
  assert.equal((await h.call('POST', '/cycles', { token: b27.token, body: { name: 'X', batch: 2031, programs: ['BTech'] } })).status, 403);

  const list = (await h.call('GET', '/cycles', { token: admin })).body;
  assert.equal(list.cycles.length, 2);
  assert.equal(list.unassignedJobs, 1);
  assert.equal(list.cycles.find((c) => c.id === c27.body.id).students, 2);

  // Once cycles exist, a cycle is required.
  assert.equal((await mkJob({ title: 'No cycle' })).status, 400);

  const j27 = (await mkJob({ title: 'Job27', cycleId: c27.body.id })).body;
  const j28 = (await mkJob({ title: 'Job28', cycleId: c28.body.id })).body;
  assert.equal(j27.cycleName, '2027_Finalyear');
  assert.equal(j27.cycleBatch, 2027);
  for (const j of [j27, j28]) await h.call('PATCH', `/jobs/${j.id}`, { token: admin, body: { status: 'open' } });

  // A 2028 cycle cannot take MTech programs.
  assert.equal((await mkJob({ title: 'Bad prog', cycleId: c28.body.id, targetPrograms: ['MTech'] })).status, 400);

  // Visibility: 2027 job never reaches the 2028 student and vice versa.
  const titles = async (s) => (await h.call('GET', '/jobs', { token: s.token })).body.map((j) => j.title).sort();
  assert.deepEqual(await titles(b27), ['Job27']);
  assert.deepEqual(await titles(m27), ['Job27']);
  assert.deepEqual(await titles(b28), ['Job28']);

  // Direct apply is also refused.
  const cross = await h.call('POST', `/jobs/${j27.id}/apply`, { token: b28.token, body: { resumeId: b28.resume } });
  assert.equal(cross.status, 422);
  assert.match(JSON.stringify(cross.body), /2027_Finalyear/);
  assert.equal((await h.call('POST', `/jobs/${j28.id}/apply`, { token: b27.token, body: { resumeId: b27.resume } })).status, 422);
  assert.equal((await h.call('POST', `/jobs/${j27.id}/apply`, { token: b27.token, body: { resumeId: b27.resume } })).status, 201);

  // targetPrograms narrows a cycle job.
  const bt = (await mkJob({ title: 'BTech only', cycleId: c27.body.id, targetPrograms: ['BTech'] })).body;
  await h.call('PATCH', `/jobs/${bt.id}`, { token: admin, body: { status: 'open' } });
  assert.deepEqual(await titles(m27), ['Job27']);
  assert.deepEqual(await titles(b27), ['BTech only', 'Job27']);

  // A job with applicants cannot change cycle; one without can't leave cycles.
  const move = await h.call('PATCH', `/jobs/${j27.id}`, { token: admin, body: { cycleId: c28.body.id } });
  assert.equal(move.status, 409);
  assert.equal((await h.call('PATCH', `/jobs/${bt.id}`, { token: admin, body: { cycleId: null } })).status, 400);

  // Scoped admin views.
  const manage = async (q) => (await h.call('GET', `/jobs/manage${q}`, { token: admin })).body.map((j) => j.title).sort();
  assert.deepEqual(await manage(`?cycle=${c28.body.id}`), ['Job28']);
  assert.deepEqual(await manage('?cycle=none'), ['Legacy']);
  assert.deepEqual(await manage(`?cycle=${c27.body.id}`), ['BTech only', 'Job27']);
  const st27 = (await h.call('GET', `/admin/stats?cycle=${c27.body.id}`, { token: admin })).body;
  const st28 = (await h.call('GET', `/admin/stats?cycle=${c28.body.id}`, { token: admin })).body;
  assert.equal(st27.students, 2);
  assert.equal(st28.students, 1);
  assert.equal(st27.applications, 1);
  assert.equal(st28.applications, 0);
  assert.equal((await h.call('GET', '/admin/stats', { token: admin })).body.students, 3);

  // Rename allowed, delete refused while jobs exist.
  assert.equal((await h.call('PATCH', `/cycles/${c28.body.id}`, { token: admin, body: { name: '2028_Pre' } })).status, 200);
  assert.equal((await h.call('DELETE', `/cycles/${c28.body.id}`, { token: admin })).status, 409);
  const empty = (await h.call('POST', '/cycles', { token: admin, body: { name: 'Empty', batch: 2035, programs: ['BTech'] } })).body;
  assert.equal((await h.call('DELETE', `/cycles/${empty.id}`, { token: admin })).status, 200);
  await h.stop();
});
