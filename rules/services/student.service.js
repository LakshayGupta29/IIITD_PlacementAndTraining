import { parse } from "csv-parse/sync";
import bcrypt from "bcrypt";

import authPool from "../config/db.js";
import studentPool from "../config/studentDb.js";
import { sendStudentInvitation } from "./email.service.js";
import crypto from "crypto";
import { canonicalBranch, BRANCHES_BY_PROGRAM } from "./branches.js";


const ALLOWED_PROGRAMS = [
  "BTech",
  "MTech",
];

const INELIGIBILITY_REASONS = [
  "CGPA < required",
  "Ban",
  "Branch not eligible",
  "Other",
];

const generateTemporaryPassword = () =>
  crypto.randomBytes(18).toString("base64").replaceAll("+","-").replaceAll("/","_");

const parseBoolean = (value) => {
  const normalized = String(value)
    .trim()
    .toLowerCase();

  if (
    ["true", "1", "yes", "on"].includes(
      normalized
    )
  ) {
    return true;
  }

  if (
    ["false", "0", "no", "off"].includes(
      normalized
    )
  ) {
    return false;
  }

  return null;
};

const validateStudent = (
  student,
  rowNumber
) => {
  const errors = [];

  if (!student.roll_number?.trim()) {
    errors.push("Roll number is required");
  }

  if (!student.name?.trim()) {
    errors.push("Name is required");
  }

  if (!student.email?.trim()) {
    errors.push("Email is required");
  }

  if (!student.batch?.trim()) {
    errors.push("Batch is required");
  } else {
    const batch = Number(student.batch);

    if (
      !Number.isInteger(batch) ||
      batch < 2000 ||
      batch > 2100
    ) {
      errors.push(
        "Batch must be a valid year"
      );
    }
  }

  if (!student.program?.trim()) {
    errors.push("Program is required");
  } else if (
    !ALLOWED_PROGRAMS.includes(
      student.program.trim()
    )
  ) {
    errors.push(
      `Invalid program: ${student.program}. Allowed values: BTech, MTech`
    );
  }

  if (!student.branch?.trim()) {
    errors.push(
      `Invalid branch: ${student.branch}`
    );
  } else if (
    !canonicalBranch(student.branch, student.program?.trim())
  ) {
    const list = BRANCHES_BY_PROGRAM[student.program?.trim()];
    errors.push(
      list
        ? `Invalid branch for ${student.program.trim()}: ${student.branch}. Allowed: ${list.join(", ")}`
        : `Invalid branch: ${student.branch}`
    );
  }

  const cgpa = Number(student.cgpa);

  if (
    Number.isNaN(cgpa) ||
    cgpa < 0 ||
    cgpa > 10
  ) {
    errors.push(
      "CGPA must be between 0 and 10"
    );
  }

  const backlogs = Number(
    student.backlogs
  );

  if (
    !Number.isInteger(backlogs) ||
    backlogs < 0
  ) {
    errors.push(
      "Backlogs must be a non-negative integer"
    );
  }

  const eligible = parseBoolean(
    student.eligible_for_placement
  );

  if (eligible === null) {
    errors.push(
      "eligible_for_placement must be true/false"
    );
  }

  // Optional profile fields. Blank means "not provided".
  const optional = (key, label, max) => {
    const raw = String(student[key] ?? "").trim();
    if (raw === "") return null;
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0 || n > max) {
      errors.push(`${label} must be between 0 and ${max}`);
      return null;
    }
    return Number(n.toFixed(2));
  };
  const tenthPercent = optional("tenth_percent", "10th marks (%)", 100);
  const twelfthPercent = optional("twelfth_percent", "12th marks (%)", 100);
  const btechCgpa = optional("btech_cgpa", "B.Tech CGPA", 10);

  const optionalFlag = (key, label) => {
    const raw = student[key];
    if (raw === undefined || raw === null || String(raw).trim() === "") return false;
    const v = parseBoolean(raw);
    if (v === null) errors.push(`${label} must be yes/no`);
    return v === true;
  };
  const isDisabled = optionalFlag("is_disabled", "is_disabled");
  const eligible6m = optionalFlag("eligible_6m_intern", "eligible_6m_intern");

  const suppliedReason =
    student.ineligibility_reason?.trim();

  const ineligibilityReason = eligible
    ? null
    : suppliedReason || "Other";

  if (
    suppliedReason &&
    !INELIGIBILITY_REASONS.includes(
      suppliedReason
    )
  ) {
    errors.push(
      `Invalid ineligibility reason: ${student.ineligibility_reason}`
    );
  }

  if (eligible && suppliedReason) {
    errors.push(
      "ineligibility_reason must be empty when the student is eligible"
    );
  }

  if (errors.length > 0) {
    return {
      valid: false,
      rowNumber,
      errors,
    };
  }

  return {
    valid: true,

    data: {
      roll_number:
        student.roll_number.trim(),

      name:
        student.name.trim(),

      email:
        student.email
          .trim()
          .toLowerCase(),

      batch:
        Number(student.batch.trim()),

      program:
        student.program.trim(),

      branch:
        canonicalBranch(student.branch, student.program.trim()),

      cgpa:
        Number(cgpa.toFixed(2)),

      backlogs,

      tenth_percent: tenthPercent,
      twelfth_percent: twelfthPercent,
      btech_cgpa: btechCgpa,
      is_disabled: isDisabled,
      eligible_6m_intern: eligible6m,

      eligible_for_placement:
        eligible,

      ineligibility_reason:
        ineligibilityReason,

      ineligibility_comment:
        eligible
          ? null
          : student
              .ineligibility_comment
              ?.trim() || null,
    },
  };
};

export const getStudentProfile = async (
  userId
) => {
  const [authUsers] =
    await authPool.execute(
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

  if (authUsers.length === 0) {
    throw new Error(
      "User not found"
    );
  }

  const user = authUsers[0];

  const allowedRoles = [
    "student",
    "placecom",
    "scp",
  ];

  if (!allowedRoles.includes(user.role)) {
    throw new Error(
      "Student profile not available for this account"
    );
  }

  const [students] =
    await studentPool.execute(
      `
      SELECT
        id,
        roll_number,
        name,
        email,
        batch,
        program,
        branch,
        cgpa,
        backlogs,
        eligible_for_placement,
        ineligibility_reason,
        ineligibility_comment,
        banned,
        ban_reason,
        tenth_percent,
        twelfth_percent,
        btech_cgpa,
        is_disabled,
        eligible_6m_intern
      FROM students
      WHERE lower(email) = lower(?)
      LIMIT 1
      `,
      [user.email]
    );

  if (students.length === 0) {
    throw new Error(
      "Student profile not found"
    );
  }

  return {
    ...students[0],
    role: user.role,
  };
};

export const importStudents = async (
  records
) => {
  if (!records.length) {
    throw new Error(
      "No students were provided"
    );
  }

  const validStudents = [];
  const errors = [];

  for (
    let i = 0;
    i < records.length;
    i++
  ) {
    const result = validateStudent(
      records[i],
      i + 2
    );

    if (result.valid) {
      validStudents.push({
        ...result.data,
        __rowNumber: records[i].__rowNumber || i + 2,
      });
    } else {
      errors.push(result);
    }
  }

  const studentConnection =
    await studentPool.getConnection();

  try {

    await studentConnection.beginTransaction();

    const importedStudents = [];
    const skippedExisting = [];

    for (
      const student of validStudents
    ) {
      const temporaryPassword = process.env.STUDENT_TEMP_PASSWORD || generateTemporaryPassword();
      const passwordHash = await bcrypt.hash(temporaryPassword, 12);

      const [existingAuthUser] =
        await studentConnection.execute(
          `
          SELECT id
          FROM users
          WHERE lower(email) = lower(?)
          LIMIT 1
          `,
          [student.email]
        );

      if (
        existingAuthUser.length > 0
      ) {
        skippedExisting.push({
          rowNumber: student.__rowNumber,
          email: student.email,
          reason: "Student email already exists",
        });
        continue;
      }

      const [existingStudent] =
        await studentConnection.execute(
          `
          SELECT id
          FROM students
          WHERE lower(email) = lower(?)
             OR lower(roll_number) = lower(?)
          LIMIT 1
          `,
          [
            student.email,
            student.roll_number,
          ]
        );

      if (
        existingStudent.length > 0
      ) {
        skippedExisting.push({
          rowNumber: student.__rowNumber,
          roll_number: student.roll_number,
          email: student.email,
          reason: "Student already exists",
        });
        continue;
      }

      await studentConnection.execute(
        `
        INSERT INTO users
        (
          email,
          password_hash,
          role
        )
        VALUES (?, ?, 'student')
        `,
        [
          student.email,
          passwordHash,
        ]
      );

      const [studentResult] =
        await studentConnection.execute(
          `
          INSERT INTO students
          (
            roll_number,
            name,
            email,
            batch,
            program,
            branch,
            cgpa,
            backlogs,
            eligible_for_placement,
            ineligibility_reason,
            ineligibility_comment,
            tenth_percent,
            twelfth_percent,
            btech_cgpa,
            is_disabled,
            eligible_6m_intern
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id
          `,
          [
            student.roll_number,
            student.name,
            student.email,
            student.batch,
            student.program,
            student.branch,
            student.cgpa,
            student.backlogs,
            student.eligible_for_placement,
            student.ineligibility_reason,
            student.ineligibility_comment,
            student.tenth_percent,
            student.twelfth_percent,
            student.btech_cgpa,
            student.is_disabled ? 1 : 0,
            student.eligible_6m_intern ? 1 : 0,
          ]
        );

      importedStudents.push({
        student_id:
          studentResult.insertId,

        temporary_password: temporaryPassword,
        ...student,
      });
    }

    await studentConnection.commit();

    for (const student of importedStudents) {
      try {
        student.invitation_sent = await sendStudentInvitation(
          student.email,
          student.name,
          student.temporary_password
        );
      } catch (emailError) {
        student.invitation_sent = false;
        console.error(
          `Failed to send student invitation to ${student.email}:`,
          emailError.message
        );
      }
    }

    return {
      success: true,
      imported:
        importedStudents.length,
      total: records.length,
      students:
        importedStudents.map(({temporary_password, ...safe}) => safe),
      skipped_existing: skippedExisting,
      errors,
    };
  } catch (error) {
    await studentConnection.rollback();

    throw error;
  } finally {
    studentConnection.release();
  }
};

export const importStudentsFromCSV =
  async (fileBuffer) => {
    const csvText =
      fileBuffer.toString(
        "utf-8"
      );

    const records = parse(
      csvText,
      {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      }
    );

    return importStudents(
      records
    );
  };