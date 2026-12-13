import bcrypt from "bcrypt";
import db from "../config/db.js";
import studentDb from "../config/studentDb.js";
import { parse } from "csv-parse/sync";
import fs from "node:fs";
import path from "node:path";
import { canonicalBranch, BRANCHES_BY_PROGRAM } from "./branches.js";

const STUDENT_FIELDS = [
  "name", "email", "batch", "program", "branch", "cgpa",
  "backlogs", "eligible_for_placement", "ineligibility_reason",
  "ineligibility_comment", "tenth_percent", "twelfth_percent", "btech_cgpa",
  "is_disabled", "eligible_6m_intern",
];

const normalizeBoolean = (value) => {
  if (typeof value === "boolean") return value;
  if (["true", "1", "yes", "on"].includes(String(value).toLowerCase())) return true;
  if (["false", "0", "no", "off"].includes(String(value).toLowerCase())) return false;
  return null;
};

const buildStudentUpdate = (fields) => {
  const normalizedFields = { ...fields };
  if (normalizedFields.eligible_for_placement !== undefined) {
    const eligible = normalizeBoolean(normalizedFields.eligible_for_placement);
    if (eligible === null) throw new Error("eligible_for_placement must be true or false");
    normalizedFields.eligible_for_placement = eligible;
    if (eligible && normalizedFields.ineligibility_reason === undefined) {
      normalizedFields.ineligibility_reason = null;
      normalizedFields.ineligibility_comment = null;
    } else if (!eligible && normalizedFields.ineligibility_reason === undefined) {
      normalizedFields.ineligibility_reason = "Other";
    }
  }
  for (const flagField of ["is_disabled", "eligible_6m_intern"]) {
    if (normalizedFields[flagField] === undefined || normalizedFields[flagField] === "") continue;
    const v = normalizeBoolean(normalizedFields[flagField]);
    if (v === null) throw new Error(`${flagField} must be true or false`);
    normalizedFields[flagField] = v ? 1 : 0;
  }
  for (const [field, max] of [["tenth_percent", 100], ["twelfth_percent", 100], ["btech_cgpa", 10]]) {
    const raw = normalizedFields[field];
    if (raw === undefined || raw === null || String(raw).trim() === "") continue;
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0 || n > max) throw new Error(`${field} must be between 0 and ${max}`);
  }
  const updates = [];
  const values = [];
  for (const field of STUDENT_FIELDS) {
    if (normalizedFields[field] === undefined) continue;
    let value = normalizedFields[field];
    if (typeof value === "string") value = value.trim();
    if (field === "email") value = String(value).toLowerCase();
    if (field === "branch") {
      const exact = canonicalBranch(value);
      if (!exact) throw new Error(`Invalid branch: ${value}`);
      value = exact;
    }
    if (["batch", "backlogs"].includes(field)) value = Number(value);
    if (["cgpa", "tenth_percent", "twelfth_percent", "btech_cgpa"].includes(field) && value !== "" && value !== null) value = Number(value);
    updates.push(`${field} = ?`);
    values.push(value === "" ? null : value);
  }
  if (!updates.length) throw new Error("At least one student field is required");
  return { updates, values };
};

export const searchStudents = async ({ query = "", page = 1, limit = 50 } = {}) => {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 50));
  const like = `%${String(query).trim()}%`;
  const where = query
    ? "WHERE roll_number ILIKE ? OR name ILIKE ? OR email ILIKE ?"
    : "";
  const params = query ? [like, like, like] : [];
  const [[count]] = await studentDb.execute(
    `SELECT COUNT(*) AS total FROM students ${where}`, params
  );
  const [students] = await studentDb.execute(
    `SELECT id, roll_number, name, email, batch, program, branch, cgpa,
      backlogs, eligible_for_placement, ineligibility_reason,
      ineligibility_comment, banned, ban_reason, created_at, updated_at,
      tenth_percent, twelfth_percent, btech_cgpa, is_disabled, eligible_6m_intern
     FROM students ${where} ORDER BY roll_number ASC LIMIT ? OFFSET ?`,
    [...params, safeLimit, (safePage - 1) * safeLimit]
  );
  return { students, total: count.total, page: safePage, limit: safeLimit };
};

export const updateStudent = async (identifier, fields) => {
  const { updates, values } = buildStudentUpdate(fields);
  const connection = await studentDb.getConnection();
  try {
    await connection.beginTransaction();
    const [existing] = await connection.execute(
      "SELECT id, email FROM students WHERE id::text = ? OR lower(roll_number) = lower(?) LIMIT 1",
      [identifier, identifier]
    );
    if (!existing.length) throw new Error("Student not found");
    const student = existing[0];
    // The branch has to belong to the student's program (the new one when both change together).
    if (fields.branch !== undefined || fields.program !== undefined) {
      const [cur] = await connection.execute("SELECT program, branch FROM students WHERE id = ?", [student.id]);
      const program = String(fields.program ?? cur[0].program).trim();
      const branch = String(fields.branch ?? cur[0].branch);
      if (!canonicalBranch(branch, program)) {
        throw new Error(`Branch "${branch}" is not a ${program} branch. Allowed: ${(BRANCHES_BY_PROGRAM[program] || []).join(", ")}`);
      }
    }
    await connection.execute(
      `UPDATE students SET ${updates.join(", ")} WHERE id = ?`,
      [...values, student.id]
    );
    if (fields.email !== undefined) {
      await connection.execute("UPDATE users SET email = ? WHERE lower(email) = lower(?)", [
        String(fields.email).trim().toLowerCase(), student.email,
      ]);
    }
    await connection.commit();
    const [updated] = await connection.execute("SELECT * FROM students WHERE id = ?", [student.id]);
    return updated[0];
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

export const bulkUpdateStudents = async (records) => {
  if (!records.length) throw new Error("No students were provided");
  const results = [];
  const errors = [];
  for (let i = 0; i < records.length; i++) {
    const row = records[i];
    if (!String(row.roll_number || "").trim()) {
      errors.push({ rowNumber: i + 2, errors: ["Roll number is required"] });
      continue;
    }
    try {
      const { roll_number, ...fields } = row;
      results.push(await updateStudent(roll_number.trim(), fields));
    } catch (error) {
      errors.push({ rowNumber: i + 2, roll_number, errors: [error.message] });
    }
  }
  return { success: errors.length === 0, updated: results.length, total: records.length, students: results, errors };
};

export const bulkUpdateStudentsFromCSV = async (buffer) => {
  const records = parse(buffer.toString("utf8"), { columns: true, skip_empty_lines: true, trim: true });
  return bulkUpdateStudents(records);
};

export const setStudentBan = async (identifier, banned, reason = null) => {
  if (banned && !String(reason || "").trim()) {
    throw new Error("A reason is required when banning a student");
  }
  const [students] = await studentDb.execute(
    "SELECT id FROM students WHERE id::text = ? OR lower(roll_number) = lower(?) LIMIT 1", [identifier, identifier]
  );
  if (!students.length) throw new Error("Student not found");
  const values = banned
    ? [true, reason?.trim() || null, false, "Ban", reason?.trim() || null, students[0].id]
    : [false, null, true, null, null, students[0].id];
  await studentDb.execute(
    `UPDATE students SET banned = ?, ban_reason = ?, eligible_for_placement = ?,
      ineligibility_reason = ?, ineligibility_comment = ? WHERE id = ?`, values
  );
  const [updated] = await studentDb.execute("SELECT * FROM students WHERE id = ?", [students[0].id]);
  return updated[0];
};

export const createAdmin = async (email, password) => {
  const [existingUsers] = await db.execute(
    "SELECT id FROM users WHERE lower(email) = lower(?)",
    [email]
  );

  if (existingUsers.length > 0) {
    throw new Error("Email already exists");
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const [result] = await db.execute(
    "INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?) RETURNING id",
    [email, passwordHash, "admin"]
  );

  return {
    id: result.insertId,
    email,
    role: "admin",
  };
};

export const getAdmins = async () => {
  const [admins] = await db.execute(
    `SELECT id, email, role, created_at, activated_at
     FROM users
     WHERE role IN ('admin', 'super_admin')
     ORDER BY array_position(ARRAY['student','scp','placecom','admin','super_admin'], role) DESC, email ASC`
  );

  return admins;
};

/*
 * Get all student-related users for role management.
 *
 * The auth database contains:
 * - email
 * - role
 *
 * The student database contains:
 * - name
 * - roll number
 * - branch
 * - CGPA
 */
export const getStudentsForRoleManagement = async () => {
  const [users] = await db.execute(
    `
    SELECT
      id,
      email,
      role,
      activated_at,
      created_at
    FROM users
    WHERE role IN ('student', 'placecom', 'scp')
    ORDER BY email ASC
    `
  );

  return users;
};

/*
 * Change a student's role.
 *
 * Only student-related roles can be assigned here.
 * Admin and super_admin accounts cannot be modified
 * through this endpoint.
 */
export const updateStudentRole = async (userId, role) => {
  const allowedRoles = [
    "student",
    "placecom",
    "scp",
  ];

  if (!allowedRoles.includes(role)) {
    throw new Error("Invalid student role");
  }

  const [users] = await db.execute(
    `
    SELECT
      id,
      email,
      role
    FROM users
    WHERE id = ?
    LIMIT 1
    `,
    [userId]
  );

  if (users.length === 0) {
    throw new Error("User not found");
  }

  const user = users[0];

  if (
    !["student", "placecom", "scp"].includes(
      user.role
    )
  ) {
    throw new Error(
      "Only student, PlaceCom and SCP accounts can be modified"
    );
  }

  await db.execute(
    `
    UPDATE users
    SET role = ?
    WHERE id = ?
    `,
    [role, userId]
  );

  return {
    id: user.id,
    email: user.email,
    previous_role: user.role,
    role,
  };
};
// ---------------------------------------------------------------------------------------------
// Delete a student. Removes the login, the student row and everything placement-related that points
// at them (applications, round progress, offers, resumes and their files). Duties assigned to the
// student are removed by the database (ON DELETE CASCADE). Every deletion is written to the audit log.
// ---------------------------------------------------------------------------------------------
const loadStudentForDelete = async (identifier) => {
  const [rows] = await studentDb.execute(
    "SELECT id, roll_number, name, email FROM students WHERE id::text = ? OR lower(roll_number) = lower(?) LIMIT 1", [identifier, identifier]
  );
  if (!rows.length) throw new Error("Student not found");
  return rows[0];
};

export const getStudentDeleteImpact = async (identifier) => {
  const student = await loadStudentForDelete(identifier);
  const one = async (sql) => Number((await studentDb.execute(sql, [student.id]))[0][0].n);
  return {
    student,
    applications: await one("SELECT COUNT(*) AS n FROM applications WHERE student_id = ?"),
    offers: await one("SELECT COUNT(*) AS n FROM offers WHERE student_id = ?"),
    acceptedOffers: await one("SELECT COUNT(*) AS n FROM offers WHERE student_id = ? AND status = 'accepted'"),
    resumes: await one("SELECT COUNT(*) AS n FROM resumes WHERE student_id = ?"),
    duties: await one("SELECT COUNT(*) AS n FROM duties WHERE assigned_to_student_id = ?"),
  };
};

export const deleteStudent = async (identifier, actor = {}) => {
  const student = await loadStudentForDelete(identifier);
  let actorEmail = actor.email || null;
  if (!actorEmail && actor.userId) {
    const [u] = await db.execute("SELECT email FROM users WHERE id = ? LIMIT 1", [actor.userId]);
    actorEmail = u[0]?.email || null;
  }
  const [resumes] = await studentDb.execute("SELECT stored_name FROM resumes WHERE student_id = ?", [student.id]);

  const conn = await studentDb.getConnection();
  try {
    await conn.beginTransaction();
    const id = student.id;
    await conn.execute("DELETE FROM penalty_debarred_jobs WHERE case_id IN (SELECT id FROM penalty_cases WHERE student_id = ?)", [id]);
    await conn.execute("DELETE FROM penalty_events WHERE case_id IN (SELECT id FROM penalty_cases WHERE student_id = ?)", [id]);
    await conn.execute("DELETE FROM penalty_cases WHERE student_id = ?", [id]);
    await conn.execute("DELETE FROM application_rounds WHERE application_id IN (SELECT id FROM applications WHERE student_id = ?)", [id]);
    await conn.execute("DELETE FROM offers WHERE student_id = ?", [id]);
    await conn.execute("DELETE FROM attendance_attempts WHERE student_id = ?", [id]);
    await conn.execute("DELETE FROM placement_notifications WHERE student_id = ?", [id]);
    await conn.execute("DELETE FROM applications WHERE student_id = ?", [id]);
    await conn.execute("DELETE FROM resumes WHERE student_id = ?", [id]);
    await conn.execute("DELETE FROM students WHERE id = ?", [id]); // duties go with it (ON DELETE CASCADE)
    await conn.execute(
      `INSERT INTO placement_audit_log (id, actor_email, action, entity, entity_id, detail, created_at)
       VALUES (gen_random_uuid()::text, ?, 'student.delete', 'student', ?, ?, timezone('UTC', statement_timestamp()))`,
      [actorEmail || null, String(id), JSON.stringify({ roll: student.roll_number, name: student.name, email: student.email })]
    );
    await conn.execute("DELETE FROM users WHERE lower(email) = lower(?)", [student.email]);
    await conn.commit();
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }

  const dir = path.resolve(process.env.STORAGE_DIR || "./storage", "resumes");
  for (const r of resumes) {
    try { fs.unlinkSync(path.join(dir, path.basename(r.stored_name))); } catch { /* already gone */ }
  }
  return student;
};
