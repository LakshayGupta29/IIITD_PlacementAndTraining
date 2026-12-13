import {
  getPlaceComMembers,
  assignDuty,
  getMyDuties,
  updateDutyProgress,
  completeDuty,
  getAllDuties,
  resolveDutyUserEmail,
} from "../services/duty.service.js";

export const getPlaceComMembersController = async (req, res) => {
  try {
    const members = await getPlaceComMembers();

    return res.status(200).json({
      success: true,
      data: members,
    });
  } catch (error) {
    console.error("GET PLACECOM MEMBERS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch PlaceCom members",
    });
  }
};

export const assignDutyController = async (req, res) => {
  try {
    const {
      assignments,
      studentIds,
      studentId,
      assignedToStudentId,
      companyName,
      hrName,
      hrContact,
      dutyType,
      dutyTypeOther,
      dutyDate,
      shift,
      roundId,
    } = req.body;

    // Preferred: assignments = [{ studentId, shift }] (a shift per member).
    // Older payloads (studentIds / studentId + one shift) still work.
    let list;

    if (Array.isArray(assignments)) {
      list = assignments.map((a) => ({
        studentId: Number(a?.studentId),
        shift: a?.shift,
      }));
    } else {
      const rawIds = Array.isArray(studentIds)
        ? studentIds
        : [studentId ?? assignedToStudentId];
      list = rawIds.map((id) => ({ studentId: Number(id), shift }));
    }

    if (
      list.length === 0 ||
      list.some((a) => !Number.isInteger(a.studentId) || a.studentId <= 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "At least one valid PlaceCom or SCP member is required",
      });
    }

    const duties = await assignDuty({
      assignments: list,
      assignedByEmail: req.user.email,
      assignedByUserId: req.user.userId,
      companyName,
      hrName,
      hrContact,
      dutyType,
      dutyTypeOther,
      dutyDate,
      roundId,
    });

    return res.status(201).json({
      success: true,
      message:
        duties.length === 1
          ? "Duty assigned successfully"
          : `Duty assigned to ${duties.length} members`,
      data: duties,
    });
  } catch (error) {
    console.error("ASSIGN DUTY ERROR:", error);

    return res.status(400).json({
      success: false,
      message: error.message || "Failed to assign duty",
    });
  }
};

export const getMyDutiesController = async (req, res) => {
  try {
    const duties = await getMyDuties(req.user.email || await resolveDutyUserEmail(req.user.userId));

    return res.status(200).json({
      success: true,
      data: duties,
    });
  } catch (error) {
    console.error("GET MY DUTIES ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch duties",
    });
  }
};

export const updateDutyProgressController = async (req, res) => {
  try {
    const {
      totalDutyHours,
      attendanceSubmitted,
      feedbackSubmitted,
      questionBankShared,
      handedOffToStudentId,
      comments,
    } = req.body;

    const duty = await updateDutyProgress({
      dutyId: Number(req.params.id),
      email: req.user.email || await resolveDutyUserEmail(req.user.userId),
      totalDutyHours,
      attendanceSubmitted,
      feedbackSubmitted,
      questionBankShared,
      handedOffToStudentId,
      comments,
    });

    return res.status(200).json({
      success: true,
      message: "Duty updated successfully",
      data: duty,
    });
  } catch (error) {
    console.error("UPDATE DUTY ERROR:", error);

    const statusCode =
      error.message?.includes("not allowed") ||
      error.message === "Duty not found"
        ? 403
        : 400;

    return res.status(statusCode).json({
      success: false,
      message: error.message || "Failed to update duty",
    });
  }
};

export const completeDutyController = async (req, res) => {
  try {
    await completeDuty(
      Number(req.params.id),
      req.user.email || await resolveDutyUserEmail(req.user.userId)
    );

    return res.status(200).json({
      success: true,
      message: "Duty marked as completed",
    });
  } catch (error) {
    console.error("COMPLETE DUTY ERROR:", error);

    return res.status(400).json({
      success: false,
      message: error.message || "Failed to complete duty",
    });
  }
};

export const getAllDutiesController = async (req, res) => {
  try {
    const duties = await getAllDuties();

    return res.status(200).json({
      success: true,
      data: duties,
    });
  } catch (error) {
    console.error("GET ALL DUTIES ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch duties",
    });
  }
};