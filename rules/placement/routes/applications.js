import { Router } from 'express';
import { ApiError, bad, conflict, notFound } from '../http.js';
import { uid, nowSql } from '../util.js';
import { audit } from '../audit.js';
import { applyBlockers } from '../services/eligibility.js';
import { ADMIN_ROLES, requireRoles } from '../auth.js';
import { loadPenaltyIndex } from '../services/penalties.js';
import { requiredStr } from '../http.js';

// Checks a student's answers to a job's extra questions and returns what to store: the question text with the answer.
async function checkAnswers(db, questions, given, enforce, studentId) {
  const out = [];
  for (const q of questions) {
    let v = given?.[q.id];
    if (q.kind === 'file') {
      // The student uploaded the file first; the answer is the id of that upload.
      const f = v ? await db.one('SELECT id, file_name FROM placement_answer_files WHERE id = ? AND job_id = ? AND student_id = ?', [String(v), q.job_id, studentId]) : null;
      if (v && !f) throw bad(`Upload the file again for "${q.label}"`);
      if (!f && q.required && enforce) throw bad(`Please attach a file: ${q.label}`);
      if (f) out.push({ questionId: q.id, question: q.label, answer: f.file_name, fileId: f.id });
      continue;
    }
    const options = q.options ? JSON.parse(q.options) : [];
    if (q.kind === 'multi') {
      const list = Array.isArray(v) ? v.map(String) : [];
      if (list.some((x) => !options.includes(x))) throw bad(`Pick only from the listed options for "${q.label}"`);
      v = list.join(', ');
    } else {
      v = String(v ?? '').trim();
      if (q.kind === 'choice' && v && !options.includes(v)) throw bad(`Pick one of the listed options for "${q.label}"`);
      if (v.length > 1000) throw bad(`"${q.label}" is too long`);
    }
    if (!v && q.required && enforce) throw bad(`Please answer: ${q.label}`);
    if (v) out.push({ questionId: q.id, question: q.label, answer: v });
  }
  return out.length ? JSON.stringify(out) : null;
}

// A student may withdraw only while applications are still open for the job.
function studentMayWithdraw(j) {
  return j.job_status === 'open' && (!j.apply_deadline || j.apply_deadline >= nowSql());
}

export function applicationRoutes(db) {
  const r = Router();

  // Student applies; an admin may apply on a student's behalf by passing studentId.
  r.post('/jobs/:jobId/apply', async (req, res) => {
    // Admins may apply on a student's behalf by passing studentId. Everyone else applies as themselves.
    const onBehalf = ADMIN_ROLES.includes(req.user.role) && req.body?.studentId;
    const studentId = onBehalf ? Number(req.body.studentId) : req.user.studentId;
    if (!studentId) throw bad('studentId is required');

    let appId = uid();
    await db.tx(async (t) => {
      const student = await t.one(`SELECT * FROM students WHERE id = ?${t.forUpdate}`, [studentId]);
      if (!student) throw notFound('Student not found');
      const job = await t.one('SELECT j.*, cy.name AS cycle_name FROM jobs j LEFT JOIN placement_cycles cy ON cy.id = j.cycle_id WHERE j.id = ? FOR SHARE OF j', [req.params.jobId]);
      if (!job) throw notFound('Job not found');
      const blockers = applyBlockers(student, job);
      if (!blockers.length) blockers.push(...(await loadPenaltyIndex(t, job, student.id))(student.id));
      if (blockers.length) throw new ApiError(422, blockers[0], { reasons: blockers });

      const resumeId = req.body?.resumeId;
      if (!resumeId) throw bad('Choose a resume');
      const resume = await t.one('SELECT * FROM resumes WHERE id = ? AND student_id = ? AND deleted_at IS NULL', [
        resumeId, student.id,
      ]);
      if (!resume) throw bad('That resume was not found');

      const round1 = await t.one('SELECT id FROM job_rounds WHERE job_id = ? AND seq = 1', [job.id]);
      if (!round1) throw conflict('This job has no rounds yet');
      const questions = await t.all('SELECT * FROM placement_job_questions WHERE job_id = ? ORDER BY seq', [job.id]);
      const answers = await checkAnswers(t, questions, req.body?.answers, !onBehalf, student.id);
      // A student who withdrew by themselves may apply again while applications are still open.
      const prev = await t.one('SELECT id, status, withdrawn_by_student FROM applications WHERE job_id = ? AND student_id = ?', [job.id, student.id]);
      if (prev) {
        if (prev.status !== 'withdrawn') throw conflict('You have already applied to this job');
        if (!prev.withdrawn_by_student) throw conflict('Your application was withdrawn by the placement cell. Please contact them to apply again.');
        await t.run('DELETE FROM application_rounds WHERE application_id = ?', [prev.id]);
        await t.run(
          `UPDATE applications SET status = 'active', current_round_seq = 1, resume_id = ?, applied_by = ?, applied_at = ?,
                  withdraw_comment = NULL, withdrawn_at = NULL, withdrawn_by_student = 0, answers = ? WHERE id = ?`,
          [resume.id, req.user.id, nowSql(), answers, prev.id]
        );
        await t.run(
          `INSERT INTO application_rounds (id, application_id, round_id, attendance, outcome) VALUES (?,?,?,'pending','pending')`,
          [uid(), prev.id, round1.id]
        );
        await audit(t, req.user, 'application.reapply', 'application', prev.id, { jobId: job.id, studentId: student.id });
        appId = prev.id;
        return;
      }
      try {
        await t.run(
          `INSERT INTO applications (id, job_id, student_id, resume_id, status, current_round_seq, applied_by, applied_at, answers)
           VALUES (?,?,?,?,'active',1,?,?,?)`,
          [appId, job.id, student.id, resume.id, req.user.id, nowSql(), answers]
        );
      } catch (e) {
        if (e.code === 'DUP') throw conflict('You have already applied to this job');
        throw e;
      }
      await t.run(
        `INSERT INTO application_rounds (id, application_id, round_id, attendance, outcome) VALUES (?,?,?,'pending','pending')`,
        [uid(), appId, round1.id]
      );
      await audit(t, req.user, onBehalf ? 'application.create_for_student' : 'application.create',
        'application', appId, { jobId: job.id, studentId: student.id });
    });
    res.status(201).json({ id: appId });
  });

  r.get('/applications/mine', async (req, res) => {
    if (!req.user.studentId) throw notFound();
    const apps = await db.all(
      `SELECT a.id, a.status, a.current_round_seq, a.applied_at, a.job_id, a.withdraw_comment, j.title, j.ctc_text, j.status AS job_status, j.apply_deadline, c.name AS company
       FROM applications a JOIN jobs j ON j.id = a.job_id JOIN companies c ON c.id = j.company_id
       WHERE a.student_id = ? ORDER BY a.applied_at DESC`,
      [req.user.studentId]
    );
    const rounds = await db.all(
      `SELECT jr.id, jr.job_id, jr.seq, jr.name, jr.kind, jr.scheduled_at, jr.venue, jr.status,
              ar.application_id, ar.attendance, ar.outcome, ar.marked_at,
              (SELECT s.id FROM attendance_sessions s WHERE s.round_id = jr.id AND s.status = 'open'
                 AND (s.kind = 'dynamic' OR ((s.starts_at IS NULL OR s.starts_at <= ?) AND (s.ends_at IS NULL OR s.ends_at > ?))) LIMIT 1) AS open_session
       FROM application_rounds ar
       JOIN applications a ON a.id = ar.application_id
       JOIN job_rounds jr ON jr.id = ar.round_id
       WHERE a.student_id = ? ORDER BY jr.seq`,
      [nowSql(), nowSql(), req.user.studentId]
    );
    // Rounds the student has not reached yet are shown (greyed out) so the whole path is visible.
    const allRounds = apps.length
      ? await db.all(
          `SELECT id, job_id, seq, name, kind, scheduled_at, venue FROM job_rounds
           WHERE job_id IN (${apps.map(() => '?').join(',')}) ORDER BY seq`,
          apps.map((a) => a.job_id)
        )
      : [];
    res.json(
      apps.map((a) => ({
        id: a.id,
        withdrawComment: a.withdraw_comment,
        applyDeadline: a.apply_deadline,
        canWithdraw: a.status === 'active' && studentMayWithdraw(a),
        jobId: a.job_id,
        title: a.title,
        company: a.company,
        ctcText: a.ctc_text,
        status: a.status,
        appliedAt: a.applied_at,
        rounds: allRounds
          .filter((x) => x.job_id === a.job_id)
          .map((x) => {
            const mine = rounds.find((y) => y.id === x.id && y.application_id === a.id);
            return {
              id: x.id,
              seq: x.seq,
              name: x.name,
              kind: x.kind,
              scheduledAt: x.scheduled_at,
              venue: x.venue,
              reached: !!mine,
              attendance: mine?.attendance || null,
              outcome: mine?.outcome || null,
              attendanceOpen: !!(mine && mine.open_session && mine.attendance === 'pending' && a.status === 'active'),
            };
          }),
      }))
    );
  });

  r.post('/applications/:id/withdraw', async (req, res) => {
    await db.tx(async (t) => {
      const owner=await t.one('SELECT student_id,job_id FROM applications WHERE id=?',[req.params.id]);
      if(!owner)throw notFound('Application not found');
      if(!ADMIN_ROLES.includes(req.user.role) && owner.student_id!==req.user.studentId)throw new ApiError(403,'You can only withdraw your own application');
      const job=await t.one('SELECT status AS job_status, apply_deadline FROM jobs WHERE id=? FOR SHARE',[owner.job_id]);
      const a = await t.one('SELECT * FROM applications WHERE id = ? FOR UPDATE', [req.params.id]);
      if (!a) throw notFound('Application not found');
      if (!['active', 'selected'].includes(a.status)) {
        throw conflict(a.status === 'offered' ? 'Decline the offer first' : `Cannot withdraw an application that is ${a.status}`);
      }
      const isAdmin = ADMIN_ROLES.includes(req.user.role);
      let comment;
      if (isAdmin) {
        comment = requiredStr(req.body?.comment, 'A comment', 500);
        if (comment.length < 3) throw bad('Add a short comment');
      } else {
        if (!req.user.studentId || a.student_id !== req.user.studentId) throw new ApiError(403, 'You can only withdraw your own application');
        if (a.status !== 'active') throw conflict('Only an active application can be withdrawn');
        const j = job;
        if (!j || !studentMayWithdraw(j)) throw conflict('The apply deadline has passed. Please contact the placement cell to withdraw.');
        comment = String(req.body?.comment || '').trim().slice(0, 500) || 'Withdrawn by the student';
      }
      await t.run("UPDATE applications SET status = 'withdrawn', withdraw_comment = ?, withdrawn_at = ?, withdrawn_by_student = ? WHERE id = ?", [comment, nowSql(), isAdmin ? 0 : 1, a.id]);
      await audit(t, req.user, 'application.withdraw', 'application', a.id, { comment, by: isAdmin ? 'admin' : 'student' });
    });
    res.json({ ok: true });
  });

  return r;
}
