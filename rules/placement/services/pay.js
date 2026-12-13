// Pay text for a job. CTC is in lakhs per annum (LPA); stipend is rupees per month. Either can be a single value or a range.
const trim = (n) => String(Number(Number(n).toFixed(2)));

export function fmtCtc(min, max) {
  if (min == null) return null;
  return max == null || Number(max) === Number(min) ? `${trim(min)} LPA` : `${trim(min)}-${trim(max)} LPA`;
}

const inr = (n) => Number(n).toLocaleString('en-IN');
export function fmtStipend(min, max) {
  if (min == null) return null;
  return max == null || Number(max) === Number(min) ? `Rs ${inr(min)}/month` : `Rs ${inr(min)}-${inr(max)}/month`;
}

// "12-18 LPA", "Stipend Rs 40,000/month", or both joined for a 6-month internship.
export function payText({ ctcMin, ctcMax, stipendMin, stipendMax }) {
  const ctc = fmtCtc(ctcMin, ctcMax);
  const stipend = fmtStipend(stipendMin, stipendMax);
  if (ctc && stipend) return `Stipend ${stipend}, CTC ${ctc}`;
  if (stipend) return `Stipend ${stipend}`;
  return ctc;
}

export const isInternship = (type) => type === 'internship' || type === 'intern_6m' || type === 'intern_6m_ft';
