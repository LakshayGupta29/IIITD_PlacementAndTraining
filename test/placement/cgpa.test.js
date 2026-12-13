import test from 'node:test';
import assert from 'node:assert/strict';
import { startApp, csv } from './helpers.js';

test('CGPA changes flip the eligibility flag only for CGPA-flagged, unbanned students', async () => {
  const h = await startApp();
  const admin = await h.addAuthUser('admin@iiitd.test', 'admin');
  const low = await h.addStudent({ roll: 'L1', name: 'Low Flagged', cgpa: 5.5 });
  const other = await h.addStudent({ roll: 'L2', name: 'Other Reason', cgpa: 5.5 });
  const banned = await h.addStudent({ roll: 'L3', name: 'Banned', cgpa: 5.5 });
  const high = await h.addStudent({ roll: 'L4', name: 'High', cgpa: 8 });
  const mt = await h.addStudent({ roll: 'L5', name: 'Mtech', cgpa: 7, program: 'MTech' });
  const flag = (s, reason, banned = 0) => h.db.run('UPDATE students SET eligible_for_placement = 0, ineligibility_reason = ?, banned = ? WHERE id = ?', [reason, banned, s.id]);
  await flag(low, 'CGPA < required'); await flag(other, 'Branch not eligible'); await flag(banned, 'Ban', 1);
  const sheet = 'Name,Roll,CGPA\nLow Flagged,L1,6.3\nOther Reason,L2,6.3\nBanned,L3,6.3\nHigh,L4,5.2\nMtech,L5,6.4\n';
  const p = await h.call('POST', '/cgpa/preview', { token: admin, form: csv(sheet) });
  assert.equal(p.body.summary.becomeEligible, 1);
  assert.equal(p.body.summary.becomeIneligible, 2);
  const updates = p.body.rows.map((x) => ({ studentId: x.studentId, cgpa: x.cgpa }));
  const r = await h.call('POST', '/cgpa/apply', { token: admin, body: { updates } });
  assert.deepEqual([r.body.becameEligible, r.body.becameIneligible], [1, 2]);
  const st = (s) => h.db.one('SELECT eligible_for_placement AS e, ineligibility_reason AS r FROM students WHERE id = ?', [s.id]);
  assert.deepEqual(await st(low), { e: 1, r: null });
  assert.deepEqual(await st(other), { e: 0, r: 'Branch not eligible' });
  assert.deepEqual(await st(banned), { e: 0, r: 'Ban' });
  assert.deepEqual(await st(high), { e: 0, r: 'CGPA < required' });
  assert.deepEqual(await st(mt), { e: 0, r: 'CGPA < required' }, 'M.Tech minimum is 6.5');
  await h.stop();
});

test('bulk CGPA update: preview classifies rows, apply changes only approved rows, audited', async () => {
  const h = await startApp();
  const admin = await h.addAuthUser('admin@iiitd.test', 'admin');
  const a = await h.addStudent({ roll: '2024001', name: 'Asha Rao', cgpa: 8.0 });
  const b = await h.addStudent({ roll: '2024002', name: 'Ben Thomas', cgpa: 7.5 });
  const c = await h.addStudent({ roll: '2024003', name: 'Cara Dsouza', cgpa: 9.0 });
  const d = await h.addStudent({ roll: '2024004', name: 'Dev Patel', cgpa: 6.2 });
  const m = await h.addStudent({ roll: '2024005', name: 'Mira Nair', cgpa: 7, program: 'MTech' });

  const sheet = [
    'Name,Roll Number,Updated CGPA',
    'Asha Rao,2024001,8.35',         // update
    'Ben Thomas,2024002,7.50',       // unchanged
    'Cara D,2024003,7.1',            // update with name warning and a large change
    'Dev Patel,2024004,5.4',         // update, below B.Tech minimum
    'Mira Nair,2024005,6.2',         // below M.Tech minimum
    'Ghost,2099999,8',               // not found
    'Asha Rao,2024001,9',            // duplicate
    'Eve,2024001x,abc',              // invalid
    'Fay,2024001,11',                // invalid
  ].join('\n');
  assert.equal((await h.call('POST', '/cgpa/preview', { token: a.token, form: csv(sheet) })).status, 403);
  const p = await h.call('POST', '/cgpa/preview', { token: admin, form: csv(sheet) });
  assert.equal(p.status, 200, p.text);
  assert.deepEqual(p.body.summary, { total: 9, update: 4, unchanged: 1, notFound: 1, invalid: 2, duplicate: 1, becomeEligible: 0, becomeIneligible: 2, warned: 3 });
  const by = (roll) => p.body.rows.find((x) => x.roll === roll && x.status !== 'duplicate');
  assert.equal(by('2024001').current, 8);
  assert.match(by('2024003').warnings.join('|'), /Name in the sheet/);
  assert.match(by('2024003').warnings.join('|'), /Large change/);
  assert.match(by('2024004').warnings.join('|'), /minimum of 6\b/);
  assert.match(by('2024005').warnings.join('|'), /minimum of 6\.5/);

  // headerless two-column file with roll and cgpa also works
  const q = await h.call('POST', '/cgpa/preview', { token: admin, form: csv('Asha Rao,2024001,8.9\n') });
  assert.equal(q.body.rows[0].status, 'update');

  // admin approves everything except Cara
  const updates = p.body.rows.filter((x) => x.status === 'update' && x.roll !== '2024003').map((x) => ({ studentId: x.studentId, cgpa: x.cgpa }));
  assert.equal((await h.call('POST', '/cgpa/apply', { token: admin, body: { updates: [{ studentId: a.id, cgpa: 11 }] } })).status, 400);
  const done = await h.call('POST', '/cgpa/apply', { token: admin, body: { updates, label: 'Monsoon 2026' } });
  assert.equal(done.status, 200, done.text);
  assert.equal(done.body.updated, 3);
  const cg = async (s) => Number((await h.db.one('SELECT cgpa FROM students WHERE id = ?', [s.id])).cgpa);
  assert.deepEqual([await cg(a), await cg(b), await cg(c), await cg(d), await cg(m)], [8.35, 7.5, 9, 5.4, 6.2]);
  const log = await h.db.one("SELECT detail FROM placement_audit_log WHERE action = 'cgpa.bulk_update'");
  assert.equal(JSON.parse(log.detail).updated, 3);
  // applying the same list again changes nothing
  assert.equal((await h.call('POST', '/cgpa/apply', { token: admin, body: { updates } })).body.updated, 0);
  await h.stop();
});
