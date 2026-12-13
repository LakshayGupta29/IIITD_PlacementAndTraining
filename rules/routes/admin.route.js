import express from "express";
import multer from "multer";

import {
  createAdminController,
  getStudentsForRoleManagementController,
  updateStudentRoleController,
  searchStudentsController,
  updateStudentController,
  bulkUpdateStudentsController,
  banStudentController,
  unbanStudentController,
  getAdminsController,
  deleteStudentController,
  studentDeleteImpactController,
} from "../controllers/admin.controller.js";

import {
  bulkStudentImportController,
  registerStudentController,
} from "../controllers/student.controller.js";

import { authenticate } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

/*
 * Super Admin only
 *
 * Create another administrator.
 */
router.post(
  "/create",
  authenticate,
  requireRole("super_admin"),
  createAdminController
);

router.get(
  "/admins",
  authenticate,
  requireRole("super_admin"),
  getAdminsController
);

// Student directory and administration endpoints.
router.get("/students/search", authenticate, requireRole("admin", "super_admin"), searchStudentsController);
router.get("/students/list", authenticate, requireRole("admin", "super_admin"), searchStudentsController);
router.patch("/students/:id", authenticate, requireRole("admin", "super_admin"), updateStudentController);
router.post("/students/:id/ban", authenticate, requireRole("admin", "super_admin"), banStudentController);
router.get("/students/:id/delete-impact", authenticate, requireRole("admin", "super_admin"), studentDeleteImpactController);
router.delete("/students/:id", authenticate, requireRole("admin", "super_admin"), deleteStudentController);
router.post("/students/:id/unban", authenticate, requireRole("admin", "super_admin"), unbanStudentController);
router.patch(
  "/students/bulk-update",
  authenticate,
  requireRole("admin", "super_admin"),
  upload.single("file"),
  bulkUpdateStudentsController
);
router.post(
  "/students/bulk-update",
  authenticate,
  requireRole("admin", "super_admin"),
  upload.single("file"),
  bulkUpdateStudentsController
);

/*
 * Admin / Super Admin
 *
 * Bulk import students.
 */
router.post(
  "/students/bulk",
  authenticate,
  requireRole("admin", "super_admin"),
  bulkStudentImportController
);

router.post(
  "/students/register",
  authenticate,
  requireRole("admin", "super_admin"),
  registerStudentController
);

/*
 * Admin only
 *
 * Get students whose roles can be managed.
 */
router.get(
  "/students",
  authenticate,
  requireRole("admin"),
  getStudentsForRoleManagementController
);

/*
 * Admin only
 *
 * Assign:
 *
 * student
 * placecom
 * scp
 */
router.patch(
  "/students/:id/role",
  authenticate,
  requireRole("admin"),
  updateStudentRoleController
);

export default router;