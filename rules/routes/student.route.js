import express from "express";
import multer from "multer";

import {
  getStudentProfileController,
  bulkStudentImportController,
} from "../controllers/student.controller.js";

import { authenticate } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
});

/*
 * GET /api/students/me
 *
 * Student profile endpoint.
 *
 * Accessible by:
 * - student
 * - placecom
 * - scp
 */
router.get(
  "/me",
  authenticate,
  requireRole("student", "placecom", "scp"),
  getStudentProfileController
);

/*
 * POST /api/students/bulk-import
 *
 * Existing bulk student import endpoint.
 */
router.post(
  "/bulk-import",
  authenticate,
  requireRole("scp", "super_admin"),
  upload.single("file"),
  bulkStudentImportController
);

export default router;