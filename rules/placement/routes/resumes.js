import { Router } from 'express';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import { ApiError, bad, notFound, requiredStr } from '../http.js';
import { uid, nowSql } from '../util.js';
import { audit } from '../audit.js';
import { ADMIN_ROLES, requireStudent } from '../auth.js';

const dto = (r) => ({
  id: r.id,
  label: r.label,
  originalName: r.original_name,
  sizeBytes: r.size_bytes,
  createdAt: r.created_at,
  deleted: !!r.deleted_at,
});

export function resumeRoutes(db, config) {
  const dir = path.resolve(config.storageDir, 'resumes');
  fs.mkdirSync(dir, { recursive: true });

  const upload = multer({
    storage: multer.diskStorage({
      destination: dir,
      filename: (req, file, cb) => cb(null, `${uid()}.pdf`),
    }),
    limits: { fileSize: config.resumeMaxBytes, files: 1 },
  });

  const r = Router();

  r.get('/mine', requireStudent, async (req, res) => {
    const rows = await db.all(
      'SELECT * FROM resumes WHERE student_id = ? AND deleted_at IS NULL ORDER BY created_at DESC',
      [req.user.studentId]
    );
    res.json(rows.map(dto));
  });

  r.post('/', requireStudent, upload.single('file'), async (req, res) => {
    const file = req.file;
    if (!file) throw bad('Attach a PDF in the "file" field');
    const discard = () => fs.promises.unlink(file.path).catch(() => {});
    try {
      const fd = await fs.promises.open(file.path, 'r');
      const head = Buffer.alloc(5);
      await fd.read(head, 0, 5, 0);
      await fd.close();
      if (head.toString('latin1') !== '%PDF-') throw bad('Only PDF files are accepted');
      const label = requiredStr(req.body?.label || file.originalname.replace(/\.pdf$/i, ''), 'Label', 150);
      const id = uid();
      await db.tx(async t => {
        await t.one('SELECT id FROM students WHERE id=? FOR UPDATE',[req.user.studentId]);
        const count = await t.one('SELECT COUNT(*) AS n FROM resumes WHERE student_id = ? AND deleted_at IS NULL', [
          req.user.studentId,
        ]);
        if (Number(count.n) >= config.resumeMaxPerStudent) {
          throw new ApiError(409, `You can keep at most ${config.resumeMaxPerStudent} resumes. Delete one first.`);
        }
        await t.run(
          `INSERT INTO resumes (id, student_id, label, original_name, stored_name, size_bytes, created_at)
           VALUES (?,?,?,?,?,?,?)`,
          [id, req.user.studentId, label, file.originalname.slice(0, 255), file.filename, file.size, nowSql()]
        );
      });
      res.status(201).json(dto(await db.one('SELECT * FROM resumes WHERE id = ?', [id])));
    } catch (e) {
      await discard();
      throw e;
    }
  });

  // Files are immutable. "Delete" hides the resume from the student; applications that used it keep it.
  r.delete('/:id', requireStudent, async (req, res) => {
    const row = await db.one('SELECT * FROM resumes WHERE id = ? AND student_id = ?', [req.params.id, req.user.studentId]);
    if (!row || row.deleted_at) throw notFound('Resume not found');
    await db.run('UPDATE resumes SET deleted_at = ? WHERE id = ?', [nowSql(), row.id]);
    res.json({ ok: true });
  });

  r.get('/:id/file', async (req, res) => {
    const row = await db.one('SELECT * FROM resumes WHERE id = ?', [req.params.id]);
    if (!row) throw notFound('Resume not found');
    const isOwner = req.user.studentId === row.student_id;
    if (isOwner) {
      if (row.deleted_at) throw notFound('Resume not found');
    } else if (!ADMIN_ROLES.includes(req.user.role)) {
      throw new ApiError(403, 'You do not have access to this');
    }
    const full = path.join(dir, path.basename(row.stored_name));
    if (!fs.existsSync(full)) throw notFound('File is no longer available');
    if (!isOwner) {
      await db.tx((t) => audit(t, req.user, 'resume.view', 'resume', row.id, { studentId: row.student_id }));
    }
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="resume-${row.id.slice(0, 8)}.pdf"`);
    res.setHeader('Cache-Control', 'private, no-store');
    res.sendFile(full);
  });

  return r;
}
