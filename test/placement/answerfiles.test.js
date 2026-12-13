process.env.PLACEMENT_FINAL_YEAR = '2027';
import test from 'node:test';
import assert from 'node:assert/strict';
import { startApp, PDF } from './helpers.js';

const answerForm = (name, bytes = '%PDF-1.4\nid proof\n', type = 'application/pdf') => {
  const f = new FormData();
  f.append('file', new Blob([Buffer.from(bytes)], { type }), name);
  return f;
};

test('file questions: students upload, applicants show the file, admins download it', async () => {
  const h = await startApp();
  const admin = await h.addAuthUser('admin@iiitd.test', 'admin');
  const s = await h.addStudent({ roll: 'F1', name: 'Fay File', cgpa: 8 });
  const other = await h.addStudent({ roll: 'F2', name: 'Other', cgpa: 8 });
  const job = (await h.call('POST', '/jobs', { token: admin, body: {
    companyName: 'FileCo', title: 'Analyst', rounds: [{ name: 'Test' }],
    questions: [{ label: 'Upload your ID proof', kind: 'file', required: true }, { label: 'Pick', kind: 'choice', options: ['A', 'B'], required: false }],
  } })).body;
  const qs = (await h.call('GET', `/jobs/${job.id}`, { token: admin })).body.questions;
  assert.equal(qs[0].kind, 'file');
  assert.deepEqual(qs[0].options, []);
  await h.call('PATCH', `/jobs/${job.id}`, { token: admin, body: { status: 'open' } });
  const resume = (await h.call('POST', '/resumes', { token: s.token, form: PDF() })).body.id;
  const qid = qs[0].id;

  // applying without the file fails, a bad type is refused
  assert.equal((await h.call('POST', `/jobs/${job.id}/apply`, { token: s.token, body: { resumeId: resume, answers: {} } })).status, 400);
  assert.equal((await h.call('POST', `/jobs/${job.id}/answer-file`, { token: s.token, form: answerForm('x.exe', 'MZ', 'application/octet-stream') })).status, 400);
  assert.equal((await h.call('POST', `/jobs/${job.id}/answer-file`, { token: admin, form: answerForm('a.pdf') })).status, 403);

  const up = await h.call('POST', `/jobs/${job.id}/answer-file`, { token: s.token, form: answerForm('aadhaar.pdf') });
  assert.equal(up.status, 201);
  assert.equal(up.body.name, 'aadhaar.pdf');
  // another student cannot reuse someone else's upload
  const otherResume = (await h.call('POST', '/resumes', { token: other.token, form: PDF() })).body.id;
  assert.equal((await h.call('POST', `/jobs/${job.id}/apply`, { token: other.token, body: { resumeId: otherResume, answers: { [qid]: up.body.id } } })).status, 400);

  const ok = await h.call('POST', `/jobs/${job.id}/apply`, { token: s.token, body: { resumeId: resume, answers: { [qid]: up.body.id } } });
  assert.equal(ok.status, 201, ok.text);

  const apps = (await h.call('GET', `/jobs/${job.id}/applications`, { token: admin })).body;
  const ans = apps[0].answers.find((a) => a.questionId === qid);
  assert.equal(ans.answer, 'aadhaar.pdf');
  assert.equal(ans.fileId, up.body.id);

  const res = await fetch(`${h.base}/api/placement/jobs/${job.id}/answer-files/${ans.fileId}`, { headers: { Authorization: `Bearer ${admin}` } });
  assert.equal(res.status, 200);
  assert.match(await res.text(), /id proof/);
  assert.equal((await h.call('GET', `/jobs/${job.id}/answer-files/${ans.fileId}`, { token: s.token })).status, 403);
  await h.stop();
});

test('End process: an optional comment goes to the students and the audit log', async () => {
  const h = await startApp();
  const admin = await h.addAuthUser('admin@iiitd.test', 'admin');
  const s = await h.addStudent({ roll: 'E1', name: 'Eve End', cgpa: 8 });
  const early = await h.addStudent({ roll: 'E2', name: 'Early Out', cgpa: 8 });
  const job = (await h.call('POST', '/jobs', { token: admin, body: { companyName: 'EndCo', title: 'Dev', rounds: [{ name: 'Test' }, { name: 'Interview', kind: 'interview' }] } })).body;
  await h.call('PATCH', `/jobs/${job.id}`, { token: admin, body: { status: 'open' } });
  const resume = (await h.call('POST', '/resumes', { token: s.token, form: PDF() })).body.id;
  assert.equal((await h.call('POST', `/jobs/${job.id}/apply`, { token: s.token, body: { resumeId: resume } })).status, 201);
  const resume2 = (await h.call('POST', '/resumes', { token: early.token, form: PDF() })).body.id;
  assert.equal((await h.call('POST', `/jobs/${job.id}/apply`, { token: early.token, body: { resumeId: resume2 } })).status, 201);
  await h.db.run("UPDATE applications SET status = 'rejected' WHERE student_id = ?", [early.id]); // already out of the process
  const r1 = (await h.call('GET', `/jobs/${job.id}`, { token: admin })).body.rounds[0].id;
  const end = await h.call('POST', `/rounds/${r1}/shortlist/confirm`, { token: admin, body: { noSelection: true, comment: 'Company paused hiring' } });
  assert.equal(end.status, 200, end.text);
  assert.equal(end.body.processClosed, true);
  const n = await h.db.all("SELECT body FROM placement_notifications WHERE subject LIKE 'Update: EndCo%'");
  assert.equal(n.length, 2, 'everyone who applied is told, including students who were already out');
  assert.ok(n.every((x) => /Company paused hiring/.test(x.body)));
  assert.match(n[0].body, /Company paused hiring/);
  assert.match(n[0].body, /process for this job has ended/);
  const log = await h.db.one("SELECT detail FROM placement_audit_log WHERE action = 'round.no_selection'");
  assert.match(String(log.detail), /Company paused hiring/);
  await h.stop();
});
