export const DUTY_TYPES = ["PPT", "Test", "Interview", "Other"];

// "Other" duties carry their own free-text description.
export const dutyTypeLabel = (duty) =>
  duty?.duty_type === "Other"
    ? duty.duty_type_other || "Other"
    : duty?.duty_type || "—";
