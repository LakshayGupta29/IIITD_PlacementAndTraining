import test from 'node:test';
import assert from 'node:assert/strict';
import { makePayload, parsePayload, verifyPayload, stepAt, STEP_MS } from '../../rules/placement/services/attendance.js';
import { parseShortlist, matchRows } from '../../rules/placement/services/shortlist.js';

const session = { id: '11111111-2222-3333-4444-555555555555', secret: 'a'.repeat(64) };

test('QR payload rotates every 5 seconds and is accepted for the current and previous step only', () => {
  const t0 = 1_700_000_000_000;
  const p0 = makePayload(session, t0);
  const p1 = makePayload(session, t0 + STEP_MS);
  assert.notEqual(p0, p1);
  assert.equal(makePayload(session, t0 + 100), p0, 'same step gives same code');

  const parsed = parsePayload(p0);
  assert.ok(verifyPayload(parsed, session, t0 + 100).ok);
  assert.ok(verifyPayload(parsed, session, t0 + STEP_MS + 100).ok, 'previous step still accepted');
  const late = verifyPayload(parsed, session, t0 + 2 * STEP_MS + 100);
  assert.equal(late.ok, false);
  assert.equal(late.reason, 'expired');
});

test('QR payload with a forged signature or another session secret is rejected', () => {
  const t0 = 1_700_000_000_000;
  const parsed = parsePayload(makePayload(session, t0));
  assert.equal(verifyPayload({ ...parsed, sig: '0'.repeat(20) }, session, t0).reason, 'invalid');
  assert.equal(verifyPayload(parsed, { ...session, secret: 'b'.repeat(64) }, t0).reason, 'invalid');
  assert.equal(parsePayload('garbage'), null);
  assert.equal(parsePayload(`${session.id}.abc.${'0'.repeat(20)}`), null);
  assert.equal(stepAt(t0), Math.floor(t0 / 5000));
});

const participants = [
  { studentId: 'a', rollNo: 'CS21-001', email: 'asha@x.edu', name: 'Asha Rao' },
  { studentId: 'b', rollNo: 'CS21-002', email: 'ben@x.edu', name: 'Ben Thomas' },
  { studentId: 'c', rollNo: 'CS21-003', email: 'raj1@x.edu', name: 'Raj Kumar' },
  { studentId: 'd', rollNo: 'CS21-004', email: 'raj2@x.edu', name: 'Raj  Kumar' },
];
const everyone = [...participants, { studentId: 'z', rollNo: 'EC21-009', email: 'zed@x.edu', name: 'Zed' }];

test('shortlist: headers in any order, roll numbers matched ignoring case and punctuation', () => {
  const { rows, columns } = parseShortlist(Buffer.from('﻿Name,Roll No\nAsha Rao,cs21001\n,CS21-002\n'));
  assert.deepEqual(columns.sort(), ['name', 'roll']);
  const m = matchRows(rows, participants, everyone);
  assert.equal(m[0].status, 'matched');
  assert.equal(m[0].matchedBy, 'roll');
  assert.equal(m[1].student.studentId, 'b');
});

test('shortlist: email only, name only, and headerless single column', () => {
  const email = matchRows(parseShortlist(Buffer.from('email\nASHA@x.edu\n')).rows, participants, everyone);
  assert.equal(email[0].matchedBy, 'email');

  const name = matchRows(parseShortlist(Buffer.from('Student Name\nben thomas\n')).rows, participants, everyone);
  assert.equal(name[0].status, 'matched');
  assert.equal(name[0].matchedBy, 'name');

  const raw = parseShortlist(Buffer.from('CS21-001\nben@x.edu\nAsha Rao\n'));
  assert.deepEqual(raw.rows.map((r) => [r.roll, r.email, r.name]), [['CS21-001', '', ''], ['', 'ben@x.edu', ''], ['', '', 'Asha Rao']]);
});

test('shortlist: duplicate names are ambiguous, unknown names not found, outsiders flagged, repeats flagged', () => {
  const rows = parseShortlist(Buffer.from('roll_no,name\n,Raj Kumar\n,Nobody Here\nEC21-009,Zed\nCS21-001,Asha Rao\nCS21-001,Asha Rao\n')).rows;
  const m = matchRows(rows, participants, everyone);
  assert.equal(m[0].status, 'ambiguous');
  assert.equal(m[0].candidates.length, 2);
  assert.equal(m[1].status, 'not_found');
  assert.equal(m[2].status, 'not_in_round');
  assert.equal(m[3].status, 'matched');
  assert.equal(m[4].status, 'duplicate');
});

test('shortlist: roll that matches but with a different name carries a warning', () => {
  const m = matchRows(parseShortlist(Buffer.from('roll_no,name\nCS21-001,Someone Else\n')).rows, participants, everyone);
  assert.equal(m[0].status, 'matched');
  assert.match(m[0].warning, /differs/);
});
