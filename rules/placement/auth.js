import { ApiError } from "./http.js";

export const ADMIN_ROLES = ["admin", "super_admin"];
// Students on duty (scp, placecom) can run attendance. Change this list to widen or narrow it.
export const STAFF_ROLES = [...ADMIN_ROLES, "scp", "placecom"];
// Roles that have a student profile and can apply, upload resumes and respond to offers.
export const STUDENT_ROLES = ["student", "placecom", "scp"];

// Runs after Anthropod's own `authenticate`. Re-reads the user from the auth database so a role
// change takes effect immediately, then links the account to its student profile by email,
// the same way /api/students/me does.
export function loadActor(db, findUser) {
  return async (req, res, next) => {
    try {
      const u = await findUser(req.user.userId);
      if (!u) return next(new ApiError(401, "Account not found"));
      let studentId = null;
      if (STUDENT_ROLES.includes(u.role)) {
        const s = await db.one("SELECT id FROM students WHERE lower(email) = lower(?) AND purged_at IS NULL", [u.email]);
        studentId = s ? s.id : null;
      }
      req.user = { id: u.id, userId: u.id, email: u.email, role: u.role, studentId };
      next();
    } catch (e) {
      next(e);
    }
  };
}

export const requireRoles = (...roles) => (req, res, next) =>
  roles.includes(req.user?.role) ? next() : next(new ApiError(403, "You do not have access to this"));

export const requireStudent = (req, res, next) =>
  req.user?.studentId ? next() : next(new ApiError(403, "This needs a student profile"));
