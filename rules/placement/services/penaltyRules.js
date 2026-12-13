import { finalYear } from './groups.js';

// The penalty rules from the Placement Policy 2026-27. One entry per rule.
//   blocks : none | debar_companies (next N companies) | debar_cycle (rest of the cycle) | deregister (out of the cycle)
//   scope  : placement (full-time jobs) | internship | both
//   flags  : no_dues (No-Dues clearance on hold), disciplinary (referred to the disciplinary committee)
//   auto   : the system can raise it from attendance; an admin still confirms it
const R = (code, group, title, policy, blocks, scope, { flags = [], total = null, category = null, auto = false } = {}) => ({
  code, group, title, policy, blocks, scope, flags, total, category, auto,
});

export const RULES = [
  R('A1', 'Attendance', 'Absent at first step, 1st time', 'Absent in the first step (PPT or test) after registering for a company.', 'debar_companies', 'placement', { total: 5, category: 'A_PLUS', auto: true }),
  R('A2', 'Attendance', 'Absent at first step, 2nd time', 'Same, second time.', 'debar_companies', 'placement', { total: 10, category: 'A_PLUS', auto: true }),
  R('A3', 'Attendance', 'Absent at first step, 3rd time', 'Same, third time.', 'debar_cycle', 'placement', { auto: true }),
  R('A4', 'Attendance', 'Quit midway or absent after the first step', 'Left the process after proceeding past the PPT.', 'deregister', 'placement', { auto: true }),
  R('A6', 'Attendance', 'Less than 50% participation in phase 1', 'Registered students must join half of the eligible companies in phase 1 (mid-July to mid-August).', 'debar_cycle', 'placement'),
  R('A7', 'Attendance', 'Skipped a company in phase 3', 'Unplaced students must join every eligible company in phase 3 (December to March).', 'debar_cycle', 'placement'),
  R('B1', 'Internship', 'Final year: absent after registering', 'Absent after registering for a company-specific internship.', 'debar_cycle', 'internship', { auto: true }),
  R('B2', 'Internship', 'Pre-final year: absent after applying', 'Absent after applying; debarred from the next 5 companies.', 'debar_companies', 'internship', { total: 5, auto: true }),
  R('B3', 'Internship', 'Final year: withdrew after entering the process', 'Deregistered from placement and internship.', 'deregister', 'both'),
  R('B3P', 'Internship', 'Pre-final year: withdrew after entering the process', 'Debarred from the campus internship process.', 'debar_cycle', 'internship'),
  R('B4', 'Internship', 'Final year: rejected an internship offer or did not join', 'Deregistered from the T&P portal.', 'deregister', 'both'),
  R('B4P', 'Internship', 'Pre-final year: rejected an internship offer or did not join', 'Debarred from the internship and placement cycles.', 'debar_cycle', 'both'),
  R('B5', 'Internship', 'Internship feedback form not submitted', 'Signed and stamped feedback form missing.', 'none', 'both', { flags: ['no_dues'] }),
  R('C1', 'Offers and off-campus', 'Off-campus application without approval', 'Applied off-campus without the placement office approving it.', 'deregister', 'both', { flags: ['no_dues'] }),
  R('C2', 'Offers and off-campus', 'Off-campus offer not routed through the office', 'Offer was not shared with the placement office.', 'deregister', 'both', { flags: ['no_dues'] }),
  R('C3', 'Offers and off-campus', 'Applied off-campus A+ while holding an A+ offer', 'No doubling approval.', 'deregister', 'both', { flags: ['no_dues'] }),
  R('C4', 'Offers and off-campus', 'Changed decision after accepting an offer', 'Code-of-conduct violation after an offer.', 'none', 'both', { flags: ['no_dues', 'disciplinary'] }),
  R('C5', 'Offers and off-campus', 'Offer decision not reported by the deadline', 'Deemed a rejection.', 'none', 'both', { flags: ['no_dues'] }),
  R('C6', 'Offers and off-campus', 'Documents not submitted within 5 days', 'Offer letters, off-campus email or higher-studies documents.', 'none', 'both', { flags: ['no_dues'] }),
  R('D1', 'Integrity', 'Impersonation or proxy', 'Immediate disqualification from the cycle.', 'deregister', 'both', { flags: ['disciplinary'] }),
  R('D2', 'Integrity', 'Unauthorised aids in a test or interview', 'Phone, smartwatch, AI tools and similar.', 'deregister', 'both', { flags: ['disciplinary'] }),
  R('D3', 'Integrity', 'Collaboration or external help', 'Help from friends or third parties during a test or interview.', 'deregister', 'both', { flags: ['disciplinary'] }),
  R('D4', 'Integrity', 'Copying or plagiarism', 'Even partial copying.', 'deregister', 'both', { flags: ['disciplinary'] }),
  R('D5', 'Integrity', 'False documents or CGPA misrepresentation', 'Incorrect or tampered records.', 'deregister', 'both', { flags: ['disciplinary'] }),
  R('E1', 'Conduct', 'Contacted company officials', 'Any mode of contact.', 'deregister', 'both', { flags: ['disciplinary'] }),
  R('E3', 'Conduct', 'Undertaking breached', 'Applied outside, or skipped a company covered by, the signed undertaking.', 'deregister', 'both'),
  R('E4', 'Conduct', 'Unplaced at the end of cycle on an undertaking', 'Deregistered at the end of the cycle.', 'deregister', 'both'),
];

export const RULE_BY_CODE = Object.fromEntries(RULES.map((r) => [r.code, r]));
export const FLAG_LABEL = { no_dues: 'No-Dues clearance on hold', disciplinary: 'Referred to the disciplinary committee' };
export const ESCALATION = ['', 'Placement Head', 'Faculty in Charge', 'Director'];

// "2026-27" for the placement cycle that ends in the current final year.
export const currentCycle = () => `${finalYear() - 1}-${String(finalYear()).slice(-2)}`;

export function consequenceText(c) {
  if (c.rule_code === 'ABSENT') return 'Awaiting review. The penalty depends on earlier absences this cycle';
  const where = c.scope === 'internship' ? ' internships' : c.scope === 'placement' ? ' full-time placements' : ' placements and internships';
  const parts = [];
  if (c.blocks === 'debar_companies') {
    const kind = c.count_category === 'A_PLUS' ? 'A+ companies' : 'companies';
    parts.push(`Debarred from the next ${c.debar_total} ${kind} (${c.debar_used} counted so far)`);
  } else if (c.blocks === 'debar_cycle') parts.push(`Debarred from${where} for the rest of the cycle`);
  else if (c.blocks === 'deregister') parts.push('Deregistered from the placement cycle');
  for (const f of String(c.flags || '').split(',').filter(Boolean)) parts.push(FLAG_LABEL[f] || f);
  return parts.join('. ') || 'Recorded, no access restriction';
}
