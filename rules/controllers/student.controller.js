import { toCsvBuffer, isTableName } from "../services/tabular.js";
import {
  getStudentProfile,
  importStudents,
  importStudentsFromCSV,
} from "../services/student.service.js";

/*
 * GET /api/students/me
 *
 * Returns the student profile associated
 * with the currently authenticated user.
 */
export const getStudentProfileController = async (req, res) => {
  try {
    const student = await getStudentProfile(req.user.userId);

    return res.status(200).json({
      success: true,
      data: student,
    });
  } catch (error) {
    console.error(
      "GET STUDENT PROFILE ERROR:",
      error
    );

    const statusCode =
      error.message === "User not found"
        ? 404
        : error.message === "Student profile not found"
          ? 404
          : 500;

    return res.status(statusCode).json({
      success: false,
      message:
        error.message ||
        "Failed to fetch student profile",
    });
  }
};

/*
 * POST /api/students/bulk-import
 *
 * Imports students either from:
 *
 * 1. CSV file
 * 2. JSON students array
 */
export const bulkStudentImportController = async (
  req,
  res
) => {
  try {
    console.log(
      "BULK STUDENT IMPORT ENDPOINT HIT"
    );

    if (
      !req.file &&
      !Array.isArray(req.body?.students)
    ) {
      return res.status(400).json({
        success: false,
        message:
          "A CSV file or students array is required",
      });
    }

    if (
      req.file &&
      req.file.mimetype !== "text/csv" &&
      !isTableName(req.file.originalname)
    ) {
      return res.status(400).json({
        success: false,
        message: "Only CSV or Excel (.xlsx) files are allowed",
      });
    }

    const result = req.file
      ? await importStudentsFromCSV(
          toCsvBuffer(req.file.buffer, req.file.originalname)
        )
      : await importStudents(
          req.body.students
        );

    console.log(
      "BULK IMPORT VALIDATION RESULT:",
      JSON.stringify(result, null, 2)
    );

    if (!result.success) {
      return res.status(400).json(result);
    }

    const skipped = result.skipped_existing?.length || 0;
    const invalid = result.errors?.length || 0;

    return res.status(201).json({
      success: true,
      message: `${result.imported} new student(s) created` +
        (skipped ? `; ${skipped} existing student(s) skipped — use Student Directory to modify them` : "") +
        (invalid ? `; ${invalid} invalid row(s) skipped` : ""),
      data: result,
    });
  } catch (error) {
    console.error(
      "BULK STUDENT IMPORT ERROR:",
      error
    );

    return res.status(400).json({
      success: false,
      message:
        error.message ||
        "Failed to import students",
    });
  }
};

export const registerStudentController = async (req, res) => {
  try {
    const result = await importStudents([req.body || {}]);

    return res.status(result.imported > 0 ? 201 : 400).json({
      success: result.imported > 0,
      message:
        result.imported > 0
          ? "Student registered successfully"
          : "Student was not registered",
      data: result,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message || "Failed to register student",
    });
  }
};