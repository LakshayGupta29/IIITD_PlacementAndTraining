export const SHIFT_OPTIONS = [
  { value: "shift1", label: "Shift 1" },
  { value: "shift2", label: "Shift 2" },
  { value: "whole_shift", label: "Whole Shift" },
];

export const shiftLabel = (value) =>
  SHIFT_OPTIONS.find((option) => option.value === value)?.label || "—";
