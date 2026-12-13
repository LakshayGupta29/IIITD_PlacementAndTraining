process.env.PLACEMENT_FINAL_YEAR = '2027';
import test from 'node:test';
import assert from 'node:assert/strict';
import { startApp, PDF } from './helpers.js';

test('job post: per-program CGPA and branches, types, categories, pay ranges', async () => {
  const h = await startApp();
  const admin = await h.addAuthUser('admin@iiitd.test', 'admin');
  const bt = await h.addStudent({ roll: 'BT1', name: 'BT low', batch: 2027, program: 'BTech', branch: 'CSE', cgpa: 7.0 });
  const bt2 = await h.addStudent({ roll: 'BT2', name: 'BT ece', batch: 2027, program: 'BTech', branch: 'ECE', cgpa: 9.0 });
  const mt = await h.addStudent({ roll: 'MT1', name: 'MT', batch: 2027, program: 'MTech', branch: 'CSE', cgpa: 7.0 });
  const mt2 = await h.addStudent({ roll: 'MT2', name: 'MT ece', batch: 2027, program: 'MTech', branch: 'ECE', cgpa: 8.5 });
  for (const s of [bt, bt2, mt, mt2]) s.resume = (await h.call('POST', '/resumes', { token: s.token, form: PDF() })).body.id;
  const mk = async (body) => {
    const r = await h.call('POST', '/jobs', { token: admin, body: { companyName: 'Acme', title: 'J', rounds: [{ name: 'T' }], ...body } });
    assert.equal(r.status, 201, JSON.stringify(r.body));
    await h.call('PATCH', `/jobs/${r.body.id}`, { token: admin, body: { status: 'open' } });
    return r.body;
  };
  const apply = async (j, s) => (await h.call('POST', `/jobs/${j.id}/apply`, { token: s.token, body: { resumeId: s.resume } })).status;

  // Different CGPA bar and branches for B.Tech and M.Tech.
  const j = await mk({ minCgpaBtech: 8, minCgpaMtech: 7, allowedBranchesBtech: ['CSE', 'ECE'], allowedBranchesMtech: ['ECE'], category: 'DREAM', jobType: 'dream' });
  assert.equal(j.category, 'DREAM');
  assert.equal(j.jobType, 'dream');
  assert.deepEqual(j.allowedBranchesMtech, ['ECE']);
  assert.equal(await apply(j, bt), 422);   // B.Tech CSE with 7.0 < 8
  assert.equal(await apply(j, mt), 422);   // M.Tech CSE not in M.Tech branches
  assert.equal(await apply(j, bt2), 201);  // B.Tech ECE 9.0
  assert.equal(await apply(j, mt2), 201);  // M.Tech ECE 8.5 >= 7

  // A program without its own bar falls back to the plain minimum.
  const j2 = await mk({ minCgpa: 8, minCgpaMtech: 6 });
  assert.equal(await apply(j2, bt), 422);
  assert.equal(await apply(j2, mt), 201);

  // Pay: ranges and text.
  const p1 = await mk({ jobType: 'fulltime', category: 'A_PLUS', ctcMin: 12, ctcMax: 18 });
  assert.equal(p1.ctcText, '12-18 LPA');
  const p2 = await mk({ jobType: 'internship', category: 'INTERN', stipendMin: 40000, stipendMax: 50000 });
  assert.match(p2.ctcText, /Stipend Rs 40,000-50,000\/month/);
  const six = await mk({ jobType: 'intern_6m', stipendMin: 60000, ctcMin: 20 });
  assert.equal(six.jobType, 'intern_6m');
  assert.equal(six.intern6m, true);
  assert.match(six.ctcText, /Stipend Rs 60,000\/month, CTC 20 LPA/);
  assert.equal((await h.call('POST', '/jobs', { token: admin, body: { companyName: 'A', title: 'x', rounds: [{ name: 'T' }], ctcMin: 20, ctcMax: 10 } })).status, 400);
  assert.equal((await h.call('POST', '/jobs', { token: admin, body: { companyName: 'A', title: 'x', rounds: [{ name: 'T' }], category: 'Z' } })).status, 400);

  // 6-month internship needs the student flag (the type replaces the old tick box).
  assert.equal(await apply(six, bt), 422);
  await h.db.run('UPDATE students SET eligible_6m_intern = 1 WHERE id = ?', [bt.id]);
  assert.equal(await apply(six, bt), 201);

  // Editing pay and type.
  const up = await h.call('PATCH', `/jobs/${p1.id}`, { token: admin, body: { ctcMin: 10, ctcMax: null } });
  assert.equal(up.body.ctcText, '10 LPA');
  const t2 = await h.call('PATCH', `/jobs/${p2.id}`, { token: admin, body: { jobType: 'intern_6m' } });
  assert.equal(t2.body.intern6m, true);
  const t3 = await h.call('PATCH', `/jobs/${p2.id}`, { token: admin, body: { jobType: 'internship' } });
  assert.equal(t3.body.intern6m, false);
  await h.stop();
});

test('job post: several attachments of any type, download rules', async () => {
  const h = await startApp();
  const admin = await h.addAuthUser('admin@iiitd.test', 'admin');
  const ok = await h.addStudent({ roll: 'S1', name: 'S1', batch: 2027 });
  const job = (await h.call('POST', '/jobs', { token: admin, body: { companyName: 'Acme', title: 'J', rounds: [{ name: 'T' }] } })).body;
  const form = (...files) => { const f = new FormData(); for (const [name, content, type] of files) f.append('files', new Blob([content], { type }), name); return f; };

  const up = await h.call('POST', `/jobs/${job.id}/attachments`, { token: admin, form: form(['JD <v2>.html', '<script>alert(1)</script>', 'text/html'], ['pay.csv', 'a,b', 'text/csv'], ['notes.bin', 'xyz', 'application/zip']) });
  assert.equal(up.status, 201);
  assert.equal(up.body.length, 3);
  const got = (await h.call('GET', `/jobs/${job.id}`, { token: admin })).body.attachments;
  assert.deepEqual(got.map((a) => a.name).sort(), ['JD <v2>.html', 'notes.bin', 'pay.csv']);
  assert.equal((await h.call('POST', `/jobs/${job.id}/attachments`, { token: ok.token, form: form(['x.txt', 'x', 'text/plain']) })).status, 403);

  // Draft job: students cannot download yet.
  const htmlId = got.find((a) => a.name.startsWith('JD')).id;
  assert.equal((await h.call('GET', `/jobs/${job.id}/attachments/${htmlId}`, { token: ok.token })).status, 404);
  await h.call('PATCH', `/jobs/${job.id}`, { token: admin, body: { status: 'open' } });
  const dl = await fetch(`${h.base}/api/placement/jobs/${job.id}/attachments/${htmlId}`, { headers: { Authorization: `Bearer ${ok.token}` } });
  assert.equal(dl.status, 200);
  assert.equal(dl.headers.get('content-type'), 'application/octet-stream');
  assert.match(dl.headers.get('content-disposition'), /^attachment/);
  assert.equal(await dl.text(), '<script>alert(1)</script>');
  // Students see the list on the job, and the id of another job's file does not work under this job.
  assert.equal((await h.call('GET', '/jobs', { token: ok.token })).body[0].attachments.length, 3);
  const other = (await h.call('POST', '/jobs', { token: admin, body: { companyName: 'Acme', title: 'K', rounds: [{ name: 'T' }] } })).body;
  assert.equal((await h.call('GET', `/jobs/${other.id}/attachments/${htmlId}`, { token: admin })).status, 404);

  // Limit of 10, then removal of one.
  const many = await h.call('POST', `/jobs/${job.id}/attachments`, { token: admin, form: form(...Array.from({ length: 8 }, (_, i) => [`f${i}.txt`, 'x', 'text/plain'])) });
  assert.equal(many.status, 409);
  assert.equal((await h.call('DELETE', `/jobs/${job.id}/attachments/${htmlId}`, { token: admin })).status, 200);
  assert.equal((await h.call('GET', `/jobs/${job.id}`, { token: admin })).body.attachments.length, 2);
  assert.equal((await h.call('GET', `/jobs/${job.id}/attachments/${htmlId}`, { token: admin })).status, 404);
  await h.stop();
});

test('job post: an older single attachment moves into the new list', async () => {
  const h = await startApp();
  const admin = await h.addAuthUser('admin@iiitd.test', 'admin');
  const job = (await h.call('POST', '/jobs', { token: admin, body: { companyName: 'Acme', title: 'J', rounds: [{ name: 'T' }] } })).body;
  // Simulates a database that still has the first version's single attachment.
  await h.db.run("UPDATE jobs SET attachment_name = 'old.pdf', attachment_stored = 'abc', attachment_size = 5 WHERE id = ?", [job.id]);
  await h.db.run((await import('node:fs')).readFileSync('src/main/resources/db/migration/V3__legacy_attachments.sql','utf8'));
  const atts = (await h.call('GET', `/jobs/${job.id}`, { token: admin })).body.attachments;
  assert.deepEqual(atts.map((a) => a.name), ['old.pdf']);
  await h.stop();
});

test('job post: 10th, 12th and B.Tech CGPA criteria', async () => {
  const h = await startApp();
  const admin = await h.addAuthUser('admin@iiitd.test', 'admin');
  const sql = (t, x, b) => ({ sql: `UPDATE students SET tenth_percent = ${t}, twelfth_percent = ${x}, btech_cgpa = ${b} WHERE id = ?` });
  const bGood = await h.addStudent({ roll: 'G1', name: 'good', program: 'BTech', extra: sql(92, 90, 'NULL') });
  const bLow10 = await h.addStudent({ roll: 'G2', name: 'low10', program: 'BTech', extra: sql(70, 90, 'NULL') });
  const bNone = await h.addStudent({ roll: 'G3', name: 'nomarks', program: 'BTech' });
  const mGood = await h.addStudent({ roll: 'M1', name: 'mgood', program: 'MTech', extra: sql(60, 60, 8.5) });
  const mLowB = await h.addStudent({ roll: 'M2', name: 'mlowb', program: 'MTech', extra: sql(60, 60, 6.5) });
  for (const s of [bGood, bLow10, bNone, mGood, mLowB]) s.resume = (await h.call('POST', '/resumes', { token: s.token, form: PDF() })).body.id;
  const r = await h.call('POST', '/jobs', { token: admin, body: { companyName: 'Acme', title: 'J', rounds: [{ name: 'T' }], min10thBtech: 80, min12thBtech: 85, min10thMtech: 50, minBtechCgpaMtech: 7.5 } });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  assert.equal(r.body.min10thBtech, 80);
  assert.equal(r.body.minBtechCgpaMtech, 7.5);
  await h.call('PATCH', `/jobs/${r.body.id}`, { token: admin, body: { status: 'open' } });
  const apply = async (s) => h.call('POST', `/jobs/${r.body.id}/apply`, { token: s.token, body: { resumeId: s.resume } });
  assert.equal((await apply(bGood)).status, 201);
  const low = await apply(bLow10);
  assert.equal(low.status, 422);
  assert.match(JSON.stringify(low.body), /Minimum 10th is 80%/);
  const none = await apply(bNone);
  assert.equal(none.status, 422);
  assert.match(JSON.stringify(none.body), /10th is not on your profile/);
  assert.equal((await apply(mLowB)).status, 422);
  assert.match(JSON.stringify((await apply(mLowB)).body), /Minimum B\.Tech CGPA is 7\.5/);
  assert.equal((await apply(mGood)).status, 201);
  // Editing the criteria.
  const up = await h.call('PATCH', `/jobs/${r.body.id}`, { token: admin, body: { min10thBtech: null, minBtechCgpaMtech: 9 } });
  assert.equal(up.body.min10thBtech, null);
  assert.equal(up.body.minBtechCgpaMtech, 9);
  assert.equal((await h.call('POST', '/jobs', { token: admin, body: { companyName: 'A', title: 'x', rounds: [{ name: 'T' }], min12thBtech: 101 } })).status, 400);
  await h.stop();
});

test('M.Tech specialisation names work as branches', async () => {
  const { canonicalBranch, MTECH_BRANCHES, BTECH_BRANCHES } = await import('../../rules/services/branches.js');
  assert.equal(MTECH_BRANCHES.length, 8);
  assert.equal(canonicalBranch('  ece SPECIALIZATION in   communication ', 'MTech'), 'ECE specialization in Communication');
  assert.equal(canonicalBranch('CSAI', 'MTech'), null);
  assert.equal(canonicalBranch('Computational Biology', 'BTech'), null);
  assert.equal(canonicalBranch('CSAI'), 'CSAI');
  assert.equal(BTECH_BRANCHES.length, 9);

  const h = await startApp();
  const admin = await h.addAuthUser('admin@iiitd.test', 'admin');
  const comm = await h.addStudent({ roll: 'MC1', name: 'Comm', program: 'MTech', branch: 'ECE specialization in Communication' });
  const bio = await h.addStudent({ roll: 'MB1', name: 'Bio', program: 'MTech', branch: 'Computational Biology' });
  for (const s of [comm, bio]) s.resume = (await h.call('POST', '/resumes', { token: s.token, form: PDF() })).body.id;
  const body = { companyName: 'Acme', title: 'J', rounds: [{ name: 'T' }], allowedBranchesMtech: ['ece specialization in communication', 'CSE Research'] };
  const r = await h.call('POST', '/jobs', { token: admin, body });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  assert.deepEqual(r.body.allowedBranchesMtech, ['ECE specialization in Communication', 'CSE Research']);
  await h.call('PATCH', `/jobs/${r.body.id}`, { token: admin, body: { status: 'open' } });
  const apply = (s) => h.call('POST', `/jobs/${r.body.id}/apply`, { token: s.token, body: { resumeId: s.resume } });
  assert.equal((await apply(bio)).status, 422);
  assert.match(JSON.stringify((await apply(bio)).body), /branch is not eligible/i);
  assert.equal((await apply(comm)).status, 201);
  const bad = (extra) => h.call('POST', '/jobs', { token: admin, body: { companyName: 'A', title: 'x', rounds: [{ name: 'T' }], ...extra } });
  assert.equal((await bad({ allowedBranchesMtech: ['CSAI'] })).status, 400);
  assert.equal((await bad({ allowedBranchesBtech: ['Computational Biology'] })).status, 400);
  await h.stop();
});
