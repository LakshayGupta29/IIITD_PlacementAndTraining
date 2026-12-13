process.env.PLACEMENT_FINAL_YEAR = '2027';
import test from 'node:test';
import assert from 'node:assert/strict';
import { startApp, PDF } from './helpers.js';

test('jobs for specially abled students and 6-month internships', async () => {
  const h = await startApp();
  const admin = await h.addAuthUser('admin@iiitd.test', 'admin');
  const plain = await h.addStudent({ roll: 'N1', name: 'Plain' });
  const abled = await h.addStudent({ roll: 'D1', name: 'Abled', extra: { sql: 'UPDATE students SET is_disabled = 1 WHERE id = ?' } });
  const intern = await h.addStudent({ roll: 'I1', name: 'Intern', extra: { sql: 'UPDATE students SET eligible_6m_intern = 1 WHERE id = ?' } });
  for (const s of [plain, abled, intern]) s.resume = (await h.call('POST', '/resumes', { token: s.token, form: PDF() })).body.id;

  const mk = async (body) => {
    const j = (await h.call('POST', '/jobs', { token: admin, body: { companyName: 'Acme', rounds: [{ name: 'T' }], ...body } })).body;
    await h.call('PATCH', `/jobs/${j.id}`, { token: admin, body: { status: 'open' } });
    return j;
  };
  const special = await mk({ title: 'Special', disabilityOnly: true });
  const six = await mk({ title: 'Six month', jobType: 'internship', intern6m: true });
  assert.equal(special.disabilityOnly, true);
  assert.equal(six.intern6m, true);

  const titles = async (s) => (await h.call('GET', '/jobs', { token: s.token })).body.map((j) => j.title).sort();
  // The specially-abled job is invisible to everyone else.
  assert.deepEqual(await titles(plain), ['Six month']);
  assert.deepEqual(await titles(abled), ['Six month', 'Special']);

  // 6-month internship is visible but only eligible students can apply.
  const blocked = await h.call('POST', `/jobs/${six.id}/apply`, { token: plain.token, body: { resumeId: plain.resume } });
  assert.equal(blocked.status, 422);
  assert.match(JSON.stringify(blocked.body), /6-month/);
  assert.equal((await h.call('POST', `/jobs/${six.id}/apply`, { token: intern.token, body: { resumeId: intern.resume } })).status, 201);

  // Even by direct call, a student who is not specially abled cannot apply to the restricted job.
  const direct = await h.call('POST', `/jobs/${special.id}/apply`, { token: plain.token, body: { resumeId: plain.resume } });
  assert.equal(direct.status, 422);
  assert.equal((await h.call('POST', `/jobs/${special.id}/apply`, { token: abled.token, body: { resumeId: abled.resume } })).status, 201);

  // The flags can be changed later.
  const upd = await h.call('PATCH', `/jobs/${special.id}`, { token: admin, body: { disabilityOnly: false } });
  assert.equal(upd.body.disabilityOnly, false);
  assert.deepEqual(await titles(plain), ['Six month', 'Special']);
  await h.stop();
});
