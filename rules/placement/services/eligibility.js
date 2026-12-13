import { nowSql } from "../util.js";
import { groupLabel, parseGroups, studentGroup } from "./groups.js";
import { cycleBlockers } from "./cycles.js";
import { normBranch } from "../../services/branches.js";

// Why a student cannot apply to a job. Empty list = can apply.
export function applyBlockers(student, job) {
  const why = [];
  if (student.banned) why.push("Your placement access is suspended");
  if (student.status !== "active") why.push("Your profile is inactive");
  if (!student.eligible_for_placement) why.push("You are not eligible for placement");
  if (job.status !== "open") why.push("Applications are closed");
  if (job.apply_deadline && job.apply_deadline < nowSql()) why.push("The deadline has passed");
  // B.Tech and M.Tech can have different bars; the plain value covers whichever program has none of its own.
  const prog = String(student.program || "");
  const ownMin = prog === "MTech" ? job.min_cgpa_mtech : prog === "BTech" ? job.min_cgpa_btech : null;
  const minCgpa = ownMin ?? job.min_cgpa;
  if (minCgpa != null && Number(student.cgpa) < Number(minCgpa)) why.push(`Minimum CGPA is ${Number(minCgpa)}`);
  // School marks, and B.Tech CGPA for M.Tech students. A student whose mark is missing cannot be checked, so they are held back.
  const marks = prog === "MTech"
    ? [["10th", job.min_10th_mtech, student.tenth_percent], ["12th", job.min_12th_mtech, student.twelfth_percent], ["B.Tech CGPA", job.min_btech_cgpa_mtech, student.btech_cgpa]]
    : prog === "BTech"
      ? [["10th", job.min_10th_btech, student.tenth_percent], ["12th", job.min_12th_btech, student.twelfth_percent]]
      : [];
  for (const [label, min, mine] of marks) {
    if (min == null) continue;
    const unit = label === "B.Tech CGPA" ? "" : "%";
    if (mine == null) why.push(`Your ${label} is not on your profile yet (needed: ${Number(min)}${unit}). Ask the placement office to add it`);
    else if (Number(mine) < Number(min)) why.push(`Minimum ${label} is ${Number(min)}${unit}`);
  }
  if (job.max_backlogs != null && Number(student.backlogs) > Number(job.max_backlogs)) {
    why.push(`At most ${job.max_backlogs} backlog(s) allowed`);
  }
  const branchRule = (prog === "MTech" ? job.allowed_branches_mtech : prog === "BTech" ? job.allowed_branches_btech : null) || job.allowed_branches;
  if (branchRule) {
    const allowed = branchRule.split(",").map(normBranch).filter(Boolean);
    if (allowed.length && !allowed.includes(normBranch(student.branch))) {
      why.push("Your branch is not eligible for this job");
    }
  }
  if (job.cycle_id) {
    // A job inside a cycle is decided by the cycle (batch + programs) alone.
    why.push(...cycleBlockers(student, job));
  } else {
    const groups = parseGroups(job.target_groups);
    if (groups.length && !groups.includes(studentGroup(student))) {
      why.push(`This job is for: ${groups.map(groupLabel).join(", ")}`);
    }
    if (job.batch != null && Number(student.batch) !== Number(job.batch)) why.push(`Only for the ${job.batch} batch`);
  }
  if (job.disability_only && !student.is_disabled) why.push("This job is only for specially abled candidates");
  if (job.intern_6m && !student.eligible_6m_intern) why.push("You are not eligible for 6-month internships");
  return why;
}
