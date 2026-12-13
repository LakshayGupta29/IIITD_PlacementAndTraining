import { Router } from 'express';
import { ADMIN_ROLES, requireRoles } from '../auth.js';
import { ApiError, bad, conflict, notFound, requiredStr } from '../http.js';
import { uid, nowSql } from '../util.js';
import { audit } from '../audit.js';
import { finalYear } from '../services/groups.js';
import { PROGRAMS, parseList } from '../services/cycles.js';

const dto = (c, extra = {}) => ({ id: c.id, name: c.name, batch: Number(c.batch), programs: parseList(c.programs), createdAt: c.created_at, ...extra });

export function cycleRoutes(db) {
  const r = Router();
  const admin = requireRoles(...ADMIN_ROLES);

  r.get('/', admin, async (req, res) => {
    const rows = await db.all('SELECT * FROM placement_cycles ORDER BY batch, name');
    const jobs = await db.all('SELECT cycle_id, COUNT(*) AS n, SUM(CASE WHEN status = \'open\' THEN 1 ELSE 0 END) AS open_n FROM jobs WHERE cycle_id IS NOT NULL GROUP BY cycle_id');
    const byCycle = new Map(jobs.map((j) => [j.cycle_id, j]));
    const unassigned = Number((await db.one('SELECT COUNT(*) AS n FROM jobs WHERE cycle_id IS NULL')).n);
    const out = [];
    for (const c of rows) {
      const progs = parseList(c.programs);
      const students = Number((await db.one(
        `SELECT COUNT(*) AS n FROM students WHERE purged_at IS NULL AND batch = ? AND program IN (${progs.map(() => '?').join(',')})`,
        [c.batch, ...progs]
      )).n);
      out.push(dto(c, { jobs: Number(byCycle.get(c.id)?.n || 0), openJobs: Number(byCycle.get(c.id)?.open_n || 0), students }));
    }
    res.json({ cycles: out, unassignedJobs: unassigned, finalYear: finalYear() });
  });

  r.post('/', admin, async (req, res) => {
    const b = req.body || {};
    const name = requiredStr(b.name, 'Name', 100);
    const batch = Number(b.batch);
    if (!Number.isInteger(batch) || batch < 2000 || batch > 2100) throw bad('Batch must be a year like 2027');
    const programs = [...new Set((Array.isArray(b.programs) ? b.programs : []).map(String))];
    if (!programs.length || programs.some((p) => !PROGRAMS.includes(p))) throw bad('Choose B.Tech, M.Tech or both');
    if (await db.one('SELECT id FROM placement_cycles WHERE name = ?', [name])) throw conflict('A cycle with this name already exists');
    // One student must belong to at most one cycle.
    const clash = (await db.all('SELECT name, programs FROM placement_cycles WHERE batch = ?', [batch]))
      .find((c) => parseList(c.programs).some((p) => programs.includes(p)));
    if (clash) throw conflict(`"${clash.name}" already covers batch ${batch} for ${parseList(clash.programs).join(' / ')}. A student can only be in one cycle.`);
    const id = uid();
    await db.tx(async (t) => {
      await t.run('INSERT INTO placement_cycles (id, name, batch, programs, created_at) VALUES (?,?,?,?,?)', [id, name, batch, programs.join(','), nowSql()]);
      await audit(t, req.user, 'cycle.create', 'cycle', id, { name, batch, programs });
    });
    res.status(201).json(dto(await db.one('SELECT * FROM placement_cycles WHERE id = ?', [id]), { jobs: 0, openJobs: 0 }));
  });

  // Only the name can change. Batch and programs are fixed because jobs and students are tied to them.
  r.patch('/:id', admin, async (req, res) => {
    const c = await db.one('SELECT * FROM placement_cycles WHERE id = ?', [req.params.id]);
    if (!c) throw notFound('Cycle not found');
    const name = requiredStr(req.body?.name, 'Name', 100);
    if (await db.one('SELECT id FROM placement_cycles WHERE name = ? AND id <> ?', [name, c.id])) throw conflict('A cycle with this name already exists');
    await db.tx(async (t) => {
      await t.run('UPDATE placement_cycles SET name = ? WHERE id = ?', [name, c.id]);
      await audit(t, req.user, 'cycle.rename', 'cycle', c.id, { from: c.name, to: name });
    });
    res.json(dto({ ...c, name }));
  });

  r.delete('/:id', admin, async (req, res) => {
    const c = await db.one('SELECT * FROM placement_cycles WHERE id = ?', [req.params.id]);
    if (!c) throw notFound('Cycle not found');
    const n = Number((await db.one('SELECT COUNT(*) AS n FROM jobs WHERE cycle_id = ?', [c.id])).n);
    if (n > 0) throw new ApiError(409, `This cycle has ${n} job(s). Delete or move them first.`);
    await db.tx(async (t) => {
      await t.run('DELETE FROM placement_cycles WHERE id = ?', [c.id]);
      await audit(t, req.user, 'cycle.delete', 'cycle', c.id, { name: c.name });
    });
    res.json({ ok: true });
  });

  return r;
}
