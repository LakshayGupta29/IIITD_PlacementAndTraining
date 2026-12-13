// Who a job is for. The four groups split every student into exactly one bucket:
//   final_btech     B.Tech, graduating this academic year
//   prefinal_btech  B.Tech, graduating next academic year
//   final_mtech     M.Tech, graduating this academic year
//   other           everyone else (older batches, M.Tech not yet in final year, ...)
// A job lists the groups it accepts. No groups selected = open to every student.
export const GROUPS = [
  { code: "final_btech", label: "Final-year B.Tech" },
  { code: "prefinal_btech", label: "Pre-final-year B.Tech" },
  { code: "final_mtech", label: "Final-year M.Tech" },
  { code: "other", label: "Other" },
];
export const GROUP_CODES = GROUPS.map((g) => g.code);
export const groupLabel = (code) => GROUPS.find((g) => g.code === code)?.label || code;

// The batch (graduation year) that is in its final year right now. A new academic year starts in July.
// Override with PLACEMENT_FINAL_YEAR in .env if your calendar differs.
export function finalYear(now = new Date()) {
  const fromEnv = Number(process.env.PLACEMENT_FINAL_YEAR);
  if (Number.isInteger(fromEnv) && fromEnv > 2000) return fromEnv;
  return now.getUTCMonth() >= 6 ? now.getUTCFullYear() + 1 : now.getUTCFullYear();
}

export function studentGroup(student, fy = finalYear()) {
  const batch = Number(student.batch);
  const program = String(student.program || "").toLowerCase();
  if (program === "btech" && batch === fy) return "final_btech";
  if (program === "btech" && batch === fy + 1) return "prefinal_btech";
  if (program === "mtech" && batch === fy) return "final_mtech";
  return "other";
}

export const parseGroups = (csv) => String(csv || "").split(",").map((s) => s.trim()).filter(Boolean);

// What the admin form shows next to each choice.
export function groupOptions(fy = finalYear()) {
  const hint = {
    final_btech: `B.Tech, batch ${fy}`,
    prefinal_btech: `B.Tech, batch ${fy + 1}`,
    final_mtech: `M.Tech, batch ${fy}`,
    other: "Everyone not in the three groups above",
  };
  return GROUPS.map((g) => ({ ...g, hint: hint[g.code] }));
}
