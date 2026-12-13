import { Router } from 'express';
import { bad, notFound } from '../http.js';
import { nowSql } from '../util.js';
import { audit } from '../audit.js';

const SELECT = `SELECT id, roll_number, name, email, batch, program, branch, cgpa, backlogs,
  eligible_for_placement, ineligibility_reason, ineligibility_comment, banned, status, inactive_since, placed_at FROM students`;

const dto = (s) => ({
  id: s.id,
  rollNo: s.roll_number,
  name: s.name,
  email: s.email,
  batch: s.batch,
  program: s.program,
  branch: s.branch,
  cgpa: Number(s.cgpa),
  backlogs: s.backlogs,
  eligible: !!s.eligible_for_placement,
  ineligibleReason: s.ineligibility_comment || s.ineligibility_reason,
  banned: !!s.banned,
  status: s.status,
  inactiveSince: s.inactive_since,
  placedAt: s.placed_at,
});

// Placement view of the existing students table. Editing profiles, eligibility and bans stays in the
// existing Student Directory; this only adds the active/inactive flag and a placement-focused list.
export function studentRoutes(db) {
  const r = Router();

  r.get('/', async (req, res) => {
    const where = ['purged_at IS NULL'];
    const params = [];
    if (req.query.status === 'active' || req.query.status === 'inactive') {
      where.push('status = ?');
      params.push(req.query.status);
    }
    if (req.query.q) {
      where.push('(roll_number ILIKE ? OR name ILIKE ? OR email ILIKE ?)');
      const like = `%${String(req.query.q).slice(0, 60)}%`;
      params.push(like, like, like);
    }
    const rows = await db.all(`${SELECT} WHERE ${where.join(' AND ')} ORDER BY roll_number LIMIT 2000`, params);
    res.json(rows.map(dto));
  });

  r.patch('/:id/status', async (req, res) => {
    const status = req.body?.status;
    if (!['active', 'inactive'].includes(status)) throw bad('Status must be active or inactive');
    const s = await db.one(`${SELECT} WHERE id = ? AND purged_at IS NULL`, [req.params.id]);
    if (!s) throw notFound('Student not found');
    if (s.status !== status) {
      await db.tx(async (t) => {
        await t.run('UPDATE students SET status = ?, inactive_since = ? WHERE id = ?', [
          status,
          status === 'inactive' ? nowSql() : null,
          s.id,
        ]);
        await audit(t, req.user, status === 'inactive' ? 'student.deactivate' : 'student.activate', 'student', s.id);
      });
    }
    res.json(dto(await db.one(`${SELECT} WHERE id = ?`, [s.id])));
  });

  return r;
}
