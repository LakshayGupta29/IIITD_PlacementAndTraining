import { Router } from 'express';
import { notFound } from '../http.js';
import { nowSql } from '../util.js';
import { requireStudent } from '../auth.js';

// The in-app bell. Every notification that is also emailed shows here, whether or not email is set up.
export function notificationRoutes(db) {
  const r = Router();

  r.get('/', requireStudent, async (req, res) => {
    const items = await db.all(
      `SELECT id, subject, body, created_at, read_at FROM placement_notifications
       WHERE student_id = ? ORDER BY created_at DESC, id DESC LIMIT 30`,
      [req.user.studentId]
    );
    const unread = await db.one('SELECT COUNT(*) AS n FROM placement_notifications WHERE student_id = ? AND read_at IS NULL', [req.user.studentId]);
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      unread: Number(unread.n),
      items: items.map((n) => ({ id: n.id, subject: n.subject, body: n.body, createdAt: n.created_at, read: !!n.read_at })),
    });
  });

  r.post('/read-all', requireStudent, async (req, res) => {
    await db.run('UPDATE placement_notifications SET read_at = ? WHERE student_id = ? AND read_at IS NULL', [nowSql(), req.user.studentId]);
    res.json({ ok: true });
  });

  r.post('/:id/read', requireStudent, async (req, res) => {
    const row = await db.one('SELECT id FROM placement_notifications WHERE id = ? AND student_id = ?', [req.params.id, req.user.studentId]);
    if (!row) throw notFound('Notification not found');
    await db.run('UPDATE placement_notifications SET read_at = COALESCE(read_at, ?) WHERE id = ?', [nowSql(), row.id]);
    res.json({ ok: true });
  });

  return r;
}
