import { Router } from 'express';
import multer from 'multer';
import crypto from 'node:crypto';
import { ApiError, bad, conflict, notFound, requiredStr } from '../http.js';
import { uid, nowSql, placeholders, fmtIst, toSql } from '../util.js';
import { audit } from '../audit.js';
import { queueNotification } from '../notify.js';
import { ADMIN_ROLES, STAFF_ROLES, requireRoles, requireStudent } from '../auth.js';
import { cycleScope } from '../services/cycles.js';
import { toCsvBuffer } from '../../services/tabular.js';
import { STEP_MS, makePayload, parsePayload, verifyPayload } from '../services/attendance.js';
import { parseShortlist, matchRows } from '../services/shortlist.js';
import { flagAbsences } from '../services/penalties.js';
import { closeAttendance, closeDueAttendance } from '../services/attendanceClose.js';

// Static passcodes: 8 characters from an alphabet without look-alikes (no 0/O, 1/I/L), shown as XXXX-XXXX.
const PASS_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newPasscode = () => Array.from({ length: 8 }, () => PASS_CHARS[crypto.randomInt(PASS_CHARS.length)]).join('');
const normCode = (v) => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } });

const PARTICIPANTS_SQL = `
  SELECT ar.id AS ar_id, ar.attendance, ar.outcome, ar.marked_at, ar.marked_via, ar.note,
         a.id AS application_id, a.status AS app_status,
         s.id AS student_id, s.roll_number, s.branch, s.name, s.email
  FROM application_rounds ar
  JOIN applications a ON a.id = ar.application_id
  JOIN students s ON s.id = a.student_id
  WHERE ar.round_id = ? AND a.status <> 'withdrawn'
  ORDER BY s.roll_number`;

const participantDto = (p) => ({
  arId: p.ar_id,
  studentId: p.student_id,
  rollNo: p.roll_number,
  name: p.name,
  email: p.email,
  branch: p.branch,
  attendance: p.attendance,
  outcome: p.outcome,
  markedAt: p.marked_at,
  markedVia: p.marked_via,
  note: p.note,
  applicationStatus: p.app_status,
});

async function loadRound(db, id) {
  const round = await db.one(
    `SELECT jr.*, j.title, j.status AS job_status, c.name AS company
     FROM job_rounds jr JOIN jobs j ON j.id = jr.job_id JOIN companies c ON c.id = j.company_id WHERE jr.id = ?`,
    [id]
  );
  if (!round) throw notFound('Round not found');
  return round;
}

const roundDto = (x) => ({
  id: x.id,
  jobId: x.job_id,
  seq: x.seq,
  name: x.name,
  kind: x.kind,
  scheduledAt: x.scheduled_at,
  venue: x.venue,
  status: x.status,
  attendanceClosedAt: x.attendance_closed_at || null,
  attendanceCloseAt: x.attendance_close_at || null,
  attendanceReopened: !!x.attendance_reopened,
  jobTitle: x.title,
  company: x.company,
});

export function roundRoutes(db, config, mailer) {
  const r = Router();
  const staff = requireRoles(...STAFF_ROLES);

  // Admin and SCP can run any round. A placecom member can only run a round they hold a duty for.
  const dutyRounds = async (user) => {
    if (!user.studentId) return [];
    const rows = await db.all(
      "SELECT DISTINCT round_id FROM duties WHERE assigned_to_student_id = ? AND status = 'assigned' AND round_id IS NOT NULL",
      [user.studentId]
    );
    return rows.map((x) => x.round_id);
  };
  const assertCanRun = async (user, roundId) => {
    if (user.role !== 'placecom') return;
    if (!(await dutyRounds(user)).includes(roundId)) throw new ApiError(403, 'You are not assigned the duty for this round');
  };

  // Closed attendance is only for admins to touch.
  const assertNotLocked = (user, round) => {
    if (round.attendance_closed_at && !ADMIN_ROLES.includes(user.role)) {
      throw new ApiError(403, 'Attendance for this round is closed. Only an admin can reopen it.');
    }
  };
  const assertNotClosed = (round) => {
    if (round.attendance_closed_at) throw conflict('Attendance for this round is closed. An admin has to reopen it first.');
  };

  // ---------- listing and detail ----------
  // ?view=live (default): running and upcoming rounds. ?view=past: finished rounds and rounds moved to Past.
  r.get('/rounds', staff, async (req, res) => {
    await closeDueAttendance(db);
    const past = req.query.view === 'past';
    const sc = await cycleScope(db, req.query);
    const rows = await db.all(
      `SELECT jr.*, j.title, c.name AS company,
        (SELECT id FROM attendance_sessions WHERE round_id=jr.id AND status='open' AND kind='dynamic' ORDER BY starts_at DESC LIMIT 1) AS active_session,
        counts.total, counts.present FROM job_rounds jr
        CROSS JOIN LATERAL (
          SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE ar.attendance='present') AS present
          FROM application_rounds ar JOIN applications a ON a.id=ar.application_id
          WHERE ar.round_id=jr.id AND a.status<>'withdrawn'
        ) counts
       JOIN jobs j ON j.id = jr.job_id JOIN companies c ON c.id = j.company_id
       WHERE j.status <> 'draft'${sc.jobSql} AND ${past
        ? "(jr.status = 'done' OR jr.archived_at IS NOT NULL)"
        : "jr.status IN ('active', 'pending') AND jr.archived_at IS NULL"}
       ORDER BY ${past ? 'jr.scheduled_at DESC' : 'jr.scheduled_at'}, c.name, jr.job_id, jr.seq`,
      sc.jobArgs
    );
    const mine = req.user.role === 'placecom' ? await dutyRounds(req.user) : null;
    const out = [];
    for (const x of rows) {
      if (mine && !mine.includes(x.id)) continue;
      const c=x;
      if (Number(c.total) === 0 && x.status === 'active') continue; // nobody assigned to this round yet
      out.push({ ...roundDto(x), openSessionId: x.active_session || null, total: Number(c.total), present: Number(c.present || 0), archived: !!x.archived_at });
    }
    res.json(out);
  });

  // Move a round to the Past tab (or back). Open attendance ends. Nothing about the students changes.
  const setArchived = (archive) => async (req, res) => {
    const round = await loadRound(db, req.params.id);
    await assertCanRun(req.user, round.id);
    if (archive) {
      const open = await db.all("SELECT id, kind FROM attendance_sessions WHERE round_id = ? AND status = 'open'", [round.id]);
      if (open.some((s) => s.kind === 'static') && !ADMIN_ROLES.includes(req.user.role)) {
        throw new ApiError(403, 'Only an admin can move a round that has a static code switched on');
      }
    }
    await db.tx(async (t) => {
      if (archive) await t.run("UPDATE attendance_sessions SET status = 'closed', closed_at = ? WHERE round_id = ? AND status = 'open'", [nowSql(), round.id]);
      await t.run('UPDATE job_rounds SET archived_at = ? WHERE id = ?', [archive ? nowSql() : null, round.id]);
      await audit(t, req.user, archive ? 'round.archive' : 'round.unarchive', 'round', round.id);
    });
    res.json({ ok: true });
  };
  r.post('/rounds/:id/archive', staff, setArchived(true));
  r.post('/rounds/:id/unarchive', staff, setArchived(false));

  r.get('/rounds/:id', staff, async (req, res) => {
    await closeDueAttendance(db);
    const round = await loadRound(db, req.params.id);
    await assertCanRun(req.user, round.id);
    const rows = await db.all(PARTICIPANTS_SQL, [round.id]);
    const sess = await db.one("SELECT id, opened_at FROM attendance_sessions WHERE round_id = ? AND status = 'open' AND kind = 'dynamic'", [round.id]);
    res.json({ ...roundDto(round), openSessionId: sess?.id || null, participants: rows.map(participantDto) });
  });

  // ---------- attendance sessions ----------
  r.post('/rounds/:id/sessions', staff, async (req, res) => {
    const round = await loadRound(db, req.params.id);
    await assertCanRun(req.user, round.id);
    if (round.status !== 'active') throw conflict('This round is not active');
    assertNotClosed(round);
    if (round.archived_at) throw conflict('This round was moved to Past. Move it back to live to start attendance.');
    const jobRow = await db.one('SELECT status FROM jobs WHERE id = ?', [round.job_id]);
    if (jobRow?.status === 'draft') throw conflict('The job is still a draft. Finalise it first.');
    const existing = await db.one("SELECT id FROM attendance_sessions WHERE round_id = ? AND status = 'open' AND kind = 'dynamic'", [round.id]);
    if (existing) return res.json({ id: existing.id });
    const id = uid();
    await db.tx(async (t) => {
      await t.run(
        `INSERT INTO attendance_sessions (id, round_id, secret, status, opened_by, opened_at) VALUES (?,?,?,'open',?,?)`,
        [id, round.id, crypto.randomBytes(32).toString('hex'), req.user.id, nowSql()]
      );
      await audit(t, req.user, 'attendance.open', 'round', round.id, { sessionId: id });
    });
    res.status(201).json({ id });
  });

  r.post('/sessions/:id/close', staff, async (req, res) => {
    const s = await db.one('SELECT * FROM attendance_sessions WHERE id = ?', [req.params.id]);
    if (!s) throw notFound('Session not found');
    if (s.kind === 'static' && !ADMIN_ROLES.includes(req.user.role)) throw new ApiError(403, 'Only an admin can turn off a static code');
    await assertCanRun(req.user, s.round_id);
    await db.tx(async (t) => {
      await t.run("UPDATE attendance_sessions SET status = 'closed', closed_at = ? WHERE id = ? AND status = 'open'", [nowSql(), s.id]);
      await audit(t, req.user, 'attendance.close', 'round', s.round_id, { sessionId: s.id });
    });
    res.json({ ok: true });
  });

  // The invigilator screen polls this. The payload changes every 5 seconds.
  r.get('/sessions/:id/token', staff, async (req, res) => {
    const s = await db.one('SELECT * FROM attendance_sessions WHERE id = ?', [req.params.id]);
    if (!s) throw notFound('Session not found');
    if (s.kind !== 'dynamic') throw conflict('A static code does not change');
    await assertCanRun(req.user, s.round_id);
    if (s.status !== 'open') throw conflict('This session is closed');
    const now = Date.now();
    const c = await db.one(
      `SELECT COUNT(*) AS total, SUM(CASE WHEN ar.attendance = 'present' THEN 1 ELSE 0 END) AS present
       FROM application_rounds ar JOIN applications a ON a.id = ar.application_id
       WHERE ar.round_id = ? AND a.status <> 'withdrawn'`,
      [s.round_id]
    );
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      payload: makePayload(s, now),
      expiresInMs: STEP_MS - (now % STEP_MS),
      stepMs: STEP_MS,
      present: Number(c.present || 0),
      total: Number(c.total),
    });
  });

  // Marks a student present for the round of `session`. Shared by the rotating QR and the typed passcode.
  const markPresent = async (session, studentId, via, wantedRoundId) => {
    const info = await loadRound(db, session.round_id);
    const label = `${info.company} - ${info.title} - ${info.name}`;
    if (wantedRoundId && wantedRoundId !== session.round_id) {
      throw conflict(`This code is for ${label}, not the process you selected`);
    }
    const row = await db.one(
      `SELECT ar.id, ar.attendance FROM application_rounds ar JOIN applications a ON a.id = ar.application_id
       WHERE ar.round_id = ? AND a.student_id = ? AND a.status = 'active'`,
      [session.round_id, studentId]
    );
    if (!row) throw new ApiError(403, 'You are not on the list for this round');
    if (row.attendance === 'present') return { ok: true, already: true, round: label };
    await db.run(
      "UPDATE application_rounds SET attendance = 'present', marked_at = ?, marked_via = ?, marked_by = NULL, note = NULL WHERE id = ?",
      [nowSql(), via, row.id]
    );
    return { ok: true, round: label };
  };

  // The processes a student can mark attendance for right now: rounds they are on that are active and have a
  // usable code (a running rotating session, or a static code inside its window). Already-present ones are
  // included so the page can say so.
  r.get('/attendance/options', requireStudent, async (req, res) => {
    const now = nowSql();
    const rows = await db.all(
      `SELECT ar.round_id AS "roundId", ar.attendance, ar.marked_at AS "markedAt", jr.name AS round, j.title, c.name AS company
       FROM application_rounds ar
       JOIN applications a ON a.id = ar.application_id AND a.student_id = ? AND a.status = 'active'
       JOIN job_rounds jr ON jr.id = ar.round_id AND jr.status = 'active'
       JOIN jobs j ON j.id = jr.job_id
       JOIN companies c ON c.id = j.company_id
       WHERE EXISTS (SELECT 1 FROM attendance_sessions s WHERE s.round_id = ar.round_id AND s.status = 'open'
                     AND (s.kind = 'dynamic' OR ((s.starts_at IS NULL OR s.starts_at <= ?) AND (s.ends_at IS NULL OR s.ends_at > ?))))
       ORDER BY c.name, jr.seq`,
      [req.user.studentId, now, now]
    );
    res.json(rows.map((x) => ({ roundId: x.roundId, label: `${x.company} - ${x.title} - ${x.round}`, present: x.attendance === 'present', markedAt: x.markedAt })));
  });

  // Student scans the rotating QR (or opens its link) and the payload lands here. There is no attempt limit:
  // a code that is wrong or old is simply refused.
  r.post('/attendance/mark', requireStudent, async (req, res) => {
    const parsed = parsePayload(req.body?.payload);
    if (!parsed) throw bad('That is not an attendance code');
    const session = await db.one("SELECT * FROM attendance_sessions WHERE id = ? AND kind = 'dynamic'", [parsed.sid]);
    if (!session) throw bad('That is not an attendance code');
    if (session.status !== 'open') throw conflict('Attendance for this round is closed');
    const check = verifyPayload(parsed, session);
    if (!check.ok) throw bad(check.reason === 'expired' ? 'That code has expired. Scan the screen again.' : 'Invalid code');
    res.json(await markPresent(session, req.user.studentId, 'qr', req.body?.roundId));
  });

  // Student types the passcode of a static code.
  r.post('/attendance/code', requireStudent, async (req, res) => {
    const code = normCode(req.body?.code);
    if (!code) throw bad('Enter the passcode');
    const session = await db.one("SELECT * FROM attendance_sessions WHERE kind = 'static' AND passcode = ?", [code]);
    if (!session) throw bad('That passcode is not valid');
    if (session.status !== 'open') throw conflict('This passcode has been turned off');
    const now = nowSql();
    if (session.starts_at && session.starts_at > now) throw conflict('Attendance has not started yet', { startsAt: session.starts_at });
    if (session.ends_at && session.ends_at <= now) throw conflict('This passcode has expired', { endsAt: session.ends_at });
    const round = await loadRound(db, session.round_id);
    if (round.status !== 'active') throw conflict('Attendance for this round is closed');
    res.json(await markPresent(session, req.user.studentId, 'code', req.body?.roundId));
  });

  // ---------- static passcode (admin only) ----------
  const staticDto = async (s) => {
    const n = await db.one("SELECT COUNT(*) AS n FROM application_rounds WHERE round_id = ? AND marked_via = 'code'", [s.round_id]);
    return { id: s.id, passcode: s.passcode, startsAt: s.starts_at, endsAt: s.ends_at, createdAt: s.opened_at, markedCount: Number(n.n) };
  };

  r.get('/rounds/:id/static-code', requireRoles(...ADMIN_ROLES), async (req, res) => {
    const s = await db.one("SELECT * FROM attendance_sessions WHERE round_id = ? AND kind = 'static' AND status = 'open'", [req.params.id]);
    res.json(s ? await staticDto(s) : null);
  });

  // Generates a new passcode (and QR) for the round. Any earlier static code for the round is turned off.
  r.post('/rounds/:id/static-code', requireRoles(...ADMIN_ROLES), async (req, res) => {
    const round = await loadRound(db, req.params.id);
    if (round.status !== 'active') throw conflict('This round is not active');
    assertNotClosed(round);
    if (round.job_status === 'draft') throw conflict('The job is still a draft. Finalise it first.');
    const startsAt = toSql(req.body?.startsAt);
    const endsAt = toSql(req.body?.endsAt);
    if (endsAt && endsAt <= nowSql()) throw bad('The end time is in the past');
    if (startsAt && endsAt && endsAt <= startsAt) throw bad('The end time must be after the start time');
    const id = uid();
    let passcode;
    await db.tx(async (t) => {
      await t.run("UPDATE attendance_sessions SET status = 'closed', closed_at = ? WHERE round_id = ? AND kind = 'static' AND status = 'open'", [nowSql(), round.id]);
      for (let attempt = 0; ; attempt++) {
        passcode = newPasscode();
        const taken = await t.one('SELECT id FROM attendance_sessions WHERE passcode = ?', [passcode]);
        if (!taken) break;
        if (attempt > 20) throw new ApiError(500, 'Could not generate a passcode');
      }
      await t.run(
        `INSERT INTO attendance_sessions (id, round_id, secret, status, opened_by, opened_at, kind, passcode, starts_at, ends_at)
         VALUES (?,?,?,'open',?,?,'static',?,?,?)`,
        [id, round.id, crypto.randomBytes(32).toString('hex'), req.user.id, nowSql(), passcode, startsAt, endsAt]
      );
      await audit(t, req.user, 'attendance.static_create', 'round', round.id, { sessionId: id, startsAt, endsAt });
    });
    res.status(201).json(await staticDto(await db.one('SELECT * FROM attendance_sessions WHERE id = ?', [id])));
  });

  // Manual override with a reason, always audited.
  r.post('/rounds/:id/attendance', staff, async (req, res) => {
    const round = await loadRound(db, req.params.id);
    await assertCanRun(req.user, round.id);
    if (round.status !== 'active') throw conflict('This round is not active');
    assertNotLocked(req.user, round);
    const { studentId, attendance } = req.body || {};
    if (!['present', 'absent', 'pending'].includes(attendance)) throw bad('attendance must be present, absent or pending');
    const note = requiredStr(req.body?.note, 'A reason', 255);
    if (note.length < 3) throw bad('Give a short reason');
    const row = await db.one(
      `SELECT ar.id FROM application_rounds ar JOIN applications a ON a.id = ar.application_id
       WHERE ar.round_id = ? AND a.student_id = ? AND a.status = 'active'`,
      [round.id, studentId]
    );
    if (!row) throw notFound('That student is not on this round');
    await db.tx(async (t) => {
      await t.run(
        'UPDATE application_rounds SET attendance = ?, marked_at = ?, marked_via = ?, marked_by = ?, note = ? WHERE id = ?',
        [attendance, attendance === 'pending' ? null : nowSql(), attendance === 'pending' ? null : 'manual', req.user.id, note, row.id]
      );
      await audit(t, req.user, 'attendance.manual', 'round', round.id, { studentId, attendance, note });
      // Penalties are proposed when attendance is closed, not while it is being marked. Once it is closed (and never
      // reopened), an admin's correction still counts; a correction only ever cancels a proposal after a reopen.
      if (round.attendance_closed_at) await flagAbsences(t, round, req.user, { create: !round.attendance_reopened });
    });
    res.json({ ok: true });
  });

  // After the session closes: everyone still pending becomes absent.
  r.post('/rounds/:id/attendance/mark-remaining-absent', staff, async (req, res) => {
    const round = await loadRound(db, req.params.id);
    await assertCanRun(req.user, round.id);
    if (round.status !== 'active') throw conflict('This round is not active');
    assertNotLocked(req.user, round);
    let n = 0;
    await db.tx(async (t) => {
      const ids = await t.all(
        `SELECT ar.id FROM application_rounds ar JOIN applications a ON a.id = ar.application_id
         WHERE ar.round_id = ? AND ar.attendance = 'pending' AND a.status = 'active'`,
        [round.id]
      );
      for (const x of ids) {
        await t.run(
          "UPDATE application_rounds SET attendance = 'absent', marked_at = ?, marked_via = 'manual', marked_by = ?, note = 'Not present at close' WHERE id = ?",
          [nowSql(), req.user.id, x.id]
        );
      }
      n = ids.length;
      await audit(t, req.user, 'attendance.mark_remaining_absent', 'round', round.id, { count: n });
      if (round.attendance_closed_at) await flagAbsences(t, round, req.user, { create: !round.attendance_reopened });
    });
    res.json({ marked: n });
  });

  // ---------- close, schedule the close, reopen ----------
  // Close attendance for good: stops every code, marks everyone still pending absent and proposes the penalties.
  r.post('/rounds/:id/attendance/close', staff, async (req, res) => {
    const round = await loadRound(db, req.params.id);
    await assertCanRun(req.user, round.id);
    if (round.status !== 'active') throw conflict('This round is not active');
    if (round.attendance_closed_at) throw conflict('Attendance is already closed');
    const open = await db.all("SELECT kind FROM attendance_sessions WHERE round_id = ? AND status = 'open'", [round.id]);
    if (open.some((s) => s.kind === 'static') && !ADMIN_ROLES.includes(req.user.role)) {
      throw new ApiError(403, 'Only an admin can close a round that has a static code switched on');
    }
    let out;
    await db.tx(async (t) => { out = await closeAttendance(t, round, req.user); });
    res.json({ ok: true, ...out });
  });

  // Set (or clear, with at = null) the time attendance closes by itself.
  r.post('/rounds/:id/attendance/schedule-close', staff, async (req, res) => {
    const round = await loadRound(db, req.params.id);
    await assertCanRun(req.user, round.id);
    if (round.status !== 'active') throw conflict('This round is not active');
    assertNotClosed(round);
    const at = req.body?.at ? toSql(req.body.at) : null;
    if (req.body?.at && !at) throw bad('That is not a valid date and time');
    if (at && at <= nowSql()) throw bad('The closing time is in the past');
    await db.tx(async (t) => {
      await t.run('UPDATE job_rounds SET attendance_close_at = ? WHERE id = ?', [at, round.id]);
      await audit(t, req.user, at ? 'attendance.schedule_close' : 'attendance.unschedule_close', 'round', round.id, { at });
    });
    res.json({ ok: true, closeAt: at });
  });

  // Only an admin reopens. Nobody is penalised for marks made after a reopen.
  r.post('/rounds/:id/attendance/reopen', requireRoles(...ADMIN_ROLES), async (req, res) => {
    const round = await loadRound(db, req.params.id);
    if (round.status !== 'active') throw conflict('This round is already finalised');
    if (!round.attendance_closed_at) throw conflict('Attendance is not closed');
    await db.tx(async (t) => {
      await t.run('UPDATE job_rounds SET attendance_closed_at = NULL, attendance_close_at = NULL, attendance_reopened = 1 WHERE id = ?', [round.id]);
      await audit(t, req.user, 'attendance.reopen', 'round', round.id);
    });
    res.json({ ok: true });
  });

  // ---------- shortlist: preview then confirm ----------
  r.post('/rounds/:id/shortlist/preview', requireRoles(...ADMIN_ROLES), upload.single('file'), async (req, res) => {
    const round = await loadRound(db, req.params.id);
    // A finished round can still be previewed, to correct its shortlist.
    if (!['active', 'done'].includes(round.status)) throw conflict('This round has not started');
    if (!req.file) throw bad('Attach a CSV or Excel file in the "file" field');
    let parsed;
    try {
      parsed = parseShortlist(toCsvBuffer(req.file.buffer, req.file.originalname));
    } catch (e) {
      throw bad(`Could not read the file: ${e.message}`);
    }
    if (!parsed.rows.length) throw bad('The file has no usable rows');
    if (parsed.rows.length > 5000) throw bad('Too many rows');

    const rows = await db.all(PARTICIPANTS_SQL, [round.id]);
    const participants = rows
      .filter((p) => (round.status === 'done' ? ['active', 'rejected', 'selected'] : ['active']).includes(p.app_status))
      .map((p) => ({ studentId: p.student_id, rollNo: p.roll_number, email: p.email, name: p.name, attendance: p.attendance }));
    const everyone = await db.all(
      'SELECT id AS "studentId", roll_number AS "rollNo", email, name FROM students WHERE purged_at IS NULL'
    );
    const matched = matchRows(parsed.rows, participants, everyone).map((m) => ({
      ...m,
      student: m.student && { studentId: m.student.studentId, rollNo: m.student.rollNo, name: m.student.name, attendance: m.student.attendance },
      candidates: m.candidates.map((c) => ({ studentId: c.studentId, rollNo: c.rollNo, name: c.name, attendance: c.attendance })),
    }));
    const summary = {
      matched: matched.filter((m) => m.status === 'matched').length,
      ambiguous: matched.filter((m) => m.status === 'ambiguous').length,
      notFound: matched.filter((m) => m.status === 'not_found').length,
      notInRound: matched.filter((m) => m.status === 'not_in_round').length,
      duplicate: matched.filter((m) => m.status === 'duplicate').length,
      absentButShortlisted: matched.filter((m) => m.status === 'matched' && m.student.attendance !== 'present').length,
      participants: participants.length,
    };
    res.json({ columns: parsed.columns, rows: matched, summary });
  });

  r.post('/rounds/:id/shortlist/confirm', requireRoles(...ADMIN_ROLES), async (req, res) => {
    const ids = req.body?.studentIds;
    // "No selection": nobody is shortlisted, everyone is rejected and the whole process ends.
    const none = req.body?.noSelection === true;
    if (none && Array.isArray(ids) && ids.length) throw bad('Either choose students or close the process with no selection, not both');
    if (!none && (!Array.isArray(ids) || ids.length === 0)) throw bad('Select at least one student to shortlist');
    const comment = none ? String(req.body?.comment || '').trim().slice(0, 500) : '';
    const wanted = new Set((ids || []).map(String));
    let summary;
    await db.tx(async (t) => {
      // Lock the job before reading participants, so applications cannot arrive mid-shortlist.
      await t.one('SELECT id FROM jobs WHERE id=(SELECT job_id FROM job_rounds WHERE id=?) FOR UPDATE',[req.params.id]);
      const round = await t.one('SELECT * FROM job_rounds WHERE id = ? FOR UPDATE', [req.params.id]);
      if (!round) throw notFound('Round not found');
      if (round.status !== 'active') throw conflict('This round is already finalised');
      const job = await t.one(
        'SELECT j.id, j.title, c.name AS company FROM jobs j JOIN companies c ON c.id = j.company_id WHERE j.id = ?',
        [round.job_id]
      );
      const parts = await t.all(
        `SELECT ar.id AS ar_id, a.id AS application_id, s.id AS student_id
         FROM application_rounds ar JOIN applications a ON a.id = ar.application_id JOIN students s ON s.id = a.student_id
         WHERE ar.round_id = ? AND a.status = 'active'`,
        [round.id]
      );
      const known = new Set(parts.map((p) => String(p.student_id)));
      const stray = [...wanted].filter((id) => !known.has(id));
      if (stray.length) throw bad('Some selected students are not active participants of this round');

      const next = none ? null : await t.one('SELECT * FROM job_rounds WHERE job_id = ? AND seq = ?', [round.job_id, round.seq + 1]);
      let shortlisted = 0;
      for (const p of parts) {
        if (wanted.has(String(p.student_id))) {
          shortlisted++;
          await t.run("UPDATE application_rounds SET outcome = 'shortlisted' WHERE id = ?", [p.ar_id]);
          if (next) {
            await t.run(
              `INSERT INTO application_rounds (id, application_id, round_id, attendance, outcome) VALUES (?,?,?,'pending','pending')`,
              [uid(), p.application_id, next.id]
            );
            await t.run('UPDATE applications SET current_round_seq = ? WHERE id = ?', [next.seq, p.application_id]);
            await queueNotification(
              t, p.student_id, `Shortlisted: ${job.company} - ${job.title}`,
              `You have been shortlisted from "${round.name}" and are in "${next.name}".` +
                (next.scheduled_at ? ` Scheduled: ${fmtIst(next.scheduled_at)}.` : '') + (next.venue ? ` Venue: ${next.venue}.` : '')
            );
          } else {
            await t.run("UPDATE applications SET status = 'selected' WHERE id = ?", [p.application_id]);
            await queueNotification(
              t, p.student_id, `Selected: ${job.company} - ${job.title}`,
              'You cleared every round. The placement cell will share the offer details with you.'
            );
          }
        } else {
          await t.run("UPDATE application_rounds SET outcome = 'rejected' WHERE id = ?", [p.ar_id]);
          await t.run("UPDATE applications SET status = 'rejected' WHERE id = ?", [p.application_id]);
          await queueNotification(
            t, p.student_id, `Update: ${job.company} - ${job.title}`,
            none
              ? `The process for this job has ended and nobody was shortlisted after "${round.name}". Thank you for taking part.${comment ? ` Note from the placement cell: ${comment}` : ''}`
              : `You were not shortlisted after "${round.name}". Thank you for taking part.`
          );
        }
      }
      // Ending the process also tells everyone else who applied to this job (rejected earlier, withdrawn, and so on).
      if (none) {
        const inRound = new Set(parts.map((p) => String(p.application_id)));
        const others = (await t.all('SELECT id, student_id FROM applications WHERE job_id = ?', [round.job_id])).filter((a) => !inRound.has(String(a.id)));
        for (const a of others) {
          await queueNotification(
            t, a.student_id, `Update: ${job.company} - ${job.title}`,
            `The process for this job has ended and nobody was selected. Thank you for applying.${comment ? ` Note from the placement cell: ${comment}` : ''}`
          );
        }
      }
      // Confirming a shortlist also closes attendance, so absences are looked at. Students still pending stay pending.
      if (!round.attendance_closed_at) await closeAttendance(t, round, req.user, { markPending: false });
      await t.run("UPDATE job_rounds SET status = 'done' WHERE id = ?", [round.id]);
      if (next) await t.run("UPDATE job_rounds SET status = 'active' WHERE id = ?", [next.id]);
      if (round.seq === 1 || none) await t.run("UPDATE jobs SET status = 'closed' WHERE id = ? AND status = 'open'", [job.id]);
      if (none) await t.run("UPDATE job_rounds SET status = 'done' WHERE job_id = ? AND seq > ?", [round.job_id, round.seq]);
      await audit(t, req.user, none ? 'round.no_selection' : 'round.finalise', 'round', round.id, { shortlisted, rejected: parts.length - shortlisted, ...(comment ? { comment } : {}) });
      summary = { shortlisted, rejected: parts.length - shortlisted, nextRound: next ? next.name : null, processClosed: none };
    });

    res.json(summary);
  });

  // Correct the shortlist of a round that was already finalised. `studentIds` is the full list who should be
  // shortlisted now. Students added move into the next round (or become selected after the last one); students
  // removed are rejected. A removal is refused when it would undo real work: the student has already been marked
  // in the next round, or holds an offer.
  r.post('/rounds/:id/shortlist/update', requireRoles(...ADMIN_ROLES), async (req, res) => {
    const ids = req.body?.studentIds;
    if (!Array.isArray(ids)) throw bad('Send the list of students who should be shortlisted');
    const wanted = new Set(ids.map(String));
    let summary;
    await db.tx(async (t) => {
      const round = await t.one(`SELECT * FROM job_rounds WHERE id = ?${t.forUpdate}`, [req.params.id]);
      if (!round) throw notFound('Round not found');
      if (round.status !== 'done') throw conflict('This round is not finalised yet. Use Confirm shortlist instead.');
      const job = await t.one('SELECT j.id, j.title, c.name AS company FROM jobs j JOIN companies c ON c.id = j.company_id WHERE j.id = ?', [round.job_id]);
      const next = await t.one('SELECT * FROM job_rounds WHERE job_id = ? AND seq = ?', [round.job_id, round.seq + 1]);
      if (next && next.status === 'done') throw conflict('The next round is already finalised, so this shortlist can no longer change.');
      const parts = await t.all(
        `SELECT ar.id AS ar_id, ar.outcome, a.id AS application_id, a.status AS app_status, s.id AS student_id, s.roll_number, s.name
         FROM application_rounds ar JOIN applications a ON a.id = ar.application_id JOIN students s ON s.id = a.student_id
         WHERE ar.round_id = ? AND a.status <> 'withdrawn'`,
        [round.id]
      );
      const known = new Set(parts.map((p) => String(p.student_id)));
      if ([...wanted].some((id) => !known.has(id))) throw bad('Some selected students are not participants of this round');

      const added = []; const removed = []; const blocked = [];
      for (const p of parts) {
        const isIn = wanted.has(String(p.student_id));
        const wasIn = p.outcome === 'shortlisted';
        const label = `${p.roll_number} ${p.name}`;
        if (isIn && !wasIn) {
          if (p.app_status !== 'rejected') { blocked.push(`${label}: cannot be added (application is ${p.app_status})`); continue; }
          await t.run("UPDATE application_rounds SET outcome = 'shortlisted' WHERE id = ?", [p.ar_id]);
          if (next) {
            const has = await t.one('SELECT id FROM application_rounds WHERE application_id = ? AND round_id = ?', [p.application_id, next.id]);
            if (!has) await t.run("INSERT INTO application_rounds (id, application_id, round_id, attendance, outcome) VALUES (?,?,?,'pending','pending')", [uid(), p.application_id, next.id]);
            await t.run("UPDATE applications SET status = 'active', current_round_seq = ? WHERE id = ?", [next.seq, p.application_id]);
            await queueNotification(t, p.student_id, `Shortlisted: ${job.company} - ${job.title}`,
              `The shortlist for "${round.name}" was corrected and you are now in "${next.name}".` +
              (next.scheduled_at ? ` Scheduled: ${fmtIst(next.scheduled_at)}.` : '') + (next.venue ? ` Venue: ${next.venue}.` : ''));
          } else {
            await t.run("UPDATE applications SET status = 'selected' WHERE id = ?", [p.application_id]);
            await queueNotification(t, p.student_id, `Selected: ${job.company} - ${job.title}`, 'The shortlist was corrected and you are now selected. The placement cell will share the offer details with you.');
          }
          added.push(label);
        } else if (!isIn && wasIn) {
          if (['offered', 'placed'].includes(p.app_status)) { blocked.push(`${label}: has an offer. Rescind it first`); continue; }
          if (next) {
            const nar = await t.one('SELECT id, attendance, outcome FROM application_rounds WHERE application_id = ? AND round_id = ?', [p.application_id, next.id]);
            if (nar && (nar.attendance !== 'pending' || nar.outcome !== 'pending')) { blocked.push(`${label}: already marked in "${next.name}"`); continue; }
            if (nar) await t.run('DELETE FROM application_rounds WHERE id = ?', [nar.id]);
          }
          await t.run("UPDATE application_rounds SET outcome = 'rejected' WHERE id = ?", [p.ar_id]);
          await t.run("UPDATE applications SET status = 'rejected', current_round_seq = ? WHERE id = ?", [round.seq, p.application_id]);
          await queueNotification(t, p.student_id, `Update: ${job.company} - ${job.title}`,
            `The shortlist for "${round.name}" was corrected and you are no longer on it. Thank you for taking part.`);
          removed.push(label);
        }
      }
      if (blocked.length) throw conflict(`Nothing was changed. ${blocked.join('; ')}.`);
      await audit(t, req.user, 'round.shortlist_update', 'round', round.id, { added, removed });
      summary = { added: added.length, removed: removed.length, shortlisted: wanted.size };
    });

    res.json(summary);
  });

  return r;
}
