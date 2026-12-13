import { useMemo, useState } from 'react';
import { api } from '../api.js';
import { Badge, Page, useAction } from '../ui.jsx';

const STATUS = {
  update: ['green', 'will update'], unchanged: ['grey', 'no change'], not_found: ['red', 'not found'],
  invalid: ['red', 'invalid'], duplicate: ['amber', 'duplicate'],
};
const FILTERS = [['all', 'All'], ['update', 'Changes'], ['problems', 'Problems']];

// Bulk CGPA update from the academic office's list (name, roll number, updated CGPA), saved as CSV.
export default function UpdateCgpa() {
  const [preview, setPreview] = useState(null);
  const [picked, setPicked] = useState(new Set());
  const [filter, setFilter] = useState('all');
  const [label, setLabel] = useState('');
  const [result, setResult] = useState(null);
  const up = useAction();
  const apply = useAction();

  const onFile = (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setResult(null);
    up.run(async () => {
      const form = new FormData(); form.append('file', f);
      const p = await api.upload('/cgpa/preview', form);
      setPreview(p);
      // Rows with a warning start unticked so nothing unusual goes in by accident.
      setPicked(new Set(p.rows.filter((x) => x.status === 'update' && x.warnings.length === 0).map((x) => x.studentId)));
      setLabel(f.name.replace(/\.[^.]+$/, ''));
    });
  };

  const rows = useMemo(() => (preview?.rows || []).filter((x) =>
    filter === 'all' ? true : filter === 'update' ? x.status === 'update' : !['update', 'unchanged'].includes(x.status) || x.warnings?.length), [preview, filter]);

  const toggle = (id) => setPicked((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const pickable = (preview?.rows || []).filter((x) => x.status === 'update');

  const submit = () => apply.run(async () => {
    const updates = pickable.filter((x) => picked.has(x.studentId)).map((x) => ({ studentId: x.studentId, cgpa: x.cgpa }));
    const r = await api.post('/cgpa/apply', { updates, label });
    setResult(r); setPreview(null);
  });

  const S = preview?.summary;
  return (
    <Page title="Update CGPA">
      <p className="muted">Upload the list from the academic office after each semester: a CSV or Excel (.xlsx) file with the student's name, roll number and updated CGPA. Students are matched by roll number. You see every change before anything is saved.</p>
      <div className="card">
        <div className="row">
          <input type="file" accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={onFile} style={{ maxWidth: 360 }} />
          {up.busy && <span className="muted">Reading…</span>}
        </div>
        <p className="muted small" style={{ margin: '8px 0 0' }}>Columns can be in any order, for example <code>Name, Roll Number, CGPA</code>. Excel files use the first sheet.</p>
        {up.error && <p className="error">{up.error}</p>}
      </div>

      {result && (
        <div className="card"><b>Done.</b> {result.updated} student{result.updated === 1 ? '' : 's'} updated{result.skipped ? `, ${result.skipped} already had that CGPA` : ''}.{result.becameEligible > 0 && ` ${result.becameEligible} became eligible for placement.`}{result.becameIneligible > 0 && ` ${result.becameIneligible} became not eligible (below the minimum).`} The change is in the audit log.</div>
      )}

      {preview && (
        <>
          <div className="row" style={{ margin: '12px 0' }}>
            <Badge tone="green">{S.update} to update</Badge>
            <Badge tone="grey">{S.unchanged} unchanged</Badge>
            {S.becomeEligible > 0 && <Badge tone="green">{S.becomeEligible} become eligible</Badge>}
            {S.becomeIneligible > 0 && <Badge tone="red">{S.becomeIneligible} become not eligible</Badge>}
            {S.warned > 0 && <Badge tone="amber">{S.warned} need a look</Badge>}
            {S.notFound > 0 && <Badge tone="red">{S.notFound} not found</Badge>}
            {S.invalid > 0 && <Badge tone="red">{S.invalid} invalid</Badge>}
            {S.duplicate > 0 && <Badge tone="amber">{S.duplicate} duplicate</Badge>}
            <span style={{ marginLeft: 'auto' }} className="row">
              {FILTERS.map(([k, l]) => <button key={k} className={filter === k ? 'primary sm' : 'sm'} onClick={() => setFilter(k)}>{l}</button>)}
            </span>
          </div>
          <div className="table-wrap"><table>
            <thead><tr>
              <th><input type="checkbox" aria-label="Select all" checked={pickable.length > 0 && pickable.every((x) => picked.has(x.studentId))}
                onChange={(e) => setPicked(e.target.checked ? new Set(pickable.map((x) => x.studentId)) : new Set())} /></th>
              <th>Row</th><th>Roll number</th><th>Name</th><th>Current</th><th>New</th><th>Status</th>
            </tr></thead>
            <tbody>{rows.map((x) => (
              <tr key={x.line}>
                <td>{x.status === 'update' && <input type="checkbox" checked={picked.has(x.studentId)} onChange={() => toggle(x.studentId)} aria-label={`Update ${x.roll}`} />}</td>
                <td className="muted">{x.line}</td>
                <td>{x.roll}</td>
                <td>{x.systemName || x.name}{x.systemName && x.name && x.systemName !== x.name && <div className="muted small">sheet: {x.name}</div>}</td>
                <td>{x.current ?? '—'}</td>
                <td><b>{x.cgpa ?? '—'}</b>{x.status === 'update' && x.current != null && <span className={x.cgpa >= x.current ? 'muted small' : 'error small'}> {x.cgpa >= x.current ? '+' : ''}{(x.cgpa - x.current).toFixed(2)}</span>}</td>
                <td><Badge tone={STATUS[x.status][0]}>{STATUS[x.status][1]}</Badge>
                  {x.eligibility === 'eligible' && <div className="small" style={{ color: 'var(--green)' }}>Will become eligible for placement</div>}
                  {x.note && <div className="muted small">{x.note}</div>}
                  {x.warnings?.map((w) => <div className="small" key={w} style={{ color: 'var(--amber)' }}>{w}</div>)}
                </td>
              </tr>
            ))}</tbody>
          </table></div>
          {apply.error && <p className="error">{apply.error}</p>}
          <div className="row" style={{ marginTop: 12 }}>
            <input style={{ maxWidth: 260 }} value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Label for the audit log (e.g. Monsoon 2026)" />
            <button onClick={() => setPreview(null)}>Cancel</button>
            <button className="primary" disabled={apply.busy || picked.size === 0} onClick={submit}>{apply.busy ? 'Saving…' : `Update ${picked.size} student${picked.size === 1 ? '' : 's'}`}</button>
          </div>
        </>
      )}
    </Page>
  );
}
