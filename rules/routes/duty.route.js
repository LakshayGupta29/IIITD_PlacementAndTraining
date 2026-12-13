import express from "express";

import {
  getPlaceComMembersController,
  assignDutyController,
  getMyDutiesController,
  updateDutyProgressController,
  completeDutyController,
  getAllDutiesController,
} from "../controllers/duty.controller.js";

import { authenticate } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";

const router = express.Router();

/*
 * SCP
 */

// Get all PlaceCom members
router.get(
  "/placecom-members",
  authenticate,
  requireRole("scp", "placecom"),
  getPlaceComMembersController
);

// Assign a new duty
router.post(
  "/",
  authenticate,
  requireRole("scp"),
  assignDutyController
);

// View every duty
router.get(
  "/all",
  authenticate,
  requireRole("scp"),
  getAllDutiesController
);

/*
 * PlaceCom
 */

// View own duties
router.get(
  "/my",
  authenticate,
  requireRole("placecom", "scp"),
  getMyDutiesController
);

// Update duty details
router.patch(
  "/:id",
  authenticate,
  requireRole("placecom", "scp"),
  updateDutyProgressController
);

// Mark duty completed
router.patch(
  "/:id/complete",
  authenticate,
  requireRole("placecom", "scp"),
  completeDutyController
);

export default router;