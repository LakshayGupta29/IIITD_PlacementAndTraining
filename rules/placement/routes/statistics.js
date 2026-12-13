import { Router } from 'express';
import { notFound } from '../http.js';
import { loadStats, overview, profile } from '../services/statistics.js';

// Admin-only statistics. All of it honours ?cycle=<id>|none, like the other admin pages.
export function statisticsRoutes(db) {
  const r = Router();

  // Totals for the cycle and one row per branch.
  r.get('/overview', async (req, res) => {
    res.json(overview(await loadStats(db, req.query)));
  });

  // Find a student by roll number, name or email. Numbers come from the profile.
  r.get('/students', async (req, res) => {
    const q = String(req.query.q || '').trim();
    if (q.length < 2) return res.json([]);
    const like = `%${q.replace(/[%_]/g, '')}%`;
    const rows = await db.all(
      `SELECT id, roll_number, name, email, program, branch, batch, cgpa FROM students
       WHERE purged_at IS NULL AND (roll_number ILIKE ? OR name ILIKE ? OR email ILIKE ?) ORDER BY roll_number LIMIT 30`,
      [like, like, like]
    );
    res.json(rows.map((s) => ({ id: s.id, rollNo: s.roll_number, name: s.name, email: s.email, program: s.program, branch: s.branch, batch: s.batch, cgpa: s.cgpa == null ? null : Number(s.cgpa) })));
  });

  // Whole profile of one student. Without ?cycle it covers every cycle.
  r.get('/students/:id', async (req, res) => {
    const id = Number(req.params.id);
    const probe = await db.one('SELECT id FROM students WHERE id = ? AND purged_at IS NULL', [id]);
    if (!probe) throw notFound('Student not found');
    // A student outside the chosen cycle would be filtered out, so the profile always reads across all cycles.
    const out = profile(await loadStats(db, {}, { studentIds: [id] }), id);
    res.json(out);
  });

  return r;
}
