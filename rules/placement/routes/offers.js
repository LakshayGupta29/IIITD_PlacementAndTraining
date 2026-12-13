import { Router } from 'express';
import { ApiError, bad, conflict, notFound, str } from '../http.js';
import { uid, nowSql } from '../util.js';
import { audit } from '../audit.js';
import { queueNotification } from '../notify.js';
import { ADMIN_ROLES, STAFF_ROLES, requireRoles, requireStudent } from '../auth.js';
import { cycleScope } from '../services/cycles.js';

const OFFER_SELECT = `
  SELECT o.*, j.title, c.name AS company, s.roll_number, s.name AS student_name
  FROM offers o
  JOIN jobs j ON j.id = o.job_id JOIN companies c ON c.id = j.company_id
  JOIN students s ON s.id = o.student_id`;

const dto = (o) => ({
  id: o.id,
  applicationId: o.application_id,
  studentId: o.student_id,
  studentName: o.student_name,
  rollNo: o.roll_number,
  jobId: o.job_id,
  title: o.title,
  company: o.company,
  ctcText: o.ctc_text,
  note: o.note,
  status: o.status,
  createdAt: o.created_at,
  respondedAt: o.responded_at,
});

export function offerRoutes(db, mailer) {
  const r = Router();

  r.get('/mine', requireStudent, async (req, res) => {
    const rows = await db.all(`${OFFER_SELECT} WHERE o.student_id = ? ORDER BY o.created_at DESC`, [req.user.studentId]);
    res.json(rows.map(dto));
  });

  r.get('/', requireRoles(...ADMIN_ROLES), async (req, res) => {
    const sc = await cycleScope(db, req.query);
    const rows = await db.all(`${OFFER_SELECT} WHERE 1 = 1${sc.jobSql} ORDER BY o.created_at DESC LIMIT 1000`, sc.jobArgs);
    res.json(rows.map(dto));
  });

  // Admin records an offer for a student who has cleared every round.
  r.post('/', requireRoles(...ADMIN_ROLES), async (req, res) => {
    const applicationId = req.body?.applicationId;
    if (!applicationId) throw bad('applicationId is required');
    const id = uid();
    await db.tx(async (t) => {
      // Serialize decisions for a student before locking individual rows.
      await t.one('SELECT id FROM students WHERE id=(SELECT student_id FROM applications WHERE id=?) FOR UPDATE', [applicationId]);
      const a = await t.one(`SELECT * FROM applications WHERE id = ?${t.forUpdate}`, [applicationId]);
      if (!a) throw notFound('Application not found');
      if (a.status !== 'selected') throw conflict('Only students who cleared every round can receive an offer');
      const s = await t.one('SELECT id, placed_at FROM students WHERE id = ?', [a.student_id]);
      if (s.placed_at) throw conflict('This student has already accepted an offer');
      const job = await t.one('SELECT j.title, j.ctc_text, c.name AS company FROM jobs j JOIN companies c ON c.id = j.company_id WHERE j.id = ?', [a.job_id]);
      const ctc = str(req.body?.ctcText, 100) || job.ctc_text;
      await t.run(
        `INSERT INTO offers (id, application_id, student_id, job_id, ctc_text, note, status, created_by, created_at)
         VALUES (?,?,?,?,?,?,'pending',?,?)`,
        [id, a.id, a.student_id, a.job_id, ctc, str(req.body?.note, 500), req.user.id, nowSql()]
      );
      await t.run("UPDATE applications SET status = 'offered' WHERE id = ?", [a.id]);
      await queueNotification(
        t, s.id, `Offer: ${job.company} - ${job.title}`,
        `You have an offer from ${job.company} for ${job.title}${ctc ? ` (${ctc})` : ''}. Sign in to accept or decline.\n` +
          'Note: accepting an offer ends your participation in placements and withdraws your other applications.'
      );
      await audit(t, req.user, 'offer.create', 'offer', id, { applicationId: a.id });
    });

    res.status(201).json(dto(await db.one(`${OFFER_SELECT} WHERE o.id = ?`, [id])));
  });

  // Accepting is final for the student: they become ineligible for further placement, their other
  // applications are withdrawn and their other pending offers are rescinded. One transaction.
  r.post('/:id/accept', requireStudent, async (req, res) => {
    const studentId = req.user.studentId;
    await db.tx(async (t) => {
      // Serialize decisions for a student before locking individual rows.
      await t.one('SELECT id FROM students WHERE id=? FOR UPDATE', [req.user.studentId]);
      const o = await t.one(`SELECT * FROM offers WHERE id = ? AND student_id = ?${t.forUpdate}`, [req.params.id, studentId]);
      if (!o) throw notFound('Offer not found');
      if (o.status !== 'pending') throw conflict(`This offer is already ${o.status}`);
      const now = nowSql();
      try {
        await t.run("UPDATE offers SET status = 'accepted', accepted_key = 1, responded_at = ? WHERE id = ?", [now, o.id]);
      } catch (e) {
        if (e.code === 'DUP') throw conflict('You have already accepted another offer');
        throw e;
      }
      await t.run(
        "UPDATE offers SET status = 'rescinded', responded_at = ? WHERE student_id = ? AND status = 'pending' AND id <> ?",
        [now, studentId, o.id]
      );
      await t.run("UPDATE applications SET status = 'placed' WHERE id = ?", [o.application_id]);
      await t.run(
        "UPDATE applications SET status = 'withdrawn' WHERE student_id = ? AND id <> ? AND status IN ('active','selected','offered')",
        [studentId, o.application_id]
      );
      await t.run(
        "UPDATE students SET eligible_for_placement = 0, ineligibility_reason = 'Other', ineligibility_comment = 'Accepted an offer', placed_at = ? WHERE id = ?",
        [now, studentId]
      );
      await audit(t, req.user, 'offer.accept', 'offer', o.id, { studentId });
    });
    res.json({ ok: true });
  });

  r.post('/:id/decline', requireStudent, async (req, res) => {
    await db.tx(async (t) => {
      // Serialize decisions for a student before locking individual rows.
      await t.one('SELECT id FROM students WHERE id=? FOR UPDATE', [req.user.studentId]);
      const o = await t.one(`SELECT * FROM offers WHERE id = ? AND student_id = ?${t.forUpdate}`, [req.params.id, req.user.studentId]);
      if (!o) throw notFound('Offer not found');
      if (o.status !== 'pending') throw conflict(`This offer is already ${o.status}`);
      await t.run("UPDATE offers SET status = 'declined', responded_at = ? WHERE id = ?", [nowSql(), o.id]);
      await t.run("UPDATE applications SET status = 'selected' WHERE id = ? AND status = 'offered'", [o.application_id]);
      await audit(t, req.user, 'offer.decline', 'offer', o.id);
    });
    res.json({ ok: true });
  });

  // Admin withdraws an offer. If it was already accepted, the student becomes eligible again.
  r.post('/:id/rescind', requireRoles(...ADMIN_ROLES), async (req, res) => {
    await db.tx(async (t) => {
      // Serialize decisions for a student before locking individual rows.
      await t.one('SELECT id FROM students WHERE id=(SELECT student_id FROM offers WHERE id=?) FOR UPDATE', [req.params.id]);
      const o = await t.one(`SELECT * FROM offers WHERE id = ?${t.forUpdate}`, [req.params.id]);
      if (!o) throw notFound('Offer not found');
      if (!['pending', 'accepted'].includes(o.status)) throw conflict(`This offer is already ${o.status}`);
      await t.run("UPDATE offers SET status = 'rescinded', accepted_key = NULL, responded_at = ? WHERE id = ?", [nowSql(), o.id]);
      await t.run("UPDATE applications SET status = 'selected' WHERE id = ? AND status IN ('offered','placed')", [o.application_id]);
      if (o.status === 'accepted') {
        await t.run('UPDATE students SET placed_at = NULL WHERE id = ?', [o.student_id]);
        await t.run(
          "UPDATE students SET eligible_for_placement = 1, ineligibility_reason = NULL, ineligibility_comment = NULL WHERE id = ? AND ineligibility_comment = 'Accepted an offer' AND banned = 0",
          [o.student_id]
        );
      }
      await audit(t, req.user, 'offer.rescind', 'offer', o.id, { wasAccepted: o.status === 'accepted' });
    });
    res.json({ ok: true });
  });

  return r;
}
