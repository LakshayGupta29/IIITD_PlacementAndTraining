import { Router } from 'express';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { bad, conflict, notFound, num, requiredStr, str } from '../http.js';
import { uid, nowSql, toSql, placeholders, fmtIst } from '../util.js';
import { audit } from '../audit.js';
import { queueNotification } from '../notify.js';
import { applyBlockers } from '../services/eligibility.js';
import { consumeDebarments, loadPenaltyIndex, studentPenaltyLookup } from '../services/penalties.js';
import { GROUPS, GROUP_CODES, finalYear, groupOptions, parseGroups, studentGroup } from '../services/groups.js';
import { payText } from '../services/pay.js';
import { jobReportPdf } from '../services/jobReport.js';
import { canonicalBranch } from '../../services/branches.js';
import { PROGRAMS, cycleBlockers, cycleScope, inCycle, parseList } from '../services/cycles.js';
import { ADMIN_ROLES, STAFF_ROLES, requireRoles, requireStudent } from '../auth.js';

const GROUP_LABELS = Object.fromEntries(GROUPS.map((g) => [g.code, g.label]));
const ROUND_KINDS = ['test', 'interview', 'ppt', 'other'];

// target groups arrive as an array of codes (or a comma list). Empty = open to everyone.
function readGroups(v) {
  if (v === undefined || v === null || v === '') return null;
  const list = Array.isArray(v) ? v : String(v).split(',');
  const codes = [...new Set(list.map((x) => String(x).trim()).filter(Boolean))];
  const unknown = codes.find((c) => !GROUP_CODES.includes(c));
  if (unknown) throw bad(`Unknown student group: ${unknown}`);
  return codes.length ? codes.join(',') : null;
}

const CATEGORIES = ['A_PLUS', 'A', 'B', 'INTERN', 'DREAM'];
const JOB_TYPES = ['fulltime', 'internship', 'intern_6m', 'intern_6m_ft', 'dream'];
const SIX_MONTH = ['intern_6m', 'intern_6m_ft'];

const flag = (v) => (v === true || v === 1 || v === '1' || v === 'true' ? 1 : 0);

// Policy fields: company category (A+, A, B), full-time or internship, and the withdrawal window in minutes.
function readPolicy(b) {
  const category = b.category === undefined || b.category === null || b.category === '' ? null : String(b.category);
  if (category && !CATEGORIES.includes(category)) throw bad('Category must be A+, A, B, Intern or Dream');
  let jobType = b.jobType === undefined || b.jobType === '' ? 'fulltime' : String(b.jobType);
  if (!JOB_TYPES.includes(jobType)) throw bad('Type must be full-time, internship, 6-month internship, 6-month internship + full-time or dream company');
  // The older "6-month" tick box on an internship now means the 6-month internship type.
  if (jobType === 'internship' && flag(b.intern6m)) jobType = 'intern_6m';
  const withdrawMinutes = num(b.withdrawMinutes, 'Withdrawal window', { min: 0, max: 1440, int: true });
  return { category, jobType, withdrawMinutes: withdrawMinutes ?? 60, disabilityOnly: flag(b.disabilityOnly), intern6m: SIX_MONTH.includes(jobType) ? 1 : 0 };
}

// Minimum marks (percent, 0-100) and B.Tech CGPA for M.Tech students.
const MARKS = { min10thBtech: 'min_10th_btech', min12thBtech: 'min_12th_btech', min10thMtech: 'min_10th_mtech', min12thMtech: 'min_12th_mtech', minBtechCgpaMtech: 'min_btech_cgpa_mtech' };
const MARK_LABEL = { min10thBtech: '10th marks (B.Tech)', min12thBtech: '12th marks (B.Tech)', min10thMtech: '10th marks (M.Tech)', min12thMtech: '12th marks (M.Tech)', minBtechCgpaMtech: 'B.Tech CGPA (M.Tech)' };
const readMarks = (b) => Object.fromEntries(Object.entries(MARKS).map(([k, col]) => [col, num(b[k], MARK_LABEL[k], { min: 0, max: k === 'minBtechCgpaMtech' ? 10 : 100 })]));

// A list of branches (array or comma text) checked against the real branch names, stored comma-separated.
// With a program, each must be one of that program's branches; without, one of either program's.
const branchList = (v, program) => {
  const raw = Array.isArray(v) ? v : String(v ?? '').split(',');
  const out = [];
  for (const item of raw.map((x) => String(x).trim()).filter(Boolean)) {
    const exact = canonicalBranch(item, program);
    if (!exact) throw bad(`Unknown branch${program ? ` for ${program === 'BTech' ? 'B.Tech' : 'M.Tech'}` : ''}: ${item}`);
    if (!out.includes(exact)) out.push(exact);
  }
  return out.length ? out.join(',') : null;
};

// CTC (lakhs per annum) and stipend (rupees per month), each a single value or a range.
function readPay(b, old = {}) {
  const pick = (key, col, label, opts) => (b[key] !== undefined ? num(b[key], label, opts) : (old[col] == null ? null : Number(old[col])));
  const out = {
    ctc_min: pick('ctcMin', 'ctc_min', 'CTC', { min: 0, max: 1000 }),
    ctc_max: pick('ctcMax', 'ctc_max', 'CTC', { min: 0, max: 1000 }),
    stipend_min: pick('stipendMin', 'stipend_min', 'Stipend', { min: 0, max: 10000000, int: true }),
    stipend_max: pick('stipendMax', 'stipend_max', 'Stipend', { min: 0, max: 10000000, int: true }),
  };
  if (out.ctc_min == null) out.ctc_max = null;
  if (out.stipend_min == null) out.stipend_max = null;
  if (out.ctc_max != null && out.ctc_max < out.ctc_min) throw bad('The highest CTC cannot be lower than the lowest');
  if (out.stipend_max != null && out.stipend_max < out.stipend_min) throw bad('The highest stipend cannot be lower than the lowest');
  return out;
}
const payChanged = (b) => ['ctcMin', 'ctcMax', 'stipendMin', 'stipendMax'].some((k) => b[k] !== undefined);
const textFromPay = (p) => payText({ ctcMin: p.ctc_min, ctcMax: p.ctc_max, stipendMin: p.stipend_min, stipendMax: p.stipend_max });

const jobDto = (r) => ({
  id: r.id,
  companyId: r.company_id,
  company: r.company_name,
  title: r.title,
  description: r.description,
  location: r.location,
  ctcText: r.ctc_text,
  ctcMin: r.ctc_min == null ? null : Number(r.ctc_min),
  ctcMax: r.ctc_max == null ? null : Number(r.ctc_max),
  stipendMin: r.stipend_min == null ? null : Number(r.stipend_min),
  stipendMax: r.stipend_max == null ? null : Number(r.stipend_max),
  min10thBtech: r.min_10th_btech == null ? null : Number(r.min_10th_btech),
  min12thBtech: r.min_12th_btech == null ? null : Number(r.min_12th_btech),
  min10thMtech: r.min_10th_mtech == null ? null : Number(r.min_10th_mtech),
  min12thMtech: r.min_12th_mtech == null ? null : Number(r.min_12th_mtech),
  minBtechCgpaMtech: r.min_btech_cgpa_mtech == null ? null : Number(r.min_btech_cgpa_mtech),
  minCgpaBtech: r.min_cgpa_btech == null ? null : Number(r.min_cgpa_btech),
  minCgpaMtech: r.min_cgpa_mtech == null ? null : Number(r.min_cgpa_mtech),
  allowedBranchesBtech: parseList(r.allowed_branches_btech),
  allowedBranchesMtech: parseList(r.allowed_branches_mtech),
  attachments: r.attachments || [],
  questions: r.questions || [],
  minCgpa: r.min_cgpa == null ? null : Number(r.min_cgpa),
  maxBacklogs: r.max_backlogs == null ? null : Number(r.max_backlogs),
  allowedBranches: r.allowed_branches ? r.allowed_branches.split(',').map((s) => s.trim()).filter(Boolean) : [],
  batch: r.batch,
  targetGroups: parseGroups(r.target_groups),
  applyDeadline: r.apply_deadline,
  category: r.category || null,
  jobType: r.job_type === 'intern_6m_ft' ? 'intern_6m_ft' : r.intern_6m ? 'intern_6m' : (r.job_type || 'fulltime'),
  withdrawMinutes: r.withdraw_minutes == null ? 60 : Number(r.withdraw_minutes),
  cycleId: r.cycle_id || null,
  cycleName: r.cycle_name || null,
  cycleBatch: r.cycle_batch == null ? null : Number(r.cycle_batch),
  targetPrograms: parseList(r.target_programs),
  disabilityOnly: !!r.disability_only,
  intern6m: !!r.intern_6m,
  status: r.status,
  createdAt: r.created_at,
});

const roundDto = (r) => ({
  id: r.id,
  jobId: r.job_id,
  seq: r.seq,
  name: r.name,
  kind: r.kind,
  scheduledAt: r.scheduled_at,
  venue: r.venue,
  status: r.status,
});

const JOB_SELECT = `SELECT j.*, c.name AS company_name, cy.name AS cycle_name FROM jobs j JOIN companies c ON c.id = j.company_id LEFT JOIN placement_cycles cy ON cy.id = j.cycle_id`;

// Adds the attachment list ({ id, name, size }) to job rows.
const QUESTION_KINDS = ['text', 'choice', 'multi', 'file'];
const ANSWER_FILE_EXT = new Set(['.pdf', '.png', '.jpg', '.jpeg', '.doc', '.docx']);
const questionDto = (x) => ({ id: x.id, label: x.label, kind: x.kind, options: x.options ? JSON.parse(x.options) : [], required: !!x.required });

// The extra questions an admin attaches to a job. Choice questions need at least two options.
function readQuestions(v) {
  if (v === undefined) return undefined;
  if (!Array.isArray(v)) throw bad('Questions must be a list');
  if (v.length > 15) throw bad('At most 15 additional questions');
  return v.map((x, i) => {
    const label = requiredStr(x.label, `Question ${i + 1}`, 300);
    const kind = QUESTION_KINDS.includes(x.kind) ? x.kind : 'text';
    let options = null;
    if (kind === 'choice' || kind === 'multi') {
      options = [...new Set((Array.isArray(x.options) ? x.options : String(x.options || '').split('\n')).map((o) => String(o).trim()).filter(Boolean))];
      if (options.length < 2) throw bad(`Question ${i + 1}: add at least two options`);
      if (options.length > 20 || options.some((o) => o.length > 100)) throw bad(`Question ${i + 1}: at most 20 options of 100 characters`);
    }
    return { id: x.id && typeof x.id === 'string' ? x.id : null, label, kind, options, required: x.required === false ? 0 : 1 };
  });
}

// Replace a job's question list: keeps the ids that were sent, adds new ones, drops the rest.
async function syncQuestions(t, jobId, list) {
  const have = new Set((await t.all('SELECT id FROM placement_job_questions WHERE job_id = ?', [jobId])).map((x) => x.id));
  const keep = new Set();
  for (let i = 0; i < list.length; i++) {
    const x = list[i];
    const opts = x.options ? JSON.stringify(x.options) : null;
    if (x.id && have.has(x.id)) {
      keep.add(x.id);
      await t.run('UPDATE placement_job_questions SET seq = ?, label = ?, kind = ?, options = ?, required = ? WHERE id = ?', [i + 1, x.label, x.kind, opts, x.required, x.id]);
    } else {
      await t.run('INSERT INTO placement_job_questions (id, job_id, seq, label, kind, options, required) VALUES (?,?,?,?,?,?,?)', [uid(), jobId, i + 1, x.label, x.kind, opts, x.required]);
    }
  }
  for (const id of have) if (!keep.has(id)) await t.run('DELETE FROM placement_job_questions WHERE id = ?', [id]);
}

async function loadAttachments(q, jobs) {
  if (!jobs.length) return jobs;
  const rows = await q.all(`SELECT id, job_id, file_name, size_bytes FROM placement_job_attachments WHERE job_id IN (${placeholders(jobs)}) ORDER BY created_at, file_name`, jobs.map((j) => j.id));
  const qs = await q.all(`SELECT * FROM placement_job_questions WHERE job_id IN (${placeholders(jobs)}) ORDER BY seq`, jobs.map((j) => j.id));
  return jobs.map((j) => ({
    ...j,
    attachments: rows.filter((a) => a.job_id === j.id).map((a) => ({ id: a.id, name: a.file_name, size: Number(a.size_bytes) })),
    questions: qs.filter((x) => x.job_id === j.id).map(questionDto),
  }));
}

function readRound(input, i) {
  const kind = input.kind || 'test';
  if (!ROUND_KINDS.includes(kind)) throw bad(`Round ${i + 1}: kind must be one of ${ROUND_KINDS.join(', ')}`);
  return {
    name: requiredStr(input.name, `Round ${i + 1} name`, 200),
    kind,
    scheduledAt: toSql(input.scheduledAt),
    venue: str(input.venue, 200),
  };
}

// Why a student does or does not see a job in their list. Returns the reasons it is hidden (empty = visible).
function hiddenReasons(student, job) {
  const why = [];
  if (job.status !== 'open') why.push(job.status === 'draft' ? 'The job is still a draft. Open it from the job page.' : 'The job is closed. Reopen it from the job page.');
  if (job.cycle_id) {
    // Inside a cycle, only the cycle decides: its batch and programs.
    const mism = cycleBlockers(student, job);
    if (mism.length) why.push(`The job is in the "${job.cycle_name}" cycle (batch ${job.cycle_batch}, ${parseList(job.cycle_programs).join(' + ')}); this student is ${student.program} batch ${student.batch}.`);
  } else {
    const groups = parseGroups(job.target_groups);
    const mine = studentGroup(student);
    if (groups.length && !groups.includes(mine)) {
      why.push(`The job is for ${groups.map((g) => GROUP_LABELS[g] || g).join(' / ')}; this student is in "${GROUP_LABELS[mine]}" (${student.program} batch ${student.batch}, final year is ${finalYear()}).`);
    }
    if (job.batch != null && Number(student.batch) !== Number(job.batch)) why.push(`The job is only for the ${job.batch} batch.`);
  }
  // Jobs for specially abled candidates are not shown to anyone else.
  if (job.disability_only && !student.is_disabled) why.push('The job is only for specially abled candidates; this student is not marked as one.');
  return why;
}

// Validates the cycle a job belongs to and which of its programs may apply. Works with db or a transaction.
async function resolveCycle(q, { cycleId, targetPrograms }, { required = false } = {}) {
  if (!cycleId) {
    if (required && Number((await q.one('SELECT COUNT(*) AS n FROM placement_cycles')).n) > 0) throw bad('Choose a cycle for this job');
    return { cycle_id: null, cycle_batch: null, cycle_programs: null, target_programs: null };
  }
  const cycle = await q.one('SELECT * FROM placement_cycles WHERE id = ?', [cycleId]);
  if (!cycle) throw bad('Unknown cycle');
  const own = parseList(cycle.programs);
  const picked = [...new Set((Array.isArray(targetPrograms) ? targetPrograms : parseList(targetPrograms)).map(String))];
  if (picked.some((p) => !own.includes(p))) throw bad(`This cycle only covers ${own.join(' and ')}`);
  return {
    cycle_id: cycle.id, cycle_batch: Number(cycle.batch), cycle_programs: cycle.programs,
    target_programs: picked.length && picked.length < own.length ? picked.join(',') : null,
  };
}

export function jobRoutes(db, config = {}, mailer = null, findAdminEmails = null) {
  const r = Router();
  const attDir = path.resolve(config.storageDir || './storage', 'job-attachments');
  fs.mkdirSync(attDir, { recursive: true });
  const attMax = config.jobAttachmentMaxBytes || 10 * 1024 * 1024;
  // Files are stored under a random name, whatever their type; the original name is only kept for download.
  const attUpload = multer({
    storage: multer.diskStorage({ destination: attDir, filename: (req, file, cb) => cb(null, crypto.randomUUID()) }),
    limits: { fileSize: attMax, files: 10 },
  });
  const dropFile = (name) => (name ? fs.promises.unlink(path.join(attDir, path.basename(name))).catch(() => {}) : Promise.resolve());

  // Choices for the "Who can apply" field, with the batch each group maps to this year.
  r.get('/meta', requireRoles(...ADMIN_ROLES), (req, res) => {
    res.json({ finalYear: finalYear(), groups: groupOptions() });
  });

  // Which batch is in its final year (any signed-in user; the student dashboard uses it).
  r.get('/final-year', (req, res) => res.json({ finalYear: finalYear() }));

  r.get('/companies', requireRoles(...ADMIN_ROLES), async (req, res) => {
    res.json(await db.all('SELECT id, name, website FROM companies ORDER BY name'));
  });

  // Students see open jobs plus whether they can apply. Admins see everything.
  r.get('/', requireStudent, async (req, res) => {
    {
      const student = await db.one(
        'SELECT id, status, eligible_for_placement, banned, cgpa, backlogs, branch, batch, program, is_disabled, eligible_6m_intern, tenth_percent, twelfth_percent, btech_cgpa FROM students WHERE id = ?',
        [req.user.studentId]
      );
      const mine = await db.all('SELECT job_id, status, withdrawn_by_student FROM applications WHERE student_id = ?', [student.id]);
      const applied = new Map(mine.map((a) => [a.job_id, a.status]));
      // A student who withdrew by themselves can apply again (the apply route re-checks the deadline).
      const reopenable = new Set(mine.filter((a) => a.status === 'withdrawn' && a.withdrawn_by_student).map((a) => a.job_id));
      // A student only sees jobs meant for their own group (and batch, when the job names one), plus any job
      // they already applied to.
      const jobs = (await loadAttachments(db, await db.all(`${JOB_SELECT} WHERE j.status = 'open' ORDER BY j.created_at DESC`)))
        .filter((j) => applied.has(j.id) || hiddenReasons(student, j).length === 0);
      const roundRows = jobs.length
        ? await db.all(
            `SELECT * FROM job_rounds WHERE job_id IN (${placeholders(jobs)}) ORDER BY seq`,
            jobs.map((j) => j.id)
          )
        : [];
      const penaltiesFor=await studentPenaltyLookup(db,student.id);
      return res.json(
        await Promise.all(jobs.map(async (j) => {
          const taken = applied.has(j.id) && !reopenable.has(j.id);
          const blockers = taken ? [] : applyBlockers(student, j);
          if (!taken && !blockers.length) blockers.push(...penaltiesFor(j));
          return {
            ...jobDto(j),
            rounds: roundRows.filter((x) => x.job_id === j.id).map(roundDto),
            applicationStatus: applied.get(j.id) || null,
            canApply: !taken && blockers.length === 0,
            blockers,
          };
        }))
      );
    }
  });

  r.get('/manage', requireRoles(...ADMIN_ROLES), async (req, res) => {
    const scope = await cycleScope(db, req.query);
    const jobs = await db.all(`${JOB_SELECT} WHERE 1 = 1${scope.jobSql} ORDER BY j.created_at DESC`, scope.jobArgs);
    const counts = await db.all('SELECT job_id, COUNT(*) AS n FROM applications GROUP BY job_id');
    const cm = new Map(counts.map((c) => [c.job_id, Number(c.n)]));
    res.json(jobs.map((j) => ({ ...jobDto(j), applicantCount: cm.get(j.id) || 0 })));
  });

  r.post('/', requireRoles(...ADMIN_ROLES), async (req, res) => {
    const b = req.body || {};
    const title = requiredStr(b.title, 'Title', 200);
    const companyName = str(b.companyName, 200);
    if (!companyName && !b.companyId) throw bad('Company is required');
    if (!Array.isArray(b.rounds) || b.rounds.length === 0) throw bad('Add at least one round');
    if (b.rounds.length > 12) throw bad('At most 12 rounds');
    const rounds = b.rounds.map(readRound);
    const questions = readQuestions(b.questions);
    const cyc = await resolveCycle(db, b, { required: true });
    const fields = {
      description: str(b.description, 20000),
      location: str(b.location, 200),
      ...readPay(b),
      ctcText: payChanged(b) ? textFromPay(readPay(b)) : str(b.ctcText, 100),
      minCgpa: num(b.minCgpa, 'Minimum CGPA', { min: 0, max: 10 }),
      minCgpaBtech: num(b.minCgpaBtech, 'Minimum CGPA (B.Tech)', { min: 0, max: 10 }),
      minCgpaMtech: num(b.minCgpaMtech, 'Minimum CGPA (M.Tech)', { min: 0, max: 10 }),
      allowedBranchesBtech: branchList(b.allowedBranchesBtech, 'BTech'),
      allowedBranchesMtech: branchList(b.allowedBranchesMtech, 'MTech'),
      ...readMarks(b),
      allowedBranches: branchList(b.allowedBranches),
      maxBacklogs: num(b.maxBacklogs, 'Maximum backlogs', { min: 0, max: 50, int: true }),
      // Inside a cycle the cycle decides who can apply, so the older group list is not used.
      targetGroups: cyc.cycle_id ? null : readGroups(b.targetGroups),
      applyDeadline: toSql(b.applyDeadline),
      ...readPolicy(b),
    };
    const jobId = uid();
    await db.tx(async (t) => {
      let companyId = b.companyId;
      if (companyName) {
        const existing = await t.one('SELECT id FROM companies WHERE name = ?', [companyName]);
        if (existing) companyId = existing.id;
        else {
          companyId = uid();
          await t.run('INSERT INTO companies (id, name, created_at) VALUES (?,?,?)', [companyId, companyName, nowSql()]);
        }
      } else if (!(await t.one('SELECT id FROM companies WHERE id = ?', [companyId]))) {
        throw bad('Unknown company');
      }
      await t.run(
        `INSERT INTO jobs (id, company_id, title, description, location, ctc_text, min_cgpa, max_backlogs, allowed_branches,
                           target_groups, apply_deadline, category, job_type, withdraw_minutes, disability_only, intern_6m,
                           cycle_id, cycle_batch, cycle_programs, target_programs,
                           min_cgpa_btech, min_cgpa_mtech, allowed_branches_btech, allowed_branches_mtech,
                           min_10th_btech, min_12th_btech, min_10th_mtech, min_12th_mtech, min_btech_cgpa_mtech,
                           ctc_min, ctc_max, stipend_min, stipend_max, status, created_by, created_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'draft',?,?)`,
        [jobId, companyId, title, fields.description, fields.location, fields.ctcText, fields.minCgpa, fields.maxBacklogs,
         fields.allowedBranches, fields.targetGroups, fields.applyDeadline, fields.category, fields.jobType, fields.withdrawMinutes, fields.disabilityOnly, fields.intern6m,
         cyc.cycle_id, cyc.cycle_batch, cyc.cycle_programs, cyc.target_programs,
         fields.minCgpaBtech, fields.minCgpaMtech, fields.allowedBranchesBtech, fields.allowedBranchesMtech,
         fields.min_10th_btech, fields.min_12th_btech, fields.min_10th_mtech, fields.min_12th_mtech, fields.min_btech_cgpa_mtech,
         fields.ctc_min, fields.ctc_max, fields.stipend_min, fields.stipend_max, req.user.id, nowSql()]
      );
      for (let i = 0; i < rounds.length; i++) {
        const x = rounds[i];
        await t.run(
          `INSERT INTO job_rounds (id, job_id, seq, name, kind, scheduled_at, venue, status) VALUES (?,?,?,?,?,?,?,?)`,
          [uid(), jobId, i + 1, x.name, x.kind, x.scheduledAt, x.venue, i === 0 ? 'active' : 'pending']
        );
      }
      if (questions?.length) await syncQuestions(t, jobId, questions);
      await audit(t, req.user, 'job.create', 'job', jobId, { title });
    });
    res.status(201).json(jobDto(await db.one(`${JOB_SELECT} WHERE j.id = ?`, [jobId])));
  });

  // Everything the job page shows: the job, its rounds with attendance counts, and the applicant count.
  const jobDetail = async (job) => {
    const rounds = await db.all('SELECT * FROM job_rounds WHERE job_id = ? ORDER BY seq', [job.id]);
    const stats = await db.all(
      `SELECT ar.round_id, ar.attendance, ar.outcome, COUNT(*) AS n
       FROM application_rounds ar JOIN applications a ON a.id = ar.application_id
       WHERE a.job_id = ? AND a.status <> 'withdrawn' GROUP BY ar.round_id, ar.attendance, ar.outcome`,
      [job.id]
    );
    const applicantCount = Number((await db.one("SELECT COUNT(*) AS n FROM applications WHERE job_id = ? AND status <> 'withdrawn'", [job.id])).n);
    return {
      ...jobDto((await loadAttachments(db, [job]))[0]),
      applicantCount,
      rounds: rounds.map((x) => {
        const mine = stats.filter((s) => s.round_id === x.id);
        const sum = (f) => mine.filter(f).reduce((a, s) => a + Number(s.n), 0);
        return {
          ...roundDto(x),
          participants: sum(() => true),
          present: sum((s) => s.attendance === 'present'),
          shortlisted: sum((s) => s.outcome === 'shortlisted'),
        };
      }),
    };
  };

  r.get('/:id', requireRoles(...STAFF_ROLES), async (req, res) => {
    const job = await db.one(`${JOB_SELECT} WHERE j.id = ?`, [req.params.id]);
    if (!job) throw notFound('Job not found');
    if (job.status === 'draft' && !ADMIN_ROLES.includes(req.user.role)) throw notFound('Job not found');
    res.json(await jobDetail(job));
  });

  const reportFile = async (job) => {
    const detail = await jobDetail(job);
    const pdf = jobReportPdf(detail, { fmt: fmtIst, generated: fmtIst(nowSql()), groupLabel: (c) => GROUP_LABELS[c] || c });
    const name = `job-report-${`${job.company_name}-${job.title}`.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80)}.pdf`;
    return { pdf, name };
  };

  // Full job report for admins (everything on the edit page, plus rounds and applicant count).
  r.get('/:id/report.pdf', requireRoles(...ADMIN_ROLES), async (req, res) => {
    const job = await db.one(`${JOB_SELECT} WHERE j.id = ?`, [req.params.id]);
    if (!job) throw notFound('Job not found');
    const { pdf, name } = await reportFile(job);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
    res.send(pdf);
  });

  r.patch('/:id', requireRoles(...ADMIN_ROLES), async (req, res) => {
    const job = await db.one(`${JOB_SELECT} WHERE j.id = ?`, [req.params.id]);
    if (!job) throw notFound('Job not found');
    const b = req.body || {};
    const questions = readQuestions(b.questions);
    let opened = false;
    await db.tx(async (t) => {
      if (b.status !== undefined) {
        if (!['draft', 'open', 'closed'].includes(b.status)) throw bad('Invalid status');
        if (b.status === 'draft' && job.status !== 'draft') throw conflict('A published job cannot go back to draft');
        const willHaveCycle = b.cycleId !== undefined ? !!b.cycleId : !!job.cycle_id;
        if (b.status === 'open' && !willHaveCycle && Number((await t.one('SELECT COUNT(*) AS n FROM placement_cycles')).n) > 0) {
          throw conflict('Put this job in a cycle before opening it.');
        }
        if (b.status === 'open' && job.status === 'closed') {
          const done = await t.one("SELECT COUNT(*) AS n FROM job_rounds WHERE job_id = ? AND status = 'done'", [job.id]);
          if (Number(done.n) > 0) throw conflict('Applications cannot reopen once a round has been finalised');
        }
        opened = b.status === 'open' && job.status === 'draft';
        await t.run('UPDATE jobs SET status = ? WHERE id = ?', [b.status, job.id]);
        await audit(t, req.user, `job.${b.status}`, 'job', job.id);
      }
      const map = {
        title: () => requiredStr(b.title, 'Title', 200),
        description: () => str(b.description, 20000),
        location: () => str(b.location, 200),
        ctc_text: () => str(b.ctcText, 100),
        min_cgpa: () => num(b.minCgpa, 'Minimum CGPA', { min: 0, max: 10 }),
        max_backlogs: () => num(b.maxBacklogs, 'Maximum backlogs', { min: 0, max: 50, int: true }),
        target_groups: () => readGroups(b.targetGroups),
        apply_deadline: () => toSql(b.applyDeadline),
        category: () => readPolicy({ category: b.category }).category,
        min_cgpa_btech: () => num(b.minCgpaBtech, 'Minimum CGPA (B.Tech)', { min: 0, max: 10 }),
        min_cgpa_mtech: () => num(b.minCgpaMtech, 'Minimum CGPA (M.Tech)', { min: 0, max: 10 }),
        ...Object.fromEntries(Object.entries(MARKS).map(([k, col]) => [col, () => readMarks(b)[col]])),
        withdraw_minutes: () => readPolicy({ withdrawMinutes: b.withdrawMinutes }).withdrawMinutes,
        disability_only: () => flag(b.disabilityOnly),
      };
      const present = { title: 'title', description: 'description', location: 'location', ctc_text: 'ctcText',
                        min_cgpa: 'minCgpa', max_backlogs: 'maxBacklogs', target_groups: 'targetGroups', apply_deadline: 'applyDeadline',
                        category: 'category', withdraw_minutes: 'withdrawMinutes',
                        min_cgpa_btech: 'minCgpaBtech', min_cgpa_mtech: 'minCgpaMtech', ...Object.fromEntries(Object.entries(MARKS).map(([k, col]) => [col, k])),
                        disability_only: 'disabilityOnly' };
      for (const [col, key] of Object.entries(present)) {
        if (b[key] !== undefined) await t.run(`UPDATE jobs SET ${col} = ? WHERE id = ?`, [map[col](), job.id]);
      }
      const extra = [];
      if (b.jobType !== undefined || b.intern6m !== undefined) {
        const oldType = job.job_type === 'intern_6m_ft' ? 'intern_6m_ft' : job.intern_6m ? 'intern_6m' : (job.job_type || 'fulltime');
        let nextType = b.jobType !== undefined ? b.jobType : oldType;
        if (b.intern6m !== undefined && b.jobType === undefined) nextType = flag(b.intern6m) ? 'intern_6m' : (SIX_MONTH.includes(oldType) ? 'internship' : oldType);
        const pol = readPolicy({ jobType: nextType, intern6m: b.jobType === undefined ? undefined : b.intern6m });
        await t.run('UPDATE jobs SET job_type = ?, intern_6m = ? WHERE id = ?', [pol.jobType, pol.intern6m, job.id]);
        if (pol.jobType !== oldType) extra.push('jobType');
      }
      if (payChanged(b)) {
        const p = readPay(b, job);
        await t.run('UPDATE jobs SET ctc_min = ?, ctc_max = ?, stipend_min = ?, stipend_max = ?, ctc_text = ? WHERE id = ?',
          [p.ctc_min, p.ctc_max, p.stipend_min, p.stipend_max, textFromPay(p), job.id]);
        extra.push('pay');
      }
      for (const [col, key, prog] of [['allowed_branches_btech', 'allowedBranchesBtech', 'BTech'], ['allowed_branches_mtech', 'allowedBranchesMtech', 'MTech']]) {
        if (b[key] !== undefined) { await t.run(`UPDATE jobs SET ${col} = ? WHERE id = ?`, [branchList(b[key], prog), job.id]); extra.push(key); }
      }
      if (b.allowedBranches !== undefined) {
        await t.run('UPDATE jobs SET allowed_branches = ? WHERE id = ?', [branchList(b.allowedBranches), job.id]);
      }
      if (b.cycleId !== undefined || b.targetPrograms !== undefined) {
        const nextCycle = b.cycleId !== undefined ? (b.cycleId || null) : job.cycle_id;
        if (b.cycleId !== undefined && nextCycle !== (job.cycle_id || null)) {
          if (!nextCycle) throw bad('A job has to stay in a cycle');
          const apps = await t.all('SELECT a.id, s.batch, s.program, s.roll_number FROM applications a JOIN students s ON s.id = a.student_id WHERE a.job_id = ?', [job.id]);
          if (job.cycle_id && apps.length) throw conflict('This job already has applicants, so it cannot move to another cycle.');
          const target = await t.one('SELECT * FROM placement_cycles WHERE id = ?', [nextCycle]);
          if (!target) throw bad('Unknown cycle');
          const outside = apps.filter((a) => !inCycle(a, target));
          if (outside.length) throw conflict(`${outside.length} applicant(s) are not in the "${target.name}" cycle (for example ${outside[0].roll_number}), so the job cannot be moved there.`);
        }
        const cyc = await resolveCycle(t, { cycleId: nextCycle, targetPrograms: b.targetPrograms !== undefined ? b.targetPrograms : parseList(job.target_programs) });
        await t.run('UPDATE jobs SET cycle_id = ?, cycle_batch = ?, cycle_programs = ?, target_programs = ? WHERE id = ?',
          [cyc.cycle_id, cyc.cycle_batch, cyc.cycle_programs, cyc.target_programs, job.id]);
        if (cyc.cycle_id) await t.run('UPDATE jobs SET target_groups = NULL, batch = NULL WHERE id = ?', [job.id]);
      }
      if (questions) await syncQuestions(t, job.id, questions);
      const changed = [...Object.entries(present).filter(([, key]) => b[key] !== undefined).map(([, key]) => key), ...extra];
      if (b.allowedBranches !== undefined) changed.push('allowedBranches');
      if (b.cycleId !== undefined) changed.push('cycleId');
      if (questions) changed.push('questions');
      if (b.targetPrograms !== undefined) changed.push('targetPrograms');
      if (changed.length) await audit(t, req.user, 'job.update', 'job', job.id, { fields: changed });
      if (opened) {
        const fresh = await t.one(`${JOB_SELECT} WHERE j.id = ?`, [job.id]);
        const pool = await t.all(
          `SELECT s.id, s.status, s.eligible_for_placement, s.banned, s.cgpa, s.backlogs, s.branch, s.batch, s.program, s.is_disabled, s.eligible_6m_intern, s.tenth_percent, s.twelfth_percent, s.btech_cgpa
           FROM students s WHERE s.purged_at IS NULL`
        );
        await consumeDebarments(t, fresh);
        const penalised = await loadPenaltyIndex(t, fresh);
        const eligible = pool.filter((st) => applyBlockers(st, { ...fresh, status: 'open' }).length === 0 && penalised(st.id).length === 0);
        for (const s of eligible) {
          await queueNotification(
            t, s.id, `New opening: ${job.title} at ${job.company_name}`,
            `${job.company_name} is hiring for ${job.title}. Sign in to the placement portal to apply.`
          );
        }
      }
    });
    res.json(jobDto(await db.one(`${JOB_SELECT} WHERE j.id = ?`, [job.id])));
    // Once a job opens for students, every admin (not super admins) gets the report by email.
    // This runs after the reply, and a mail problem never fails the request.
    if (opened) {
      try {
        const to = findAdminEmails ? await findAdminEmails() : [];
        if (mailer?.sendMail && to.length) {
          const fresh = await db.one(`${JOB_SELECT} WHERE j.id = ?`, [job.id]);
          const { pdf, name } = await reportFile(fresh);
          await mailer.sendMail(
            to,
            `Job opened: ${fresh.title} at ${fresh.company_name}`,
            `${fresh.title} at ${fresh.company_name} is now open for students. ${req.user.email ? `Opened by ${req.user.email}. ` : ''}The full job report is attached.`,
            [{ filename: name, content: pdf, contentType: 'application/pdf' }]
          );
        }
      } catch (e) { console.error('job-open email failed:', e.message); }
    }
  });

  // Any number of attachments per job, any file type (at most 10 per job, 10 MB each).
  r.post('/:id/attachments', requireRoles(...ADMIN_ROLES), attUpload.array('files', 10), async (req, res) => {
    const files = req.files || [];
    const dropAll = () => Promise.all(files.map((f) => dropFile(f.filename)));
    const job = await db.one('SELECT id FROM jobs WHERE id = ?', [req.params.id]);
    if (!files.length) throw bad('Attach one or more files in the "files" field');
    if (!job) { await dropAll(); throw notFound('Job not found'); }
    const have = Number((await db.one('SELECT COUNT(*) AS n FROM placement_job_attachments WHERE job_id = ?', [job.id])).n);
    if (have + files.length > 10) { await dropAll(); throw conflict(`A job can have at most 10 attachments (it has ${have}).`); }
    const added = [];
    await db.tx(async (t) => {
      for (const f of files) {
        // Browsers send the file name as latin1 bytes; decode it back to the real text.
        const name = (Buffer.from(f.originalname, 'latin1').toString('utf8') || 'attachment').replace(/[\\/\r\n"]/g, '_').slice(0, 200);
        const id = uid();
        await t.run('INSERT INTO placement_job_attachments (id, job_id, file_name, stored_name, size_bytes, created_at) VALUES (?,?,?,?,?,?)', [id, job.id, name, f.filename, f.size, nowSql()]);
        added.push({ id, name, size: f.size });
      }
      await audit(t, req.user, 'job.attachment', 'job', job.id, { files: added.map((a) => a.name) });
    });
    res.status(201).json(added);
  });

  r.delete('/:id/attachments/:attId', requireRoles(...ADMIN_ROLES), async (req, res) => {
    const a = await db.one('SELECT * FROM placement_job_attachments WHERE id = ? AND job_id = ?', [req.params.attId, req.params.id]);
    if (!a) throw notFound('Attachment not found');
    await db.tx(async (t) => {
      await t.run('DELETE FROM placement_job_attachments WHERE id = ?', [a.id]);
      await audit(t, req.user, 'job.attachment_remove', 'job', a.job_id, { name: a.file_name });
    });
    await dropFile(a.stored_name);
    res.json({ ok: true });
  });

  // A student uploads the file for a "file" question before applying; the apply request then names the returned id.
  r.post('/:id/answer-file', requireStudent, attUpload.single('file'), async (req, res) => {
    const file = req.file;
    try {
      if (!file) throw bad('Choose a file to upload');
      const original = path.basename(String(file.originalname || 'file')).slice(0, 255);
      if (!ANSWER_FILE_EXT.has(path.extname(original).toLowerCase())) throw bad('Upload a PDF, image (PNG or JPG) or Word file');
      const job = await db.one('SELECT id FROM jobs WHERE id = ? AND status = ?', [req.params.id, 'open']);
      if (!job) throw notFound('This job is not open');
      const id = crypto.randomUUID();
      await db.run('INSERT INTO placement_answer_files (id, job_id, student_id, file_name, stored_name, size_bytes, created_at) VALUES (?,?,?,?,?,?,?)',
        [id, job.id, req.user.studentId, original, file.filename, file.size, nowSql()]);
      res.status(201).json({ id, name: original, size: file.size });
    } catch (e) {
      await dropFile(file?.filename);
      throw e;
    }
  });

  // Admins download a file a student uploaded as an answer.
  r.get('/:id/answer-files/:fileId', requireRoles(...ADMIN_ROLES), async (req, res) => {
    const f = await db.one('SELECT * FROM placement_answer_files WHERE id = ? AND job_id = ?', [req.params.fileId, req.params.id]);
    if (!f) throw notFound('No such file');
    const full = path.join(attDir, path.basename(f.stored_name));
    if (!fs.existsSync(full)) throw notFound('The file is missing');
    const enc = encodeURIComponent(f.file_name || 'answer');
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Disposition', `attachment; filename="${enc}"; filename*=UTF-8''${enc}`);
    res.sendFile(full);
  });

  // Admins always; students only for a job they can see or already applied to.
  r.get('/:id/attachments/:attId', async (req, res) => {
    const a = await db.one('SELECT * FROM placement_job_attachments WHERE id = ? AND job_id = ?', [req.params.attId, req.params.id]);
    const job = a && await db.one(`${JOB_SELECT} WHERE j.id = ?`, [req.params.id]);
    if (!a || !job) throw notFound('No attachment');
    if (!ADMIN_ROLES.includes(req.user.role)) {
      if (!req.user.studentId) throw notFound('No attachment');
      const student = await db.one(
        'SELECT id, status, eligible_for_placement, banned, cgpa, backlogs, branch, batch, program, is_disabled, eligible_6m_intern, tenth_percent, twelfth_percent, btech_cgpa FROM students WHERE id = ?',
        [req.user.studentId]
      );
      const applied = await db.one('SELECT id FROM applications WHERE job_id = ? AND student_id = ?', [job.id, req.user.studentId]);
      if (!student || (!applied && hiddenReasons(student, job).length)) throw notFound('No attachment');
    }
    const full = path.join(attDir, path.basename(a.stored_name));
    if (!fs.existsSync(full)) throw notFound('The attachment file is missing');
    // Always a download, never rendered by the browser, so an uploaded HTML or SVG file cannot run on this site.
    const enc = encodeURIComponent(a.file_name || 'attachment');
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Disposition', `attachment; filename="${enc}"; filename*=UTF-8''${enc}`);
    res.sendFile(full);
  });

  // Delete a job and everything under it. Refused while a student holds an accepted offer; refused for jobs
  // with applicants unless the caller passes ?force=1 (the UI asks the admin to confirm first).
  r.delete('/:id', requireRoles(...ADMIN_ROLES), async (req, res) => {
    const job = await db.one(`${JOB_SELECT} WHERE j.id = ?`, [req.params.id]);
    if (!job) throw notFound('Job not found');
    const applicants = Number((await db.one('SELECT COUNT(*) AS n FROM applications WHERE job_id = ?', [job.id])).n);
    const accepted = Number((await db.one("SELECT COUNT(*) AS n FROM offers WHERE job_id = ? AND status = 'accepted'", [job.id])).n);
    if (accepted > 0) throw conflict('A student has accepted an offer for this job. Rescind that offer before deleting the job.');
    if (applicants > 0 && req.query.force !== '1') throw conflict(`This job has ${applicants} application(s). Confirm to delete them too.`);
    const stored = (await db.all('SELECT stored_name FROM placement_job_attachments WHERE job_id = ?', [job.id])).map((x) => x.stored_name);
    await db.tx(async (t) => {
      await t.run('DELETE FROM placement_job_attachments WHERE job_id = ?', [job.id]);
      await t.run('DELETE FROM placement_job_questions WHERE job_id = ?', [job.id]);
      await t.run('UPDATE penalty_cases SET application_id = NULL WHERE application_id IN (SELECT id FROM applications WHERE job_id = ?)', [job.id]);
      await t.run('UPDATE penalty_cases SET job_id = NULL WHERE job_id = ?', [job.id]);
      await t.run('DELETE FROM penalty_debarred_jobs WHERE job_id = ?', [job.id]);
      await t.run('DELETE FROM application_rounds WHERE application_id IN (SELECT id FROM applications WHERE job_id = ?)', [job.id]);
      await t.run('DELETE FROM offers WHERE job_id = ?', [job.id]);
      await t.run('DELETE FROM applications WHERE job_id = ?', [job.id]);
      await t.run('DELETE FROM attendance_attempts WHERE session_id IN (SELECT s.id FROM attendance_sessions s JOIN job_rounds r ON r.id = s.round_id WHERE r.job_id = ?)', [job.id]);
      await t.run('DELETE FROM attendance_sessions WHERE round_id IN (SELECT id FROM job_rounds WHERE job_id = ?)', [job.id]);
      await t.run('UPDATE duties SET round_id = NULL WHERE round_id IN (SELECT id FROM job_rounds WHERE job_id = ?)', [job.id]);
      await t.run('DELETE FROM job_rounds WHERE job_id = ?', [job.id]);
      await t.run('DELETE FROM jobs WHERE id = ?', [job.id]);
      await audit(t, req.user, 'job.delete', 'job', job.id, { title: job.title, company: job.company_name, applications: applicants });
    });
    await Promise.all(stored.map(dropFile));
    res.json({ ok: true });
  });

  // Edit a round: name, type, date and time, venue. Moving the date or venue of a round that has not finished
  // tells everyone who is still in the job.
  r.patch('/rounds/:roundId', requireRoles(...ADMIN_ROLES), async (req, res) => {
    const round = await db.one('SELECT * FROM job_rounds WHERE id = ?', [req.params.roundId]);
    if (!round) throw notFound('Round not found');
    const b = req.body || {};
    const sets = []; const vals = [];
    if (b.name !== undefined) { sets.push('name = ?'); vals.push(requiredStr(b.name, 'Name', 200)); }
    if (b.kind !== undefined) {
      if (!ROUND_KINDS.includes(b.kind)) throw bad(`Type must be one of ${ROUND_KINDS.join(', ')}`);
      sets.push('kind = ?'); vals.push(b.kind);
    }
    if (b.scheduledAt !== undefined) { sets.push('scheduled_at = ?'); vals.push(toSql(b.scheduledAt)); }
    if (b.venue !== undefined) { sets.push('venue = ?'); vals.push(str(b.venue, 200)); }
    if (sets.length) {
      const whenChanged = b.scheduledAt !== undefined && (toSql(b.scheduledAt) || null) !== (round.scheduled_at || null);
      const venueChanged = b.venue !== undefined && (str(b.venue, 200) || null) !== (round.venue || null);
      await db.tx(async (t) => {
        await t.run(`UPDATE job_rounds SET ${sets.join(', ')} WHERE id = ?`, [...vals, round.id]);
        await audit(t, req.user, 'round.update', 'job', round.job_id, { roundId: round.id, fields: Object.keys(b) });
        if ((whenChanged || venueChanged) && round.status !== 'done') {
          const info = await t.one('SELECT j.title, c.name AS company FROM jobs j JOIN companies c ON c.id = j.company_id WHERE j.id = ?', [round.job_id]);
          const fresh = await t.one('SELECT * FROM job_rounds WHERE id = ?', [round.id]);
          const people = await t.all("SELECT DISTINCT student_id FROM applications WHERE job_id = ? AND status = 'active'", [round.job_id]);
          for (const p of people) {
            await queueNotification(
              t, p.student_id, `Schedule update: ${info.company} - ${fresh.name}`,
              `${info.company} (${info.title}), ${fresh.name}: ${fresh.scheduled_at ? `now on ${fmtIst(fresh.scheduled_at)}` : 'date to be announced'}${fresh.venue ? `, venue ${fresh.venue}` : ''}.`
            );
          }
        }
      });
    }
    res.json(roundDto(await db.one('SELECT * FROM job_rounds WHERE id = ?', [round.id])));
  });

  // Add a further round at the end, only while the final round is not finished.
  r.post('/:id/rounds', requireRoles(...ADMIN_ROLES), async (req, res) => {
    const job = await db.one('SELECT * FROM jobs WHERE id = ?', [req.params.id]);
    if (!job) throw notFound('Job not found');
    const x = readRound(req.body || {}, 0);
    const id = uid();
    await db.tx(async (t) => {
      const last = await t.one('SELECT seq, status FROM job_rounds WHERE job_id = ? ORDER BY seq DESC LIMIT 1', [job.id]);
      if (last && last.status === 'done') throw conflict('The last round is already finalised');
      await t.run(
        `INSERT INTO job_rounds (id, job_id, seq, name, kind, scheduled_at, venue, status) VALUES (?,?,?,?,?,?,?,'pending')`,
        [id, job.id, (last?.seq || 0) + 1, x.name, x.kind, x.scheduledAt, x.venue]
      );
      await audit(t, req.user, 'round.add', 'job', job.id, { name: x.name });
    });
    res.status(201).json(roundDto(await db.one('SELECT * FROM job_rounds WHERE id = ?', [id])));
  });

  // Every student who meets this job's rules (cycle, programs, CGPA, marks, branches, penalties...), and whether they applied.
  // Timing is ignored, so this also works for a draft job or one past its deadline.
  r.get('/:id/eligible', requireRoles(...ADMIN_ROLES), async (req, res) => {
    const job = await db.one(`${JOB_SELECT} WHERE j.id = ?`, [req.params.id]);
    if (!job) throw notFound('Job not found');
    const probe = { ...job, status: 'open', apply_deadline: null };
    const pool = await db.all(
      `SELECT s.id, s.roll_number, s.name, s.email, s.status, s.eligible_for_placement, s.banned, s.cgpa, s.backlogs, s.branch, s.batch, s.program,
              s.is_disabled, s.eligible_6m_intern, s.tenth_percent, s.twelfth_percent, s.btech_cgpa
       FROM students s WHERE s.purged_at IS NULL ORDER BY s.roll_number`
    );
    const penalised = await loadPenaltyIndex(db, probe);
    const applied = new Map((await db.all('SELECT student_id, status FROM applications WHERE job_id = ?', [job.id])).map((a) => [a.student_id, a.status]));
    const rows = pool
      .filter((st) => applyBlockers(st, probe).length === 0 && penalised(st.id).length === 0)
      .map((st) => ({
        id: st.id, rollNo: st.roll_number, name: st.name, email: st.email, branch: st.branch, program: st.program, batch: st.batch,
        cgpa: st.cgpa == null ? null : Number(st.cgpa), applicationStatus: applied.get(st.id) || null,
      }));
    res.json(rows);
  });

  r.get('/:id/applications', requireRoles(...ADMIN_ROLES), async (req, res) => {
    const rows = await db.all(
      `SELECT a.id, a.status, a.current_round_seq, a.applied_at, a.resume_id, a.withdraw_comment, a.answers,
              s.id AS student_id, s.roll_number, s.branch, s.cgpa, s.name, s.email
       FROM applications a JOIN students s ON s.id = a.student_id
       WHERE a.job_id = ? ORDER BY s.roll_number`,
      [req.params.id]
    );
    const ars = await db.all(
      `SELECT ar.application_id, ar.round_id, ar.attendance, ar.outcome FROM application_rounds ar
       JOIN applications a ON a.id = ar.application_id WHERE a.job_id = ?`,
      [req.params.id]
    );
    res.json(
      rows.map((a) => ({
        id: a.id,
        status: a.status,
        currentRoundSeq: a.current_round_seq,
        appliedAt: a.applied_at,
        resumeId: a.resume_id,
        withdrawComment: a.withdraw_comment,
        answers: a.answers ? JSON.parse(a.answers) : [],
        student: { id: a.student_id, rollNo: a.roll_number, name: a.name, email: a.email, branch: a.branch,
                   cgpa: a.cgpa == null ? null : Number(a.cgpa) },
        rounds: ars.filter((x) => x.application_id === a.id)
          .map((x) => ({ roundId: x.round_id, attendance: x.attendance, outcome: x.outcome })),
      }))
    );
  });

  return r;
}
