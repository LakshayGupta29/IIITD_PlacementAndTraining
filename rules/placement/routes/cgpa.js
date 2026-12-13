import { toCsvBuffer } from '../../services/tabular.js';
import { Router } from 'express';
import multer from 'multer';
import { bad } from '../http.js';
import { ADMIN_ROLES, requireRoles } from '../auth.js';
import { audit } from '../audit.js';
import { nowSql } from '../util.js';
import { parseCgpaSheet, normName, normRoll } from '../services/cgpaSheet.js';

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } });
const MAX_ROWS = 5000;
const POLICY_MIN = { BTech: 6, MTech: 6.5 }; // Placement Policy 2026-27, minimum CGPA
const BIG_CHANGE = 1;
const round2 = (n) => Math.round(n * 100) / 100;
const CG_REASON = 'CGPA < required';

// What a new CGPA does to the stored eligibility flag. Students who are banned, or flagged for another reason
// (branch, ban, other), are never touched.
function eligibilityAfter(s, cg) {
  const min = POLICY_MIN[s.program];
  if (min == null || s.banned) return null;
  if (cg >= min && !s.eligible_for_placement && s.ineligibility_reason === CG_REASON) return 'eligible';
  if (cg < min && s.eligible_for_placement) return 'ineligible';
  return null;
}

// Bulk CGPA update from the academic office's list (name, roll number, updated CGPA).
// Step 1 previews what would change; step 2 applies the rows the admin approved.
export function cgpaRoutes(db) {
  const r = Router();
  r.use(requireRoles(...ADMIN_ROLES));

  r.post('/preview', upload.single('file'), async (req, res) => {
    if (!req.file) throw bad('Attach the CSV or Excel file');
    let parsed;
    try {
      parsed = parseCgpaSheet(toCsvBuffer(req.file.buffer, req.file.originalname));
    } catch (e) {
      throw bad(/xlsx|spreadsheet|sheet/i.test(e.message) ? e.message : 'That file could not be read as CSV or Excel');
    }
    if (!parsed.rows.length) throw bad('The file is empty');
    if (parsed.rows.length > MAX_ROWS) throw bad(`At most ${MAX_ROWS} rows at a time`);

    const students = await db.all('SELECT id, roll_number, name, cgpa, program, banned, eligible_for_placement, ineligibility_reason FROM students WHERE purged_at IS NULL');
    const byRoll = new Map(students.map((s) => [normRoll(s.roll_number), s]));
    const seen = new Map();
    const rows = parsed.rows.map((x) => {
      const out = { line: x.line, roll: x.roll, name: x.name, cgpa: Number.isFinite(x.cg) ? round2(x.cg) : null, status: 'update', warnings: [] };
      if (!x.roll) return { ...out, status: 'invalid', note: 'No roll number' };
      if (!Number.isFinite(x.cg) || x.cg < 0 || x.cg > 10) return { ...out, status: 'invalid', note: `CGPA "${x.cgRaw}" is not a number from 0 to 10` };
      const s = byRoll.get(normRoll(x.roll));
      if (!s) return { ...out, status: 'not_found', note: 'No student with this roll number' };
      if (seen.has(s.id)) return { ...out, status: 'duplicate', note: `Same student as row ${seen.get(s.id)}`, studentId: s.id };
      seen.set(s.id, x.line);
      const current = s.cgpa == null ? null : Number(s.cgpa);
      Object.assign(out, { studentId: s.id, systemName: s.name, current, program: s.program });
      if (current != null && Math.abs(current - out.cgpa) < 0.005) return { ...out, status: 'unchanged' };
      if (x.name && normName(x.name) !== normName(s.name)) out.warnings.push(`Name in the sheet is "${x.name}"`);
      if (current != null && Math.abs(current - out.cgpa) > BIG_CHANGE) out.warnings.push(`Large change (${current} to ${out.cgpa})`);
      out.eligibility = eligibilityAfter(s, out.cgpa);
      if (out.eligibility === 'ineligible') out.warnings.push(`Below the policy minimum of ${POLICY_MIN[s.program]}: will be marked not eligible`);
      return out;
    });
    const count = (st) => rows.filter((x) => x.status === st).length;
    res.json({
      summary: {
        total: rows.length, update: count('update'), unchanged: count('unchanged'), notFound: count('not_found'),
        invalid: count('invalid'), duplicate: count('duplicate'),
        becomeEligible: rows.filter((x) => x.status === 'update' && x.eligibility === 'eligible').length,
        becomeIneligible: rows.filter((x) => x.status === 'update' && x.eligibility === 'ineligible').length, warned: rows.filter((x) => x.status === 'update' && x.warnings.length).length,
      },
      rows,
    });
  });

  // Applies the approved rows. Values are checked again here; the client is not trusted.
  r.post('/apply', async (req, res) => {
    const list = req.body?.updates;
    if (!Array.isArray(list) || !list.length) throw bad('Nothing to update');
    if (list.length > MAX_ROWS) throw bad(`At most ${MAX_ROWS} rows at a time`);
    const clean = new Map();
    for (const u of list) {
      const id = Number(u?.studentId);
      const cg = round2(Number(u?.cgpa));
      if (!Number.isInteger(id) || !Number.isFinite(cg) || cg < 0 || cg > 10) throw bad('One of the rows has an invalid CGPA');
      clean.set(id, cg);
    }
    const label = String(req.body?.label || '').trim().slice(0, 120) || null;
    const changes = [];
    let becameEligible = 0;
    let becameIneligible = 0;
    await db.tx(async (t) => {
      for (const [id, cg] of clean) {
        const s = await t.one('SELECT id, roll_number, cgpa, program, banned, eligible_for_placement, ineligibility_reason FROM students WHERE id = ? AND purged_at IS NULL', [id]);
        if (!s) continue;
        const before = s.cgpa == null ? null : Number(s.cgpa);
        if (before != null && Math.abs(before - cg) < 0.005) continue;
        await t.run('UPDATE students SET cgpa = ? WHERE id = ?', [cg, id]);
        const flip = eligibilityAfter(s, cg);
        if (flip === 'eligible') {
          await t.run('UPDATE students SET eligible_for_placement = 1, ineligibility_reason = NULL, ineligibility_comment = NULL WHERE id = ?', [id]);
          becameEligible++;
        } else if (flip === 'ineligible') {
          await t.run('UPDATE students SET eligible_for_placement = 0, ineligibility_reason = ?, ineligibility_comment = ? WHERE id = ?',
            [CG_REASON, `CGPA ${cg} is below the minimum of ${POLICY_MIN[s.program]}`, id]);
          becameIneligible++;
        }
        changes.push([s.roll_number, before, cg, flip]);
      }
      await audit(t, req.user, 'cgpa.bulk_update', 'students', null, { label, updated: changes.length, becameEligible, becameIneligible, at: nowSql(), changes });
    });
    res.json({ updated: changes.length, skipped: clean.size - changes.length, becameEligible, becameIneligible });
  });

  return r;
}
