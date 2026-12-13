import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Badge, Loading, Page, PromptDialog, StatusBadge, useAction, useLoad } from '../ui.jsx';
import { fmt } from '../util.js';
import Select from '../../components/Select.jsx';

const STATUS_TONE = { pending: 'amber', active: 'red', completed: 'grey', lifted: 'green', dismissed: 'grey' };
const STATUS_LABEL = { pending: 'under review', active: 'in force', completed: 'served', lifted: 'lifted', dismissed: 'withdrawn' };
const StatusPill = ({ value }) => <Badge tone={STATUS_TONE[value] || 'grey'}>{STATUS_LABEL[value] || value}</Badge>;

// ---------------- Student: my penalties ----------------
export function MyPenalties() {
  const list = useLoad(() => api.get('/penalties/mine'));
  const [appealing, setAppealing] = useState(null);
  const { run, busy, error, setError } = useAction();
  return (
    <Page title="Penalties">
      <p className="muted">Penalties follow the Placement Policy 2026-27. If you think one is wrong, appeal it and the placement office will review it.</p>
      <Loading state={list} />
      {list.data?.length === 0 && <div className="card"><b>Nothing here.</b> <span className="muted">You have no penalties on record.</span></div>}
      {appealing && (
        <PromptDialog title="Appeal this penalty" label="What should the placement office know?" minLength={10} confirmLabel="Send appeal" busy={busy} error={error}
          onCancel={() => { setAppealing(null); setError(''); }}
          onSubmit={(text) => run(async () => { await api.post(`/penalties/${appealing.id}/appeal`, { text }); setAppealing(null); list.reload(); })}>
          {appealing.title} ({appealing.ruleCode}). Your appeal goes to the Placement Head first, then the Faculty in Charge and the Director if it is not resolved.
        </PromptDialog>
      )}
      {list.data?.map((p) => (
        <div className="card" key={p.id}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div>
              <h3>{p.title} <span className="muted">· {p.ruleCode}</span></h3>
              <div className="muted small">{[p.cycle && `Cycle ${p.cycle}`, p.jobTitle, `Recorded ${fmt(p.createdAt)}`].filter(Boolean).join(' · ')}</div>
            </div>
            <StatusPill value={p.status} />
          </div>
          {p.reason && <p className="small"><b>Reason:</b> {p.reason}</p>}
          <p className="small"><b>What it means:</b> {p.consequence}.</p>
          {p.appealAt ? (
            <p className="small muted">You appealed on {fmt(p.appealAt)}{p.escalationLabel ? ` · now with the ${p.escalationLabel}` : ' · waiting for review'}.</p>
          ) : ['pending', 'active', 'completed'].includes(p.status) && (
            <button className="sm" onClick={() => setAppealing(p)}>Appeal</button>
          )}
        </div>
      ))}
    </Page>
  );
}

// ---------------- Admin ----------------
const TABS = [['pending', 'To review'], ['active', 'In force'], ['appealed', 'Appeals'], ['all', 'All']];

function RecordDialog({ rules, onClose, onDone }) {
  const [f, setF] = useState({ rollNumber: '', ruleCode: '', reason: '', evidence: '' });
  const { run, busy, error } = useAction();
  const rule = rules.find((r) => r.code === f.ruleCode);
  const groups = [...new Set(rules.map((r) => r.group))];
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="modal-back" role="dialog" aria-modal="true" aria-label="Record a violation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 560 }}>
        <h2 style={{ margin: '0 0 12px' }}>Record a violation</h2>
        <div className="field"><label>Student roll number</label><input value={f.rollNumber} onChange={(e) => setF({ ...f, rollNumber: e.target.value })} autoFocus /></div>
        <div className="field"><label>Rule</label>
          <Select value={f.ruleCode} onChange={(e) => setF({ ...f, ruleCode: e.target.value })}>
            <option value="">Choose a rule…</option>
            {groups.map((g) => <optgroup key={g} label={g}>{rules.filter((r) => r.group === g).map((r) => <option key={r.code} value={r.code}>{r.code} · {r.title}</option>)}</optgroup>)}
          </Select>
        </div>
        {rule && <p className="muted small">{rule.policy} Consequence: {conseq(rule)}</p>}
        <div className="field"><label>Reason</label><textarea rows={3} value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} /></div>
        <div className="field"><label>Evidence (optional)</label><textarea rows={2} value={f.evidence} onChange={(e) => setF({ ...f, evidence: e.target.value })} placeholder="Company email, invigilator report, document reference…" /></div>
        <p className="muted small">It takes effect straight away and the student is emailed.</p>
        {error && <p className="error">{error}</p>}
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button onClick={onClose}>Cancel</button>
          <button className="primary" disabled={busy || !f.rollNumber.trim() || !f.ruleCode || f.reason.trim().length < 3}
            onClick={() => run(async () => { await api.post('/penalties', f); onDone(); })}>{busy ? 'Saving…' : 'Record'}</button>
        </div>
      </div>
    </div>
  );
}

function conseq(r) {
  const parts = [];
  if (r.blocks === 'debar_companies') parts.push(`debarred from the next ${r.total} ${r.category === 'A_PLUS' ? 'A+ companies' : 'companies'}`);
  if (r.blocks === 'debar_cycle') parts.push('debarred for the rest of the cycle');
  if (r.blocks === 'deregister') parts.push('deregistered from the cycle');
  if (r.flags.includes('no_dues')) parts.push('No-Dues on hold');
  if (r.flags.includes('disciplinary')) parts.push('referred to the disciplinary committee');
  return parts.join(', ') || 'recorded only';
}

function CaseDialog({ id, onClose, onChanged }) {
  const c = useLoad(() => api.get(`/penalties/${id}`), [id]);
  const [ask, setAsk] = useState(null); // { action, title, label }
  const { run, busy, error, setError } = useAction();
  const d = c.data;
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && !ask && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose, ask]);
  const act = (action, note) => run(async () => { await api.post(`/penalties/${id}/${action}`, { note }); setAsk(null); c.reload(); onChanged(); });
  return (
    <div className="modal-back" role="dialog" aria-modal="true" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 640 }}>
        <Loading state={c} />
        {d && (
          <>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <div><h2 style={{ margin: 0 }}>{d.title}</h2><div className="muted small">{d.ruleCode} · {d.student.rollNo} {d.student.name} · cycle {d.cycle}</div></div>
              <StatusPill value={d.status} />
            </div>
            <p className="small"><b>Consequence:</b> {d.consequence}.</p>
            {d.reason && <p className="small"><b>Reason:</b> {d.reason}</p>}
            {d.evidence && <p className="small"><b>Evidence:</b> {d.evidence}</p>}
            {d.jobTitle && <p className="small"><b>Job:</b> {d.jobTitle}</p>}
            {d.appealAt && <p className="small" style={{ background: 'var(--soft, #f3f4f2)', padding: 10, borderRadius: 8 }}><b>Appeal ({fmt(d.appealAt)}):</b> {d.appealText}<br /><span className="muted">{d.escalationLabel ? `With the ${d.escalationLabel}` : 'Not yet escalated'}</span></p>}
            <h3 style={{ margin: '12px 0 4px' }}>History</h3>
            {d.events.map((e, i) => (
              <div className="small" key={i}><b>{e.action}</b> <span className="muted">{fmt(e.at)}{e.actor ? ` · ${e.actor}` : ' · system'}</span>{e.note && <div className="muted">{e.note}</div>}</div>
            ))}
            {error && !ask && <p className="error">{error}</p>}
            <div className="row" style={{ justifyContent: 'flex-end', marginTop: 12 }}>
              <button onClick={onClose}>Close</button>
              {d.appealAt && d.escalationStep < 3 && ['active', 'completed', 'pending'].includes(d.status) && <button onClick={() => setAsk({ action: 'escalate', title: 'Escalate the appeal', label: `Note for the ${['Placement Head', 'Faculty in Charge', 'Director'][d.escalationStep]}` })}>Escalate</button>}
              {['pending', 'active'].includes(d.status) && <button onClick={() => setAsk({ action: 'dismiss', title: 'Withdraw this case', label: 'Why is it being withdrawn?' })}>Dismiss</button>}
              {['active', 'completed'].includes(d.status) && <button onClick={() => setAsk({ action: 'lift', title: 'Lift this penalty', label: 'Why is it being lifted?' })}>Lift</button>}
              {d.status === 'pending' && <button className="primary" disabled={busy} onClick={() => run(async () => { await api.post(`/penalties/${id}/confirm`, {}); c.reload(); onChanged(); })}>Confirm</button>}
            </div>
          </>
        )}
      </div>
      {ask && (
        <PromptDialog title={ask.title} label={ask.label} confirmLabel="Save" busy={busy} error={error}
          onCancel={() => { setAsk(null); setError(''); }} onSubmit={(note) => act(ask.action, note)} />
      )}
    </div>
  );
}

export function AdminPenalties() {
  const [tab, setTab] = useState('pending');
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  const [open, setOpen] = useState(null);
  const [recording, setRecording] = useState(false);
  const rules = useLoad(() => api.get('/penalties/rules'));
  useEffect(() => { const t = setTimeout(() => setDebounced(q), 250); return () => clearTimeout(t); }, [q]);
  const list = useLoad(() => {
    const p = new URLSearchParams();
    if (tab === 'appealed') p.set('appealed', '1'); else p.set('status', tab);
    if (debounced) p.set('q', debounced);
    return api.get(`/penalties?${p}`);
  }, [tab, debounced]);
  return (
    <Page title="Penalties" actions={<button className="primary" onClick={() => setRecording(true)}>Record violation</button>}>
      {recording && rules.data && <RecordDialog rules={rules.data.rules} onClose={() => setRecording(false)} onDone={() => { setRecording(false); setTab('active'); list.reload(); }} />}
      {open && <CaseDialog id={open} onClose={() => setOpen(null)} onChanged={list.reload} />}
      <p className="muted">Cycle {rules.data?.cycle}. Absences at a first round are proposed automatically; confirm or dismiss them here.</p>
      <div className="row" style={{ marginBottom: 12 }}>
        {TABS.map(([k, label]) => <button key={k} className={tab === k ? 'primary' : ''} onClick={() => setTab(k)}>{label}</button>)}
        <input style={{ maxWidth: 280, marginLeft: 'auto' }} placeholder="Search roll number, name or email" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <Loading state={list} />
      {list.data?.length === 0 && <p className="muted">Nothing in this view.</p>}
      {list.data?.length > 0 && (
        <div className="table-wrap"><table>
          <thead><tr><th>Student</th><th>Rule</th><th>Status</th><th>Consequence</th><th>Recorded</th><th></th></tr></thead>
          <tbody>{list.data.map((p) => (
            <tr key={p.id}>
              <td>{p.student.rollNo}<div className="muted small">{p.student.name}</div></td>
              <td><b>{p.ruleCode}</b><div className="muted small">{p.title}</div></td>
              <td><StatusPill value={p.status} />{p.appealAt && <> <Badge tone="amber">appeal</Badge></>}</td>
              <td className="small">{p.consequence}</td>
              <td>{fmt(p.createdAt)}</td>
              <td><button className="sm" onClick={() => setOpen(p.id)}>Open</button></td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
    </Page>
  );
}
