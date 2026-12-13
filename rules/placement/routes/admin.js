import { Router } from 'express';
import { cycleScope } from '../services/cycles.js';

export function adminRoutes(db) {
  const r = Router();

  // ?cycle=<id> limits every number to that cycle (its students and its jobs).
  r.get('/stats', async (req, res) => {
    const sc = await cycleScope(db, req.query);
    const one = async (sql, args = []) => Number((await db.one(sql, args)).n);
    const stu = (where) => one(`SELECT COUNT(*) AS n FROM students s WHERE ${where}${sc.studentSql}`, sc.studentArgs);
    res.json({
      students: await stu('s.purged_at IS NULL'),
      activeStudents: await stu("s.status = 'active' AND s.purged_at IS NULL"),
      placed: await stu('s.placed_at IS NOT NULL'),
      eligible: await stu("s.eligible_for_placement = 1 AND s.banned = 0 AND s.status = 'active' AND s.purged_at IS NULL"),
      openJobs: await one(`SELECT COUNT(*) AS n FROM jobs j WHERE j.status = 'open'${sc.jobSql}`, sc.jobArgs),
      applications: await one(`SELECT COUNT(*) AS n FROM applications a JOIN jobs j ON j.id = a.job_id WHERE a.status <> 'withdrawn'${sc.jobSql}`, sc.jobArgs),
      pendingOffers: await one(`SELECT COUNT(*) AS n FROM offers o JOIN jobs j ON j.id = o.job_id WHERE o.status = 'pending'${sc.jobSql}`, sc.jobArgs),
    });
  });

  r.get('/audit', async (req, res) => {
    const limit = Math.min(Number(req.query.limit) || 200, 1000);
    const rows = await db.all(
      `SELECT id, actor_email, action, entity, entity_id, detail, created_at
       FROM placement_audit_log ORDER BY created_at DESC LIMIT ${limit}`
    );
    res.json(rows.map((x) => ({ ...x, detail: x.detail ? JSON.parse(x.detail) : null })));
  });

  return r;
}
