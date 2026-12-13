import { useState } from 'react';
import { api } from '../api.js';
import { Loading, Page, Badge, useAction, useLoad } from '../ui.jsx';
import { useCycle } from '../cycle.jsx';
import { askConfirm, askText, tell } from '../../shell/dialogs.jsx';

const PRESETS = [
  { label: '2027_Finalyear', name: '2027_Finalyear', batch: 2027, programs: ['BTech', 'MTech'], hint: 'Final-year B.Tech and M.Tech' },
  { label: '2028_Prefinal year', name: '2028_Prefinal year', batch: 2028, programs: ['BTech'], hint: 'Pre-final-year B.Tech' },
];
const PROG = { BTech: 'B.Tech', MTech: 'M.Tech' };

export function Cycles() {
  const cyc = useCycle();
  const list = useLoad(() => api.get('/cycles'));
  const [f, setF] = useState({ name: '', batch: '', programs: ['BTech'] });
  const { run, busy, error } = useAction();
  const done = () => { list.reload(); cyc.reload(); };
  const create = (e) => {
    e.preventDefault();
    run(async () => {
      const c = await api.post('/cycles', { name: f.name.trim(), batch: Number(f.batch), programs: f.programs });
      setF({ name: '', batch: '', programs: ['BTech'] });
      cyc.setSelected(c.id);
      done();
    });
  };
  const toggle = (p) => setF({ ...f, programs: f.programs.includes(p) ? f.programs.filter((x) => x !== p) : [...f.programs, p] });
  const rename = async (c) => {
    const name = await askText('New name for this cycle', { title: 'Rename cycle', defaultValue: c.name, confirmLabel: 'Rename' });
    if (name && name.trim() && name.trim() !== c.name) run(async () => { await api.patch(`/cycles/${c.id}`, { name: name.trim() }); done(); });
  };
  const remove = async (c) => {
    if (await askConfirm(`Delete the cycle "${c.name}"? This only works while it has no jobs.`, { title: 'Delete cycle', confirmLabel: 'Delete', danger: true })) {
      run(async () => { await api.del(`/cycles/${c.id}`); done(); });
    }
  };
  const rows = list.data?.cycles || [];
  return (
    <Page title="Cycles">
      <p className="muted">A cycle is a placement season for one batch, for example 2027_Finalyear for final-year B.Tech and M.Tech. Every job belongs to one cycle, and students only see and apply to jobs of their own cycle. Use the Cycle dropdown in the sidebar to switch between them.</p>
      <Loading state={list} />
      {list.data && !rows.length && <p className="card">No cycles yet. Create one below to start grouping jobs by batch.</p>}
      {rows.length > 0 && (
        <div className="table-wrap"><table>
          <thead><tr><th>Cycle</th><th>Batch</th><th>Programs</th><th>Students</th><th>Jobs</th><th></th></tr></thead>
          <tbody>{rows.map((c) => (
            <tr key={c.id}>
              <td>{c.name} {cyc.selected === c.id && <Badge tone="green">Showing</Badge>}</td>
              <td>{c.batch}</td>
              <td>{c.programs.map((p) => PROG[p] || p).join(', ')}</td>
              <td>{c.students}</td>
              <td>{c.jobs}{c.openJobs ? ` (${c.openJobs} open)` : ''}</td>
              <td className="row">
                <button className="sm" onClick={() => cyc.setSelected(c.id)}>Switch to</button>
                <button className="sm" onClick={() => rename(c)}>Rename</button>
                <button className="sm danger" onClick={() => remove(c)}>Delete</button>
              </td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
      {list.data?.unassignedJobs > 0 && <p className="muted small">{list.data.unassignedJobs} older job(s) are not in any cycle. Edit a job and pick a cycle to move it. They appear under "Unassigned" in the dropdown.</p>}

      <h2>New cycle</h2>
      <form onSubmit={create} className="card form-grid">
        <div className="field" style={{ gridColumn: '1 / -1' }}>
          <label>Quick fill</label>
          <div className="row">{PRESETS.map((p) => (
            <button type="button" key={p.name} className="sm" title={p.hint} onClick={() => setF({ name: p.name, batch: String(p.batch), programs: p.programs })}>{p.label}</button>
          ))}</div>
        </div>
        <div className="field"><label>Name</label><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required maxLength={100} placeholder="2027_Finalyear" /></div>
        <div className="field"><label>Graduating batch (year)</label><input type="number" min="2000" max="2100" value={f.batch} onChange={(e) => setF({ ...f, batch: e.target.value })} required placeholder="2027" /></div>
        <div className="field" style={{ gridColumn: '1 / -1' }}>
          <label>Programs in this cycle</label>
          <div className="row">{Object.entries(PROG).map(([k, v]) => (
            <label key={k} style={{ display: 'inline-flex', gap: 6, alignItems: 'center', margin: 0 }}><input type="checkbox" checked={f.programs.includes(k)} onChange={() => toggle(k)} />{v}</label>
          ))}</div>
        </div>
        <p className="muted small" style={{ gridColumn: '1 / -1' }}>Batch and programs cannot be changed later, because jobs and students are tied to them. A student can belong to only one cycle, so two cycles cannot cover the same batch and program.</p>
        {error && <p className="error" style={{ gridColumn: '1 / -1' }}>{error}</p>}
        <div><button className="primary" disabled={busy || !f.programs.length}>{busy ? 'Saving…' : 'Create cycle'}</button></div>
      </form>
    </Page>
  );
}
