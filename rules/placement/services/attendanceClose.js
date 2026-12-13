// Closing attendance for a round: the final step of attendance. It stops every code, turns anyone still pending
// into absent, and proposes penalties for the absentees. Only an admin can reopen a closed round, and once a
// round has been reopened nobody is penalised for it again (marks made while it is open again are free of penalties).
import { audit } from '../audit.js';
import { nowSql } from '../util.js';
import { flagAbsences } from './penalties.js';

// markPending: turn everyone still pending into absent (true for an explicit close, false when a shortlist is confirmed).
export async function closeAttendance(t, round, actor, { markPending = true, auto = false } = {}) {
  const fresh = await t.one('SELECT * FROM job_rounds WHERE id = ?', [round.id]);
  const now = nowSql();
  await t.run("UPDATE attendance_sessions SET status = 'closed', closed_at = ? WHERE round_id = ? AND status = 'open'", [now, fresh.id]);
  let marked = 0;
  if (markPending) {
    const ids = await t.all(
      `SELECT ar.id FROM application_rounds ar JOIN applications a ON a.id = ar.application_id
       WHERE ar.round_id = ? AND ar.attendance = 'pending' AND a.status = 'active'`,
      [fresh.id]
    );
    for (const x of ids) {
      await t.run(
        "UPDATE application_rounds SET attendance = 'absent', marked_at = ?, marked_via = 'manual', marked_by = ?, note = 'Not present at close' WHERE id = ?",
        [now, actor?.id ?? null, x.id]
      );
    }
    marked = ids.length;
  }
  // A round that was reopened once never creates new penalties.
  await flagAbsences(t, fresh, actor, { create: !fresh.attendance_reopened });
  await t.run('UPDATE job_rounds SET attendance_closed_at = ?, attendance_close_at = NULL WHERE id = ?', [now, fresh.id]);
  await audit(t, actor, auto ? 'attendance.auto_close' : 'attendance.close_round', 'round', fresh.id, { markedAbsent: marked, penalties: !fresh.attendance_reopened });
  return { markedAbsent: marked };
}

// Closes every round whose scheduled closing time has passed. Called by a timer and before rounds are listed.
export async function closeDueAttendance(db) {
  const due = await db.all(
    "SELECT id FROM job_rounds WHERE attendance_close_at IS NOT NULL AND attendance_close_at <= ? AND attendance_closed_at IS NULL AND status = 'active'",
    [nowSql()]
  );
  for (const x of due) {
    try {
      await db.tx(async (t) => {
        const round = await t.one(`SELECT * FROM job_rounds WHERE id = ?${t.forUpdate}`, [x.id]);
        if (round && !round.attendance_closed_at && round.status === 'active') await closeAttendance(t, round, null, { auto: true });
      });
    } catch (e) { console.error('Scheduled attendance close failed for round', x.id, e.message); }
  }
  return due.length;
}
