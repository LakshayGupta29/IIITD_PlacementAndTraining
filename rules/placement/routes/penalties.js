import { Router } from 'express';
import { ApiError, bad, conflict, notFound, requiredStr, str } from '../http.js';
import { ADMIN_ROLES, requireRoles, requireStudent } from '../auth.js';
import { audit } from '../audit.js';
import { RULES, RULE_BY_CODE, ESCALATION, consequenceText, currentCycle } from '../services/penaltyRules.js';
import { addEvent, closeCase, confirmCase, createCase } from '../services/penalties.js';
import { placeholders } from '../util.js';

const SELECT = `SELECT p.*, s.roll_number, s.name AS student_name, s.email AS student_email, j.title AS job_title, c.name AS company
  FROM penalty_cases p JOIN students s ON s.id = p.student_id
  LEFT JOIN jobs j ON j.id = p.job_id LEFT JOIN companies c ON c.id = j.company_id`;

const dto = (p, withStudent) => ({
  id: p.id,
  ...(withStudent ? { student: { id: p.student_id, rollNo: p.roll_number, name: p.student_name, email: p.student_email } } : {}),
  ruleCode: p.rule_code,
  title: p.title,
  blocks: p.blocks,
  scope: p.scope,
  flags: String(p.flags || '').split(',').filter(Boolean),
  debarTotal: p.debar_total,
  debarUsed: p.debar_used,
  status: p.status,
  source: p.source,
  reason: p.reason,
  evidence: p.evidence,
  cycle: p.cycle,
  jobId: p.job_id,
  jobTitle: p.job_title ? `${p.job_title} at ${p.company}` : null,
  consequence: consequenceText(p),
  appealText: p.appeal_text,
  appealAt: p.appeal_at,
  escalationStep: p.escalation_step,
  escalationLabel: ESCALATION[p.escalation_step] || null,
  createdAt: p.created_at,
  decidedAt: p.decided_at,
  closedAt: p.closed_at,
});

export function penaltyRoutes(db, mailer, findAdminEmails) {
  const r = Router();
  const admin = requireRoles(...ADMIN_ROLES);

  r.get('/rules', admin, (req, res) => res.json({ cycle: currentCycle(), rules: RULES.map((x) => ({ ...x, auto: undefined })) }));

  // ---- student side ----
  r.get('/mine', requireStudent, async (req, res) => {
    const rows = await db.all(`${SELECT} WHERE p.student_id = ? ORDER BY p.created_at DESC`, [req.user.studentId]);
    res.json(rows.map((p) => dto(p, false)));
  });

  r.post('/:id/appeal', requireStudent, async (req, res) => {
    const p = await db.one('SELECT * FROM penalty_cases WHERE id = ? AND student_id = ?', [req.params.id, req.user.studentId]);
    if (!p) throw notFound('Penalty not found');
    if (!['active', 'completed', 'pending'].includes(p.status)) throw conflict('This penalty is closed');
    const text = requiredStr(req.body?.text, 'Your appeal', 2000);
    if (text.length < 10) throw bad('Explain your appeal in a few words');
    await db.tx(async (t) => {
      await t.run('UPDATE penalty_cases SET appeal_text = ?, appeal_at = ? WHERE id = ?', [text, new Date().toISOString().slice(0, 19).replace('T', ' '), p.id]);
      await addEvent(t, p.id, req.user, 'appeal', text);
      await audit(t, req.user, 'penalty.appeal', 'penalty', p.id);
    });
    res.json({ ok: true });
    // Tell every admin by email. This runs after the reply, and a mail problem never fails the appeal.
    try {
      const who = await db.one('SELECT name, roll_number, email FROM students WHERE id = ?', [req.user.studentId]);
      const to = findAdminEmails ? await findAdminEmails() : [];
      if (mailer?.sendMail && to.length) {
        await mailer.sendMail(
          to,
          `Penalty appeal: ${who?.name || 'a student'} (${who?.roll_number || ''})`,
          `${who?.name || 'A student'} (${who?.roll_number || ''}, ${who?.email || ''}) has appealed a placement penalty.\n\n` +
            `Penalty: ${p.rule_code} - ${p.title}\n\nAppeal:\n${text}\n\nReview it in the placement portal under Penalties.`
        );
      }
    } catch (e) { console.error('appeal email failed:', e.message); }
  });

  // ---- admin side ----
  r.get('/', admin, async (req, res) => {
    const where = [];
    const args = [];
    if (req.query.status && req.query.status !== 'all') { where.push('p.status = ?'); args.push(String(req.query.status)); }
    if (req.query.q) {
      where.push('(s.roll_number ILIKE ? OR s.name ILIKE ? OR s.email ILIKE ?)');
      const q = `%${String(req.query.q).trim()}%`; args.push(q, q, q);
    }
    if (req.query.appealed === '1') where.push('p.appeal_at IS NOT NULL');
    const rows = await db.all(`${SELECT}${where.length ? ` WHERE ${where.join(' AND ')}` : ''} ORDER BY p.created_at DESC LIMIT 300`, args);
    res.json(rows.map((p) => dto(p, true)));
  });

  r.get('/:id', admin, async (req, res) => {
    const p = await db.one(`${SELECT} WHERE p.id = ?`, [req.params.id]);
    if (!p) throw notFound('Penalty not found');
    const events = await db.all('SELECT action, actor_email, note, created_at FROM penalty_events WHERE case_id = ? ORDER BY created_at, id', [p.id]);
    res.json({ ...dto(p, true), events: events.map((e) => ({ action: e.action, actor: e.actor_email, note: e.note, at: e.created_at })) });
  });

  // An admin records a violation by hand; it takes effect straight away.
  r.post('/', admin, async (req, res) => {
    const b = req.body || {};
    const rule = RULE_BY_CODE[b.ruleCode];
    if (!rule) throw bad('Choose a rule');
    const reason = requiredStr(b.reason, 'A reason', 1000);
    const s = b.studentId
      ? await db.one('SELECT id FROM students WHERE id = ? AND purged_at IS NULL', [Number(b.studentId)])
      : await db.one('SELECT id FROM students WHERE roll_number = ? AND purged_at IS NULL', [String(b.rollNumber || '').trim()]);
    if (!s) throw notFound('Student not found');
    let jobId = null;
    if (b.jobId) {
      if (!(await db.one('SELECT id FROM jobs WHERE id = ?', [b.jobId]))) throw notFound('Job not found');
      jobId = b.jobId;
    }
    let id;
    await db.tx(async (t) => {
      id = await createCase(t, { studentId: s.id, rule, reason, evidence: str(b.evidence, 2000), jobId, status: 'active', actor: req.user });
      await audit(t, req.user, 'penalty.create', 'penalty', id, { rule: rule.code, studentId: s.id });
    });
    res.status(201).json({ id });
  });

  const load = async (id) => {
    const p = await db.one('SELECT * FROM penalty_cases WHERE id = ?', [id]);
    if (!p) throw notFound('Penalty not found');
    return p;
  };

  r.post('/:id/confirm', admin, async (req, res) => {
    const p = await load(req.params.id);
    if (p.status !== 'pending') throw conflict('Only a pending case can be confirmed');
    await db.tx((t) => confirmCase(t, p, req.user, str(req.body?.note, 500)));
    res.json({ ok: true });
  });

  r.post('/:id/dismiss', admin, async (req, res) => {
    const p = await load(req.params.id);
    if (!['pending', 'active'].includes(p.status)) throw conflict('This case is already closed');
    const note = requiredStr(req.body?.note, 'A note', 500);
    await db.tx((t) => closeCase(t, p, req.user, 'dismissed', note));
    res.json({ ok: true });
  });

  r.post('/:id/lift', admin, async (req, res) => {
    const p = await load(req.params.id);
    if (!['active', 'completed'].includes(p.status)) throw conflict('Only an active penalty can be lifted');
    const note = requiredStr(req.body?.note, 'A note', 500);
    await db.tx(async (t) => {
      await closeCase(t, p, req.user, 'lifted', note);
      await t.run('DELETE FROM penalty_debarred_jobs WHERE case_id = ?', [p.id]);
    });
    res.json({ ok: true });
  });

  // Moves an appeal up the escalation matrix: Placement Head, Faculty in Charge, Director.
  r.post('/:id/escalate', admin, async (req, res) => {
    const p = await load(req.params.id);
    if (!p.appeal_at) throw conflict('There is no appeal on this case');
    if (p.escalation_step >= 3) throw conflict('Already with the Director');
    const note = requiredStr(req.body?.note, 'A note', 1000);
    await db.tx(async (t) => {
      await t.run('UPDATE penalty_cases SET escalation_step = ? WHERE id = ?', [p.escalation_step + 1, p.id]);
      await addEvent(t, p.id, req.user, 'escalated', `${ESCALATION[p.escalation_step + 1]}: ${note}`);
      await audit(t, req.user, 'penalty.escalate', 'penalty', p.id, { step: p.escalation_step + 1 });
    });
    res.json({ ok: true });
  });

  return r;
}
