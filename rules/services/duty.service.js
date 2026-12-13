import authPool from "../config/db.js";
import studentPool from "../config/studentDb.js";
import crypto from "crypto";

export const DUTY_SHIFTS = ["shift1", "shift2", "whole_shift"];
export const DUTY_TYPES = ["PPT", "Test", "Interview", "Other"];

// Names of the other people assigned to the same duty (same duty_group_id).
const CO_ASSIGNEES_SQL = `
  (SELECT string_agg(s2.name, ', ' ORDER BY s2.name)
   FROM duties d2
   JOIN students s2 ON s2.id = d2.assigned_to_student_id
   WHERE d2.duty_group_id = d.duty_group_id AND d2.id <> d.id) AS co_assignees`;

export const resolveDutyUserEmail = async (userId) => {
  const [users] = await authPool.execute(
    "SELECT email FROM users WHERE id = ? LIMIT 1",
    [userId]
  );

  if (!users[0]?.email) {
    throw new Error("Authenticated account could not be identified");
  }

  return users[0].email;
};

/*
 * Get all members who can perform PlaceCom duties.
 */
export const getPlaceComMembers = async () => {
  const [members] = await authPool.execute(
    `
    SELECT
      u.id AS user_id,
      u.email,
      s.id AS student_id,
      s.roll_number,
      s.name,
      s.batch,
      s.program,
      s.branch
    FROM users u
    LEFT JOIN anthropod_students.students s
      ON lower(s.email) = lower(u.email)
    WHERE u.role IN ('placecom', 'scp')
    ORDER BY s.name ASC, u.email ASC
    `
  );

  for (const member of members) {
    if (!member.student_id) {
      member.total_duties = 0;
      member.completed_duties = 0;
      member.pending_duties = 0;
      member.total_duty_hours = 0;
      continue;
    }

    const [stats] = await studentPool.execute(
      `
      SELECT
        COUNT(*) AS total_duties,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END)
          AS completed_duties,
        SUM(CASE WHEN status = 'assigned' THEN 1 ELSE 0 END)
          AS pending_duties,
        COALESCE(SUM(total_duty_hours), 0)
          AS total_duty_hours
      FROM duties
      WHERE assigned_to_student_id = ?
      `,
      [member.student_id]
    );

    member.total_duties = Number(stats[0]?.total_duties || 0);
    member.completed_duties = Number(stats[0]?.completed_duties || 0);
    member.pending_duties = Number(stats[0]?.pending_duties || 0);
    member.total_duty_hours = Number(stats[0]?.total_duty_hours || 0);
  }

  return members;
};

/*
 * Assign a new duty.
 *
 * SCP only supplies:
 * company
 * HR details
 * duty type
 * date
 * PlaceCom or SCP member
 */
export const assignDuty = async ({
  assignments,
  assignedByEmail,
  assignedByUserId,
  companyName,
  hrName,
  hrContact,
  dutyType,
  dutyTypeOther,
  dutyDate,
  roundId,
}) => {
  // assignments: [{ studentId, shift }] - each member gets their own shift.
  if (!Array.isArray(assignments) || assignments.length === 0) {
    throw new Error("At least one PlaceCom or SCP member is required");
  }

  const seen = new Set();
  const list = assignments.map((a) => ({
    studentId: Number(a?.studentId),
    shift: a?.shift,
  }));

  for (const { studentId, shift } of list) {
    if (!Number.isInteger(studentId) || studentId <= 0) {
      throw new Error("Every assignment needs a valid member");
    }
    if (seen.has(studentId)) {
      throw new Error("The same member cannot be assigned twice to one duty");
    }
    seen.add(studentId);
    if (!DUTY_SHIFTS.includes(shift)) {
      throw new Error("Shift must be one of: shift1, shift2, whole_shift");
    }
  }

  // A duty can be tied to a live placement round. Company and type then come from the round.
  let linkedRoundId = null;
  if (roundId) {
    const [rr] = await studentPool.execute(
      `SELECT jr.id, jr.name, jr.kind, jr.status, j.title, j.status AS job_status, c.name AS company
       FROM job_rounds jr JOIN jobs j ON j.id = jr.job_id JOIN companies c ON c.id = j.company_id
       WHERE jr.id = ? LIMIT 1`,
      [roundId]
    );
    const round = rr[0];
    if (!round) throw new Error("Selected round was not found");
    if (round.status !== "active" || round.job_status === "draft") {
      throw new Error("That round is not live");
    }
    linkedRoundId = round.id;
    companyName = round.company;
    dutyType = { test: "Test", interview: "Interview" }[round.kind] || "Other";
    dutyTypeOther = `${round.title} · ${round.name}`;
  }

  if (!DUTY_TYPES.includes(dutyType)) {
    throw new Error("Duty type must be one of: PPT, Test, Interview, Other");
  }

  const otherText = dutyTypeOther?.trim() || null;

  if (dutyType === "Other" && !otherText) {
    throw new Error("Please describe the duty when the type is Other");
  }

  let resolvedAssignedByEmail = assignedByEmail;
  if (!resolvedAssignedByEmail && assignedByUserId) {
    const [assigningUsers] = await authPool.execute(
      "SELECT email FROM users WHERE id = ? LIMIT 1",
      [assignedByUserId]
    );
    resolvedAssignedByEmail = assigningUsers[0]?.email;
  }

  if (!resolvedAssignedByEmail) {
    throw new Error("Authenticated SCP account could not be identified");
  }

  if (!companyName?.trim()) {
    throw new Error("Company name is required");
  }

  if (!dutyDate) {
    throw new Error("Duty date is required");
  }

  // Every selected student must exist and hold the placecom/scp role.
  const ids = list.map((a) => a.studentId);
  const [members] = await authPool.query(
    `
    SELECT s.id AS student_id, u.role
    FROM users u
    JOIN anthropod_students.students s
      ON lower(s.email) = lower(u.email)
    WHERE s.id IN (${ids.map(() => "?").join(",")})
    `,
    ids
  );

  const memberById = new Map(members.map((m) => [m.student_id, m]));

  for (const id of ids) {
    const member = memberById.get(id);
    if (!member) {
      throw new Error(`PlaceCom or SCP member ${id} not found`);
    }
    if (!["placecom", "scp"].includes(member.role)) {
      throw new Error(
        "Duty can only be assigned to a PlaceCom or SCP member"
      );
    }
  }

  // One row per assignee (each keeps their own shift, hours, attendance and
  // feedback); rows for the same duty share a duty_group_id.
  const dutyGroupId = crypto.randomUUID();
  const connection = await studentPool.getConnection();

  try {
    await connection.beginTransaction();

    const created = [];

    for (const { studentId, shift } of list) {
      const [result] = await connection.execute(
        `
        INSERT INTO duties
        (
          duty_group_id,
          assigned_to_student_id,
          assigned_by_email,
          company_name,
          hr_name,
          hr_contact,
          duty_type,
          duty_type_other,
          duty_date,
          shift,
          round_id
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id
        `,
        [
          dutyGroupId,
          studentId,
          resolvedAssignedByEmail,
          companyName.trim(),
          hrName?.trim() || null,
          hrContact?.trim() || null,
          dutyType,
          dutyType === "Other" ? otherText : null,
          dutyDate,
          shift,
          linkedRoundId,
        ]
      );

      created.push({
        id: result.insertId,
        duty_group_id: dutyGroupId,
        assigned_to_student_id: studentId,
        company_name: companyName.trim(),
        hr_name: hrName?.trim() || null,
        hr_contact: hrContact?.trim() || null,
        duty_type: dutyType,
        duty_type_other: dutyType === "Other" ? otherText : null,
        duty_date: dutyDate,
        shift,
        round_id: linkedRoundId,
        status: "assigned",
      });
    }

    await connection.commit();
    return created;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

/*
 * Get duties assigned to a particular PlaceCom member.
 */
export const getMyDuties = async (email) => {
  const resolvedEmail = email || null;
  if (!resolvedEmail) {
    throw new Error("Authenticated account could not be identified");
  }

  const [rows] = await studentPool.execute(
    `
    SELECT
      d.id,
      d.assigned_to_student_id,
      d.assigned_by_email,

      d.company_name,
      d.hr_name,
      d.hr_contact,
      d.duty_type,
      d.duty_type_other,
      d.duty_date,
      d.shift,
      d.duty_group_id,
      ${CO_ASSIGNEES_SQL},

      d.total_duty_hours,
      d.attendance_submitted,
      d.feedback_submitted,
      d.question_bank_shared,

      d.handed_off_to_student_id,
      handoff.name AS handed_off_to_name,

      d.comments,
      d.status,
      d.created_at,
      d.completed_at,
      d.updated_at,

      assigned.name AS assigned_to_name,
      assigned.roll_number AS assigned_to_roll_number

    FROM duties d

    JOIN students assigned
      ON assigned.id = d.assigned_to_student_id

    LEFT JOIN students handoff
      ON handoff.id = d.handed_off_to_student_id

    WHERE lower(assigned.email) = lower(?)

    ORDER BY d.duty_date DESC, d.created_at DESC
    `,
    [resolvedEmail]
  );

  return rows;
};

/*
 * Update the PlaceCom-filled fields.
 */
export const updateDutyProgress = async ({
  dutyId,
  email,
  totalDutyHours,
  attendanceSubmitted,
  feedbackSubmitted,
  questionBankShared,
  handedOffToStudentId,
  comments,
}) => {
  const [duties] = await studentPool.execute(
    `
    SELECT
      d.id,
      d.assigned_to_student_id,
      s.email
    FROM duties d
    JOIN students s
      ON s.id = d.assigned_to_student_id
    WHERE d.id = ?
    LIMIT 1
    `,
    [dutyId]
  );

  if (duties.length === 0) {
    throw new Error("Duty not found");
  }

  if (duties[0].email !== email) {
    throw new Error("You are not allowed to update this duty");
  }

  if (
    totalDutyHours !== null &&
    totalDutyHours !== undefined &&
    (Number.isNaN(Number(totalDutyHours)) ||
      Number(totalDutyHours) < 0)
  ) {
    throw new Error("Total duty hours must be a valid non-negative number");
  }

  let handoffId = null;

  if (
    handedOffToStudentId !== null &&
    handedOffToStudentId !== undefined &&
    handedOffToStudentId !== ""
  ) {
    const [handoffStudent] = await studentPool.execute(
      `
      SELECT
        s.id,
        s.name,
        u.role
      FROM students s
      JOIN anthropod_auth.users u
        ON lower(u.email) = lower(s.email)
      WHERE s.id = ?
      LIMIT 1
      `,
      [handedOffToStudentId]
    );

    if (handoffStudent.length === 0) {
      throw new Error("Handoff student not found");
    }

    if (!["placecom", "scp"].includes(handoffStudent[0].role)) {
      throw new Error(
        "Duty can only be handed off to a PlaceCom or SCP member"
      );
    }

    handoffId = Number(handedOffToStudentId);
  }

  await studentPool.execute(
    `
    UPDATE duties
    SET
      total_duty_hours = ?,
      attendance_submitted = COALESCE(?,attendance_submitted),
      feedback_submitted = COALESCE(?,feedback_submitted),
      question_bank_shared = COALESCE(?,question_bank_shared),
      handed_off_to_student_id = ?,
      comments = ?,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
    `,
    [
      totalDutyHours === "" ||
      totalDutyHours === undefined
        ? null
        : totalDutyHours,

      attendanceSubmitted === undefined ||
      attendanceSubmitted === null
        ? null
        : Boolean(attendanceSubmitted),

      feedbackSubmitted === undefined ||
      feedbackSubmitted === null
        ? null
        : Boolean(feedbackSubmitted),

      questionBankShared === undefined ||
      questionBankShared === null
        ? null
        : Boolean(questionBankShared),

      handoffId,

      comments?.trim() || null,

      dutyId,
    ]
  );

  const [updated] = await studentPool.execute(
    `
    SELECT
      d.*,
      assigned.name AS assigned_to_name,
      assigned.roll_number AS assigned_to_roll_number,
      handoff.name AS handed_off_to_name
    FROM duties d
    JOIN students assigned
      ON assigned.id = d.assigned_to_student_id
    LEFT JOIN students handoff
      ON handoff.id = d.handed_off_to_student_id
    WHERE d.id = ?
    LIMIT 1
    `,
    [dutyId]
  );

  return updated[0];
};

/*
 * Mark duty as completed.
 */
export const completeDuty = async (dutyId, email) => {
  const [result] = await studentPool.execute(
    `
    UPDATE duties d
    SET status = 'completed',
        completed_at = timezone('UTC', statement_timestamp())
    FROM students s
    WHERE s.id = d.assigned_to_student_id
      AND d.id = ?
      AND lower(s.email) = lower(?)
    `,
    [dutyId, email]
  );

  if (result.affectedRows === 0) {
    throw new Error("Duty not found or you are not allowed to complete it");
  }

  return true;
};

/*
 * SCP view of every duty.
 */
export const getAllDuties = async () => {
  const [rows] = await studentPool.execute(
    `
    SELECT
      d.id,
      d.assigned_to_student_id,
      d.assigned_by_email,

      d.company_name,
      d.hr_name,
      d.hr_contact,
      d.duty_type,
      d.duty_type_other,
      d.duty_date,
      d.shift,
      d.duty_group_id,
      ${CO_ASSIGNEES_SQL},

      d.total_duty_hours,
      d.attendance_submitted,
      d.feedback_submitted,
      d.question_bank_shared,

      d.handed_off_to_student_id,
      handoff.name AS handed_off_to_name,

      d.comments,
      d.status,
      d.created_at,
      d.completed_at,
      d.updated_at,

      assigned.name AS assigned_to_name,
      assigned.roll_number AS assigned_to_roll_number

    FROM duties d

    JOIN students assigned
      ON assigned.id = d.assigned_to_student_id

    LEFT JOIN students handoff
      ON handoff.id = d.handed_off_to_student_id

    ORDER BY d.duty_date DESC, d.created_at DESC
    `
  );

  return rows;
};