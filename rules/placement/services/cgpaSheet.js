import { parse } from 'csv-parse/sync';
import { normName, normRoll } from './shortlist.js';

const ROLL_H = /roll|regist|enrol|reg_?no|student.?id|usn/i;
const NAME_H = /name/i;
const CG_H = /cgpa|cpi|gpa|\bcg\b|grade/i;

// Reads the sheet the academic office sends: name, roll number and the updated CGPA, in any column order.
// A header row is used when there is one; otherwise each cell is classified on its own.
export function parseCgpaSheet(buffer) {
  const records = parse(buffer, { bom: true, skip_empty_lines: true, relax_column_count: true, trim: true });
  if (!records.length) return { rows: [] };

  const cols = { roll: -1, name: -1, cg: -1 };
  records[0].forEach((h, i) => {
    if (cols.cg < 0 && CG_H.test(h)) cols.cg = i;
    else if (cols.roll < 0 && ROLL_H.test(h)) cols.roll = i;
    else if (cols.name < 0 && NAME_H.test(h)) cols.name = i;
  });
  const hasHeader = cols.cg >= 0 && cols.roll >= 0;
  const body = hasHeader ? records.slice(1) : records;
  const offset = hasHeader ? 2 : 1; // spreadsheet row number of the first data row

  const rows = body.map((cells, idx) => {
    let roll = '', name = '', cgRaw = '';
    if (hasHeader) {
      roll = cells[cols.roll] || '';
      name = cols.name >= 0 ? cells[cols.name] || '' : '';
      cgRaw = cells[cols.cg] ?? '';
    } else {
      for (const c of cells) {
        if (/^\d{1,2}([.,]\d+)?$/.test(c) && Number(c.replace(',', '.')) <= 10 && !cgRaw) cgRaw = c;
        else if (/^\d{4,}$/.test(c) || (/[a-z]/i.test(c) && /\d/.test(c) && !/\s/.test(c))) roll = roll || c;
        else name = name || c;
      }
    }
    const cg = String(cgRaw).trim().replace(',', '.');
    return { line: idx + offset, roll: roll.trim(), name: name.trim(), cgRaw: String(cgRaw).trim(), cg: cg === '' ? NaN : Number(cg) };
  });
  return { rows, hasHeader };
}

export { normName, normRoll };
