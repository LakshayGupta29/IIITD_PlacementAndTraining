import { toCsvBuffer, isTableName } from "../services/tabular.js";
import {
  createAdmin,
  getStudentsForRoleManagement,
  updateStudentRole,
  searchStudents,
  updateStudent,
  bulkUpdateStudentsFromCSV,
  setStudentBan,
  getAdmins,
  deleteStudent,
  getStudentDeleteImpact,
} from "../services/admin.service.js";

export const createAdminController = async (req, res) => {

  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const admin = await createAdmin(
      email,
      password
    );

    return res.status(201).json({
      success: true,
      message: "Admin created successfully",
      data: admin,
    });
  } catch (error) {
    console.error(
      "CREATE ADMIN ERROR:",
      error
    );

    return res.status(400).json({
      success: false,
      message:
        error.message ||
        "Failed to create admin",
    });
  }
};

export const getAdminsController = async (req, res) => {
  try {
    const admins = await getAdmins();
    return res.status(200).json({ success: true, data: admins });
  } catch (error) {
    console.error("GET ADMINS ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch administrators",
    });
  }
};

/*
 * GET /api/admin/students
 *
 * Get all student / PlaceCom / SCP users.
 */
export const getStudentsForRoleManagementController =
  async (req, res) => {
    try {
      const students =
        await getStudentsForRoleManagement();

      return res.status(200).json({
        success: true,
        data: students,
      });
    } catch (error) {
      console.error(
        "GET STUDENTS FOR ROLE MANAGEMENT ERROR:",
        error
      );

      return res.status(500).json({
        success: false,
        message:
          error.message ||
          "Failed to fetch students",
      });
    }
  };

/*
 * PATCH /api/admin/students/:id/role
 *
 * Change a student's role.
 */
export const updateStudentRoleController =
  async (req, res) => {
    try {
      const { id } = req.params;
      const { role } = req.body;

      if (!role) {
        return res.status(400).json({
          success: false,
          message: "Role is required",
        });
      }

      const result = await updateStudentRole(
        id,
        role
      );

      return res.status(200).json({
        success: true,
        message: "Student role updated successfully",
        data: result,
      });
    } catch (error) {
      console.error(
        "UPDATE STUDENT ROLE ERROR:",
        error
      );

      return res.status(400).json({
        success: false,
        message:
          error.message ||
          "Failed to update student role",
      });
    }
  };

export const searchStudentsController = async (req, res) => {
  try {
    const data = await searchStudents(req.query);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("SEARCH STUDENTS ERROR:", error);
    return res.status(500).json({ success: false, message: error.message || "Failed to fetch students" });
  }
};

export const updateStudentController = async (req, res) => {
  try {
    const student = await updateStudent(req.params.id, req.body || {});
    return res.status(200).json({ success: true, message: "Student updated successfully", data: student });
  } catch (error) {
    return res.status(error.message === "Student not found" ? 404 : 400).json({
      success: false, message: error.message || "Failed to update student",
    });
  }
};

export const bulkUpdateStudentsController = async (req, res) => {
  try {
    if (!req.file || (!req.file.mimetype.includes("csv") && !isTableName(req.file.originalname))) {
      return res.status(400).json({ success: false, message: "A CSV or Excel (.xlsx) file is required" });
    }
    const result = await bulkUpdateStudentsFromCSV(toCsvBuffer(req.file.buffer, req.file.originalname));
    return res.status(result.success ? 200 : 400).json(result);
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message || "Failed to update students" });
  }
};

export const banStudentController = async (req, res) => {
  try {
    if (!String(req.body?.reason || "").trim()) {
      return res.status(400).json({ success: false, message: "A reason is required when banning a student" });
    }
    const student = await setStudentBan(req.params.id, true, req.body?.reason);
    return res.status(200).json({ success: true, message: "Student banned successfully", data: student });
  } catch (error) {
    return res.status(error.message === "Student not found" ? 404 : 400).json({ success: false, message: error.message });
  }
};

export const unbanStudentController = async (req, res) => {
  try {
    const student = await setStudentBan(req.params.id, false);
    return res.status(200).json({ success: true, message: "Student unbanned successfully", data: student });
  } catch (error) {
    return res.status(error.message === "Student not found" ? 404 : 400).json({ success: false, message: error.message });
  }
};
export const studentDeleteImpactController = async (req, res) => {
  try {
    return res.status(200).json({ success: true, data: await getStudentDeleteImpact(req.params.id) });
  } catch (error) {
    return res.status(error.message === "Student not found" ? 404 : 400).json({ success: false, message: error.message });
  }
};

export const deleteStudentController = async (req, res) => {
  try {
    const student = await deleteStudent(req.params.id, req.user);
    return res.status(200).json({ success: true, message: `Deleted ${student.name} (${student.roll_number})` });
  } catch (error) {
    return res.status(error.message === "Student not found" ? 404 : 400).json({ success: false, message: error.message });
  }
};
