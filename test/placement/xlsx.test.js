import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { startApp } from './helpers.js';
import { toCsvBuffer, isXlsx, isTableName } from '../../rules/services/tabular.js';
import { parseShortlist } from '../../rules/placement/services/shortlist.js';

const fx = (n) => fs.readFileSync(new URL(`./fixtures/${n}`, import.meta.url));
const xlsxForm = (name) => { const f = new FormData(); f.append('file', new Blob([fx(name)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), name); return f; };

test('xlsx files are read like CSV (numbers, text, either writer)', () => {
  for (const n of ['cgpa.xlsx', 'cgpa_libreoffice.xlsx']) {
    assert.ok(isXlsx(fx(n), n));
    assert.equal(toCsvBuffer(fx(n), n).toString(), 'Name,Roll Number,Updated CGPA\nAsha Rao,2024001,8.4\nBen Thomas,2024002,7.9');
  }
  assert.equal(toCsvBuffer(Buffer.from('a,b\n1,2'), 'x.csv').toString(), 'a,b\n1,2', 'CSV is untouched');
  assert.ok(isTableName('List.XLSX') && isTableName('a.csv') && !isTableName('a.pdf'));
  assert.throws(() => toCsvBuffer(Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.from('garbage')]), 'bad.xlsx'), /valid|xlsx/i);
  // The shortlist reader works on the converted sheet.
  assert.equal(parseShortlist(toCsvBuffer(fx('cgpa.xlsx'), 'cgpa.xlsx')).rows.length, 2);
});

test('CGPA update accepts an .xlsx upload', async () => {
  const h = await startApp();
  const admin = await h.addAuthUser('admin@iiitd.test', 'admin');
  await h.addStudent({ roll: '2024001', name: 'Asha Rao', cgpa: 8.0 });
  await h.addStudent({ roll: '2024002', name: 'Ben Thomas', cgpa: 7.5 });
  const p = await h.call('POST', '/cgpa/preview', { token: admin, form: xlsxForm('cgpa.xlsx') });
  assert.equal(p.status, 200, JSON.stringify(p.body));
  assert.deepEqual(p.body.rows.map((r) => [r.status, r.cgpa]).sort(), [['update', 7.9], ['update', 8.4]]);
  // The converter endpoint used by the bulk student import page.
  const c = await h.call('POST', '/tabular/csv', { token: admin, form: xlsxForm('cgpa_libreoffice.xlsx') });
  assert.equal(c.status, 200);
  assert.match(c.body.csv, /Asha Rao,2024001,8\.4/);
  const stu = await h.addStudent({ roll: 'S9', name: 'Stu' });
  assert.equal((await h.call('POST', '/tabular/csv', { token: stu.token, form: xlsxForm('cgpa.xlsx') })).status, 403);
  await h.stop();
});
