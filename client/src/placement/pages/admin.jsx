import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { Loading, Page, StatusBadge, Badge, useAction, useLoad, ConfirmDialog, DateTimeField, PromptDialog } from '../ui.jsx';
import { fmt, localToIso, apiToLocal, groupText, criteriaText, CATEGORY_LABEL, JOB_TYPE_LABEL, KIND_LABEL, PROG_LABEL } from '../util.js';
import { askConfirm, askText, tell } from '../../shell/dialogs.jsx';
import { useCycle, withCycle, CycleTag } from '../cycle.jsx';

// ---------------- Dashboard ----------------
export function Dashboard() {
  const { param } = useCycle();
  const s = useLoad(() => api.get(withCycle('/admin/stats', param)), [param]);
  const items = s.data && [
    ['Students', s.data.students], ['Active', s.data.activeStudents], ['Eligible now', s.data.eligible], ['Placed', s.data.placed],
    ['Open jobs', s.data.openJobs], ['Applications', s.data.applications], ['Pending offers', s.data.pendingOffers],
  ];
  return (
    <Page title="Overview" actions={<><CycleTag /><Link className="btn primary" to="/placement/admin/jobs/new">New job</Link></>}>
      <Loading state={s} />
      <div className="grid">{items?.map(([k, v]) => <div className="stat" key={k}><b>{v}</b><span className="muted">{k}</span></div>)}</div>
    </Page>
  );
}

// ---------------- Students ----------------
export function Students() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const list = useLoad(() => api.get(`/students?q=${encodeURIComponent(q)}${status ? `&status=${status}` : ''}`), [q, status]);
  const { run, error } = useAction();
  const setStatusFor = (s, next) => run(async () => { await api.patch(`/students/${s.id}/status`, { status: next }); list.reload(); });
  return (
    <Page title="Active / inactive students">
      <p className="muted small">
        Mark a student inactive when they leave the placement pool. Inactive students cannot apply, and their personal data is erased 12 months later.
        Profiles, eligibility and bans are still edited in the Student Directory.
      </p>
      <div className="row" style={{ margin: '12px 0' }}>
        <input placeholder="Search roll number, name or email" value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 320 }} />
        <Select value={status} onChange={(e) => setStatus(e.target.value)} style={{ maxWidth: 160 }}>
          <option value="">All</option><option value="active">Active</option><option value="inactive">Inactive</option>
        </Select>
      </div>
      {error && <p className="error">{error}</p>}
      <Loading state={list} />
      <div className="table-wrap"><table>
        <thead><tr><th>Roll no</th><th>Name</th><th>Branch</th><th>CGPA</th><th>Status</th><th>Placement</th><th /></tr></thead>
        <tbody>{list.data?.map((s) => (
          <tr key={s.id}>
            <td>{s.rollNo}</td>
            <td>{s.name}<div className="muted small">{s.email}</div></td>
            <td>{s.branch} · {s.batch}</td><td>{s.cgpa}</td>
            <td><StatusBadge value={s.status} />{s.inactiveSince && <div className="muted small">since {fmt(s.inactiveSince)}</div>}</td>
            <td>{s.placedAt ? <Badge tone="green">Placed</Badge> : s.banned ? <Badge tone="red">Banned</Badge> : s.eligible ? <Badge tone="blue">Eligible</Badge> : <Badge tone="red">Not eligible</Badge>}
              {!s.eligible && !s.placedAt && s.ineligibleReason && <div className="muted small">{s.ineligibleReason}</div>}</td>
            <td><button className="sm" onClick={() => setStatusFor(s, s.status === 'active' ? 'inactive' : 'active')}>{s.status === 'active' ? 'Mark inactive' : 'Mark active'}</button></td>
          </tr>
        ))}</tbody>
      </table></div>
    </Page>
  );
}

// ---------------- Jobs ----------------
export function AdminJobs() {
  const { param } = useCycle();
  const jobs = useLoad(() => api.get(withCycle('/jobs/manage', param)), [param]);
  const [target, setTarget] = useState(null);
  const { run, busy, error, setError } = useAction();
  return (
    <Page title="Jobs" actions={<><CycleTag /><Link className="btn primary" to="/placement/admin/jobs/new">New job</Link></>}>
      <Loading state={jobs} />
      {target && (
        <ConfirmDialog title="Delete this job?" danger confirmLabel="Delete job" busy={busy} error={error}
          onCancel={() => { setTarget(null); setError(''); }}
          onConfirm={() => run(async () => { await api.del(`/jobs/${target.id}?force=1`); setTarget(null); jobs.reload(); })}>
          {target.title} at {target.company}{target.applicantCount ? ` and its ${target.applicantCount} application(s)` : ''} will be removed permanently. This cannot be undone.
        </ConfirmDialog>
      )}
      <div className="table-wrap"><table>
        <thead><tr><th>Job</th><th>Company</th><th>Cycle</th><th>Status</th><th>Applicants</th><th>Deadline</th><th></th></tr></thead>
        <tbody>{jobs.data?.map((j) => (
          <tr key={j.id}><td><Link to={`/placement/admin/jobs/${j.id}`}>{j.title}</Link></td><td>{j.company}</td><td>{j.cycleName || <span className="muted">None</span>}</td><td><StatusBadge value={j.status} /></td><td>{j.applicantCount}</td><td>{j.applyDeadline ? fmt(j.applyDeadline) : <span className="muted">No deadline</span>}</td>
            <td>{j.status === 'draft'
              ? <button className="sm primary" onClick={async () => (await askConfirm('Finalise and open this job? It becomes visible to eligible students and they are emailed.', { title: 'Open job', confirmLabel: 'Open' })) && api.patch(`/jobs/${j.id}`, { status: 'open' }).then(jobs.reload).catch((e) => tell(e.message))}>Finalise &amp; open</button>
              : <Link className="btn sm" to={`/placement/admin/jobs/${j.id}`}>Manage</Link>}
              {' '}<Link className="btn sm" to={`/placement/admin/jobs/${j.id}/edit`}>Edit</Link>
              {' '}<button className="sm danger" onClick={() => { setError(''); setTarget(j); }}>Delete</button></td></tr>
        ))}</tbody>
      </table></div>
    </Page>
  );
}

import { BRANCHES_BY_PROGRAM } from '../branches.js';
import Select from '../../components/Select.jsx';

const REQ = <span style={{ color: 'var(--danger, #b42318)' }} title="Required">*</span>;
const blankRound = () => ({ name: '', kind: 'test', scheduledAt: '', venue: '' });

// Used for both "New job" and "Edit job" (when the route has an :id).
export function JobForm() {
  const nav = useNavigate();
  const { id: editId } = useParams();
  const editing = !!editId;
  const existing = useLoad(() => (editId ? api.get(`/jobs/${editId}`) : Promise.resolve(null)), [editId]);
  const companies = useLoad(() => api.get('/jobs/companies'));
  const meta = useLoad(() => api.get('/jobs/meta'));
  const cyc = useCycle();
  const [f, setF] = useState({ companyName: '', title: '', description: '', location: '', ctcMin: '', ctcMax: '', stipendMin: '', stipendMax: '', minCgpaBtech: '', minCgpaMtech: '', min10thBtech: '', min12thBtech: '', min10thMtech: '', min12thMtech: '', minBtechCgpaMtech: '', branchesBtech: [], branchesMtech: [], maxBacklogs: '', targetGroups: [], category: '', jobType: 'fulltime', applyDeadline: '', disabilityOnly: false, cycleId: '', targetPrograms: [] });
  const [files, setFiles] = useState([]);
  const [removeIds, setRemoveIds] = useState([]);
  const [payDirty, setPayDirty] = useState(false);
  const [rounds, setRounds] = useState([{ ...blankRound(), name: 'Online test' }]);
  const [questions, setQuestions] = useState([]);
  const setQ = (i, patch) => setQuestions(questions.map((q, j) => (j === i ? { ...q, ...patch } : q)));
  // Sent to the server: blank questions are dropped and options become a list.
  const questionsBody = () => questions.filter((q) => q.label.trim()).map((q) => ({ id: q.id, label: q.label.trim(), kind: q.kind, required: q.required, options: (q.kind === 'text' || q.kind === 'file') ? [] : q.optionsText.split('\n').map((o) => o.trim()).filter(Boolean) }));
  const { busy, error, run } = useAction();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  // Boxes start all ticked. Internally an empty list means "everyone", so a new branch or group is never left out;
  // at least one box has to stay ticked.
  const isOn = (list, item) => list.length === 0 || list.includes(item);
  const flip = (list, all, item, on) => {
    const cur = list.length ? list : all;
    const next = all.filter((x) => (x === item ? on : cur.includes(x)));
    if (!next.length) { tell('Keep at least one ticked.'); return list; }
    return next.length === all.length ? [] : next;
  };
  const setPay = (k) => (e) => { setPayDirty(true); setF({ ...f, [k]: e.target.value }); };
  const cycleList = cyc.cycles;
  const pickedCycle = cycleList.find((c) => c.id === f.cycleId) || null;
  const hasApplicants = !!existing.data?.applicantCount;
  // Which programs this job is open to, so only their rules are asked for.
  const progs = pickedCycle ? (f.targetPrograms.length ? f.targetPrograms : pickedCycle.programs) : ['BTech', 'MTech'];
  const showCtc = f.jobType !== 'internship';
  const showStipend = f.jobType === 'internship' || f.jobType === 'intern_6m' || f.jobType === 'intern_6m_ft';
  // New jobs start in the cycle chosen in the sidebar.
  useEffect(() => { if (!editing && cyc.current && !f.cycleId) setF((x) => ({ ...x, cycleId: cyc.current.id })); }, [editing, cyc.current?.id]);
  const setRound = (i, k, v) => setRounds(rounds.map((r, j) => (j === i ? { ...r, [k]: v } : r)));

  // Fill the form from the saved job when editing.
  useEffect(() => {
    const j = existing.data;
    if (!j) return;
    setF({
      companyName: j.company || '', title: j.title || '', description: j.description || '', location: j.location || '',
      ctcMin: j.ctcMin ?? '', ctcMax: j.ctcMax ?? '', stipendMin: j.stipendMin ?? '', stipendMax: j.stipendMax ?? '',
      // The older single "minimum CGPA / branches" applies to both programs, so show it in each.
      minCgpaBtech: j.minCgpaBtech ?? j.minCgpa ?? '', minCgpaMtech: j.minCgpaMtech ?? j.minCgpa ?? '',
      branchesBtech: j.allowedBranchesBtech.length ? j.allowedBranchesBtech : j.allowedBranches || [],
      branchesMtech: j.allowedBranchesMtech.length ? j.allowedBranchesMtech : j.allowedBranches || [],
      min10thBtech: j.min10thBtech ?? '', min12thBtech: j.min12thBtech ?? '', min10thMtech: j.min10thMtech ?? '', min12thMtech: j.min12thMtech ?? '', minBtechCgpaMtech: j.minBtechCgpaMtech ?? '',
      maxBacklogs: j.maxBacklogs ?? '', targetGroups: j.targetGroups || [],
      category: j.category || '', jobType: j.jobType || 'fulltime', applyDeadline: apiToLocal(j.applyDeadline),
      disabilityOnly: !!j.disabilityOnly,
      cycleId: j.cycleId || '', targetPrograms: j.targetPrograms || [],
    });
    setQuestions((j.questions || []).map((q) => ({ id: q.id, label: q.label, kind: q.kind, required: q.required, optionsText: (q.options || []).join('\n') })));
    setRounds(j.rounds.map((r) => ({ id: r.id, name: r.name, kind: r.kind, scheduledAt: apiToLocal(r.scheduledAt), venue: r.venue || '', status: r.status, seq: r.seq })));
  }, [existing.data]);

  const n = (v) => (v === '' || v == null ? null : Number(v));
  // On an existing job pay is only sent when it was touched, so an older free-text CTC is not wiped.
  const payBody = () => (editing && !payDirty ? {} : {
    ctcMin: showCtc ? n(f.ctcMin) : null, ctcMax: showCtc ? n(f.ctcMax) : null,
    stipendMin: showStipend ? n(f.stipendMin) : null, stipendMax: showStipend ? n(f.stipendMax) : null,
  });
  // Per-program rules; the older shared values are cleared because each program now has its own.
  const criteriaBody = () => ({
    minCgpa: null, allowedBranches: [],
    min10thBtech: progs.includes('BTech') ? n(f.min10thBtech) : null, min12thBtech: progs.includes('BTech') ? n(f.min12thBtech) : null,
    min10thMtech: progs.includes('MTech') ? n(f.min10thMtech) : null, min12thMtech: progs.includes('MTech') ? n(f.min12thMtech) : null,
    minBtechCgpaMtech: progs.includes('MTech') ? n(f.minBtechCgpaMtech) : null,
    minCgpaBtech: progs.includes('BTech') ? n(f.minCgpaBtech) : null, minCgpaMtech: progs.includes('MTech') ? n(f.minCgpaMtech) : null,
    allowedBranchesBtech: progs.includes('BTech') ? f.branchesBtech : [], allowedBranchesMtech: progs.includes('MTech') ? f.branchesMtech : [],
  });
  const syncAttachment = async (id) => {
    for (const attId of removeIds) await api.del(`/jobs/${id}/attachments/${attId}`);
    if (files.length) { const fd = new FormData(); files.forEach((x) => fd.append('files', x)); await api.upload(`/jobs/${id}/attachments`, fd); }
  };

  const saveEdit = () => run(async () => {
    const j = existing.data;
    await api.patch(`/jobs/${editId}`, {
      title: f.title, description: f.description, location: f.location,
      ...payBody(),
      ...criteriaBody(),
      maxBacklogs: f.maxBacklogs === '' ? null : Number(f.maxBacklogs),
      targetGroups: f.targetGroups,
      ...(f.cycleId ? { cycleId: f.cycleId, targetPrograms: f.targetPrograms } : {}),
      category: f.category || null, jobType: f.jobType,
      disabilityOnly: !!f.disabilityOnly,
      applyDeadline: localToIso(f.applyDeadline),
      questions: questionsBody(),
    });
    await syncAttachment(editId);
    for (const r of rounds) {
      const old = j.rounds.find((x) => x.id === r.id);
      if (!old) continue;
      if (old.name !== r.name || old.kind !== r.kind || apiToLocal(old.scheduledAt) !== r.scheduledAt || (old.venue || '') !== r.venue) {
        await api.patch(`/jobs/rounds/${r.id}`, { name: r.name, kind: r.kind, scheduledAt: localToIso(r.scheduledAt), venue: r.venue });
      }
    }
    nav(`/placement/admin/jobs/${editId}`, { replace: true });
  });

  const submit = (e) => {
    e.preventDefault();
    if (editing) { saveEdit(); return; }
    run(async () => {
      const job = await api.post('/jobs', {
        companyName: f.companyName, title: f.title, description: f.description, location: f.location,
        ...payBody(),
        ...criteriaBody(),
        maxBacklogs: f.maxBacklogs === '' ? null : Number(f.maxBacklogs),
        targetGroups: f.targetGroups,
        cycleId: f.cycleId || undefined, targetPrograms: f.targetPrograms,
        category: f.category || null, jobType: f.jobType, disabilityOnly: !!f.disabilityOnly,
        applyDeadline: localToIso(f.applyDeadline),
        rounds: rounds.map((r) => ({ ...r, scheduledAt: localToIso(r.scheduledAt) })),
        questions: questionsBody(),
      });
      try { await syncAttachment(job.id); } catch (e) { tell(`The job was created, but the attachment failed: ${e.message}`); }
      nav(`/placement/admin/jobs/${job.id}`, { replace: true });
    });
  };
  return (
    <Page title={editing ? 'Edit job' : 'New job'} back={editing ? `/placement/admin/jobs/${editId}` : '/placement/admin/jobs'}>
      {editing && <Loading state={existing} />}
      <form onSubmit={submit}>
        {editing && <p className="muted small">Changes apply right away. Students who already applied are not removed if you tighten the rules. Moving a round's date or venue emails everyone still in the job.</p>}
        <div className="card form-grid">
          <div className="field"><label>Company {REQ}</label><input list="cos" value={f.companyName} onChange={set('companyName')} required disabled={editing} title={editing ? 'The company cannot be changed after the job is created' : undefined} /><datalist id="cos">{companies.data?.map((c) => <option key={c.id} value={c.name} />)}</datalist></div>
          <div className="field"><label>Job title {REQ}</label><input value={f.title} onChange={set('title')} required /></div>
          <div className="field"><label>Location</label><input value={f.location} onChange={set('location')} /></div>
          <div className="field"><label>Type {REQ}</label>
            <Select required value={f.jobType} onChange={set('jobType')}>
              <option value="fulltime">Full-time</option>
              <option value="internship">Internship</option>
              <option value="intern_6m">6-month internship</option>
              <option value="intern_6m_ft">6-month internship + FT</option>
              <option value="dream">Dream company</option>
            </Select>
          </div>
          <div className="field"><label>Company category {REQ}</label>
            <Select required value={f.category} onChange={set('category')}>
              <option value="">Choose…</option>
              <option value="A_PLUS">A+ (13 lakh or more)</option>
              <option value="A">A (7 to under 13 lakh)</option>
              <option value="B">B (under 7 lakh)</option>
              <option value="INTERN">Intern</option>
              <option value="DREAM">Dream</option>
            </Select>
          </div>
          {showCtc && (
            <div className="field"><label>CTC in lakh per annum {f.jobType === 'intern_6m' ? '(if converted to full-time)' : f.jobType === 'intern_6m_ft' ? '(full-time offer)' : ''}</label>
              <div className="row" style={{ gap: 6, flexWrap: 'nowrap', alignItems: 'center' }}>
                <input type="number" step="0.01" min="0" value={f.ctcMin} onChange={setPay('ctcMin')} placeholder="From, e.g. 12" aria-label="CTC from" style={{ minWidth: 0 }} />
                <span className="muted">to</span>
                <input type="number" step="0.01" min="0" value={f.ctcMax} onChange={setPay('ctcMax')} placeholder="To (optional)" aria-label="CTC to" style={{ minWidth: 0 }} />
              </div>
              <span className="muted small">Fill only the first box for a single value, or both for a range.{editing && existing.data?.ctcText && !existing.data.ctcMin ? ` Currently saved as "${existing.data.ctcText}".` : ''}</span>
            </div>
          )}
          {showStipend && (
            <div className="field"><label>Stipend in rupees per month</label>
              <div className="row" style={{ gap: 6, flexWrap: 'nowrap', alignItems: 'center' }}>
                <input type="number" min="0" step="1" value={f.stipendMin} onChange={setPay('stipendMin')} placeholder="From, e.g. 40000" aria-label="Stipend from" style={{ minWidth: 0 }} />
                <span className="muted">to</span>
                <input type="number" min="0" step="1" value={f.stipendMax} onChange={setPay('stipendMax')} placeholder="To (optional)" aria-label="Stipend to" style={{ minWidth: 0 }} />
              </div>
            </div>
          )}
          <div className="field"><label>Maximum backlogs (blank = no limit)</label><input type="number" min="0" value={f.maxBacklogs} onChange={set('maxBacklogs')} /></div>
          {[['BTech', 'B.Tech', 'minCgpaBtech', 'branchesBtech', 'min10thBtech', 'min12thBtech'], ['MTech', 'M.Tech', 'minCgpaMtech', 'branchesMtech', 'min10thMtech', 'min12thMtech']].filter(([code]) => progs.includes(code)).map(([code, label, cg, br, t10, t12]) => { const BRANCHES = BRANCHES_BY_PROGRAM[code]; return (
            <div className="field" key={code} style={{ gridColumn: '1 / -1', border: '1px solid var(--line-strong)', borderRadius: 8, padding: 10 }}>
              <label><b>{label}</b>: who can apply</label>
              <div className="row" style={{ gap: 8, alignItems: 'center' }}>
                <span className="small">Minimum CGPA</span>
                <input style={{ maxWidth: 110 }} type="number" step="0.01" min="0" max="10" value={f[cg]} onChange={set(cg)} aria-label={`${label} minimum CGPA`} />
                <span className="muted small">{code === 'MTech' ? 'M.Tech students are checked on their current CGPA.' : ''}</span>
              </div>
              <div className="row" style={{ gap: 8, alignItems: 'center', marginTop: 8 }}>
                <span className="small">Minimum 10th %</span>
                <input style={{ maxWidth: 90 }} type="number" step="0.01" min="0" max="100" value={f[t10]} onChange={set(t10)} aria-label={`${label} minimum 10th percent`} />
                <span className="small">Minimum 12th %</span>
                <input style={{ maxWidth: 90 }} type="number" step="0.01" min="0" max="100" value={f[t12]} onChange={set(t12)} aria-label={`${label} minimum 12th percent`} />
                {code === 'MTech' && <>
                  <span className="small">Minimum B.Tech CGPA</span>
                  <input style={{ maxWidth: 90 }} type="number" step="0.01" min="0" max="10" value={f.minBtechCgpaMtech} onChange={set('minBtechCgpaMtech')} aria-label="M.Tech minimum B.Tech CGPA" />
                </>}
              </div>
              <span className="muted small">Students without these marks on their profile cannot apply to a job that asks for them.</span>
              <label className="small" style={{ marginTop: 8 }}>Allowed branches</label>
              <div className="row">{BRANCHES.map((b) => (
                <label key={b} style={{ display: 'inline-flex', gap: 4, alignItems: 'center', margin: 0 }}>
                  <input type="checkbox" checked={isOn(f[br], b)} onChange={(e) => setF({ ...f, [br]: flip(f[br], BRANCHES, b, e.target.checked) })} />{b}
                </label>
              ))}</div>
            </div>
          ); })}
          {cycleList.length > 0 && (
            <div className="field" style={{ gridColumn: '1 / -1' }}>
              <label>Cycle {REQ}</label>
              <Select required={!editing} value={f.cycleId} onChange={(e) => setF({ ...f, cycleId: e.target.value, targetPrograms: [] })} disabled={editing && hasApplicants} title={editing && hasApplicants ? 'A job with applicants cannot move to another cycle' : undefined}>
                <option value="">Choose a cycle…</option>
                {cycleList.map((c) => <option key={c.id} value={c.id}>{c.name} (batch {c.batch})</option>)}
              </Select>
              <span className="muted small">Only students of this cycle can see or apply to the job.</span>
              {pickedCycle && pickedCycle.programs.length > 1 && (
                <div className="row" style={{ marginTop: 6 }}>
                  <span className="muted small">Open to programs:</span>
                  {pickedCycle.programs.map((p) => (
                    <label key={p} style={{ display: 'inline-flex', gap: 4, alignItems: 'center', margin: 0 }}>
                      <input type="checkbox" checked={isOn(f.targetPrograms, p)} onChange={(e) => setF({ ...f, targetPrograms: flip(f.targetPrograms, pickedCycle.programs, p, e.target.checked) })} />{p === 'BTech' ? 'B.Tech' : 'M.Tech'}
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}
          {!f.cycleId && (
          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label>Who can apply</label>
            <div className="row">{(meta.data?.groups || []).map((g) => (
              <label key={g.code} title={g.hint} style={{ display: 'inline-flex', gap: 6, alignItems: 'center', margin: 0, padding: '6px 10px', border: '1px solid var(--line-strong)', borderRadius: 8, color: 'var(--ink)' }}>
                <input type="checkbox" checked={isOn(f.targetGroups, g.code)} onChange={(e) => setF({ ...f, targetGroups: flip(f.targetGroups, (meta.data?.groups || []).map((x) => x.code), g.code, e.target.checked) })} />
                {g.label} <span className="muted small">({g.hint})</span>
              </label>
            ))}</div>
          </div>
          )}
          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label>Extra restrictions</label>
            <label className="row" style={{ gap: 8, fontWeight: 400 }}><input type="checkbox" checked={!!f.disabilityOnly} onChange={(e) => setF({ ...f, disabilityOnly: e.target.checked })} /> Only for specially abled (PwD) candidates. Other students will not see this job.</label>
          </div>
          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label>Attachments (optional, any file type, up to 10 files of 10 MB each)</label>
            {(existing.data?.attachments || []).filter((a) => !removeIds.includes(a.id)).map((a) => (
              <div className="row small" style={{ gap: 8 }} key={a.id}>
                <span>{a.name}</span><span className="muted">({Math.max(1, Math.round(a.size / 1024))} KB)</span>
                <button type="button" className="sm danger" onClick={() => setRemoveIds([...removeIds, a.id])}>Remove</button>
              </div>
            ))}
            {removeIds.length > 0 && <div className="small muted">{removeIds.length} file(s) will be removed when you save. <button type="button" className="sm" onClick={() => setRemoveIds([])}>Undo</button></div>}
            {files.map((x, i) => (
              <div className="row small" style={{ gap: 8 }} key={`${x.name}-${i}`}>
                <span>{x.name}</span><span className="muted">(new, {Math.max(1, Math.round(x.size / 1024))} KB)</span>
                <button type="button" className="sm" onClick={() => setFiles(files.filter((_, j) => j !== i))}>Remove</button>
              </div>
            ))}
            <input type="file" multiple value="" onChange={(e) => {
              const picked = [...(e.target.files || [])];
              const big = picked.find((x) => x.size > 10 * 1024 * 1024);
              if (big) { tell(`${big.name} is over 10 MB.`); return; }
              const kept = (existing.data?.attachments || []).length - removeIds.length;
              if (kept + files.length + picked.length > 10) { tell('A job can have at most 10 attachments.'); return; }
              setFiles([...files, ...picked]);
            }} />
          </div>
          <div className="field"><label>Apply by</label><DateTimeField value={f.applyDeadline} onChange={(v) => setF({ ...f, applyDeadline: v })} /></div>
          <div className="field" style={{ gridColumn: '1 / -1' }}><label>Description</label><textarea rows={5} value={f.description} onChange={set('description')} /></div>
        </div>
        <h2>Additional questions</h2>
        <p className="muted small" style={{ marginTop: 0 }}>Optional. Ask students for anything this company needs, for example an ID number or which role they prefer. Students see these in a pop-up when they click Apply, and you see the answers next to each applicant.</p>
        {questions.map((q, i) => (
          <div className="card form-grid" key={q.id || i}>
            <div className="field" style={{ gridColumn: '1 / -1' }}><label>Question {i + 1} {REQ}</label><input value={q.label} onChange={(e) => setQ(i, { label: e.target.value })} placeholder="e.g. Aadhaar number, or Which role do you prefer?" /></div>
            <div className="field"><label>Answer type</label>
              <Select value={q.kind} onChange={(e) => setQ(i, { kind: e.target.value })}>
                <option value="text">Short text</option>
                <option value="choice">Pick one option</option>
                <option value="multi">Pick one or more options</option>
                <option value="file">File upload (PDF, image or Word)</option>
              </Select>
            </div>
            <div className="field"><label>&nbsp;</label><label style={{ display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" checked={q.required} onChange={(e) => setQ(i, { required: e.target.checked })} style={{ width: 'auto' }} /> Students must answer</label></div>
            {(q.kind === 'choice' || q.kind === 'multi') && <div className="field" style={{ gridColumn: '1 / -1' }}><label>Options, one per line (at least two)</label><textarea rows={3} value={q.optionsText} onChange={(e) => setQ(i, { optionsText: e.target.value })} placeholder={'Backend engineer\nFrontend engineer\nData engineer'} /></div>}
            <div><button type="button" className="sm danger" onClick={() => setQuestions(questions.filter((_, j) => j !== i))}>Remove question</button></div>
          </div>
        ))}
        <div className="row"><button type="button" onClick={() => setQuestions([...questions, { label: '', kind: 'text', required: true, optionsText: '' }])}>Add a question</button></div>
        <h2>Rounds</h2>
        {rounds.map((r, i) => (
          <div className="card form-grid" key={i}>
            <div className="field"><label>Round {i + 1} name{editing && r.status ? ` (${r.status})` : ''} {REQ}</label><input value={r.name} onChange={(e) => setRound(i, 'name', e.target.value)} required /></div>
            <div className="field"><label>Type</label><Select value={r.kind} onChange={(e) => setRound(i, 'kind', e.target.value)}><option value="test">Test</option><option value="interview">Interview</option><option value="ppt">PPT</option><option value="other">Other</option></Select></div>
            <div className="field"><label>Venue</label><input value={r.venue} onChange={(e) => setRound(i, 'venue', e.target.value)} /></div>
            <div className="field"><label>Date and time</label><DateTimeField value={r.scheduledAt} onChange={(v) => setRound(i, 'scheduledAt', v)} /></div>
            {!editing && rounds.length > 1 && <div><button type="button" className="sm danger" onClick={() => setRounds(rounds.filter((_, j) => j !== i))}>Remove round</button></div>}
          </div>
        ))}
        {!editing && <div className="row"><button type="button" onClick={() => setRounds([...rounds, blankRound()])}>Add round</button></div>}
        {error && <p className="error">{error}</p>}
        {!editing && <p className="muted small">The job is saved as a draft. Open it from the job page when you are ready for students to apply.</p>}
        <button className="primary" disabled={busy || (editing && !existing.data)}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Create job'}</button>
      </form>
    </Page>
  );
}

export function JobDetail() {
  const { id } = useParams();
  const job = useLoad(() => api.get(`/jobs/${id}`), [id]);
  const apps = useLoad(() => api.get(`/jobs/${id}/applications`), [id]);
  const eligible = useLoad(() => api.get(`/jobs/${id}/eligible`), [id]);
  const [eq, setEq] = useState('');
  const [notYet, setNotYet] = useState(false);
  const { run, error, busy } = useAction();
  const nav = useNavigate();
  const [askDelete, setAskDelete] = useState(false);
  const [withdrawing, setWithdrawing] = useState(null);
  const reloadAll = () => { job.reload(); apps.reload(); eligible.reload(); };
  const j = job.data;
  const setStatus = (status) => run(async () => { await api.patch(`/jobs/${id}`, { status }); reloadAll(); });
  const lastRoundDone = j && j.rounds.length > 0 && j.rounds[j.rounds.length - 1].status === 'done';
  return (
    <Page back="/placement/admin/jobs" title={j ? `${j.title} · ${j.company}` : 'Job'} actions={j && (<>
      <StatusBadge value={j.status} />
      <button onClick={() => nav(`/placement/admin/jobs/${id}/edit`)}>Edit job</button>
      <button onClick={() => api.download(`/jobs/${id}/report.pdf`, `job-report-${(j.company + '-' + j.title).replace(/[^A-Za-z0-9]+/g, '-')}.pdf`).catch((e) => tell(e.message))}>Download PDF</button>
      {j.status === 'draft' && <button className="primary" onClick={async () => (await askConfirm('Open this job? Eligible students will be emailed.', { title: 'Open job', confirmLabel: 'Open' })) && setStatus('open')}>Finalise &amp; open for students</button>}
      {j.status === 'open' && <button onClick={async () => (await askConfirm('Close applications for this job?', { title: 'Close applications', confirmLabel: 'Close' })) && setStatus('closed')}>Close applications</button>}
      <button className="danger" onClick={() => setAskDelete(true)}>Delete</button>
    </>)}>
      {askDelete && j && (
        <ConfirmDialog title="Delete this job?" danger confirmLabel="Delete job" busy={busy} error={error}
          onCancel={() => setAskDelete(false)}
          onConfirm={() => run(async () => { await api.del(`/jobs/${id}?force=1`); nav('/placement/admin/jobs', { replace: true }); })}>
          {j.title} at {j.company}, its rounds{apps.data?.length ? `, ${apps.data.length} application(s) and any offers` : ''} will be removed permanently. This cannot be undone.
        </ConfirmDialog>
      )}
      {withdrawing && (
        <PromptDialog title="Withdraw this student?" label="Reason (kept on record)" confirmLabel="Withdraw" danger busy={busy} error={error}
          onCancel={() => setWithdrawing(null)}
          onSubmit={(comment) => run(async () => { await api.post(`/applications/${withdrawing.id}/withdraw`, { comment }); setWithdrawing(null); reloadAll(); })}>
          {withdrawing.student.name} ({withdrawing.student.rollNo}) will be taken out of {j?.title} at {j?.company}. This cannot be undone.
        </PromptDialog>
      )}
      <Loading state={job} />
      {error && <p className="error">{error}</p>}
      {j && <p className="muted small">{[j.location, j.ctcText, ...criteriaText(j), j.category && CATEGORY_LABEL[j.category], JOB_TYPE_LABEL[j.jobType], j.cycleName && `Cycle ${j.cycleName}`, j.targetPrograms?.length && j.targetPrograms.map((p) => PROG_LABEL[p]).join(' + ') + ' only', j.disabilityOnly && 'Specially abled only', groupText(j.targetGroups), j.batch && `Batch ${j.batch}`].filter(Boolean).join(' · ')}</p>}
      {j?.attachments?.length > 0 && (
        <p className="small">Attachments: {j.attachments.map((a, i) => (
          <span key={a.id}>{i > 0 && ', '}<a href="#" onClick={(e) => { e.preventDefault(); api.download(`/jobs/${j.id}/attachments/${a.id}`, a.name).catch((er) => tell(er.message)); }}>{a.name}</a> <span className="muted">({Math.max(1, Math.round(a.size / 1024))} KB)</span></span>
        ))}</p>
      )}
      {j?.applyDeadline && <p className="small"><b>Apply by:</b> {fmt(j.applyDeadline)}</p>}
      <h2>Rounds</h2>
      <div className="table-wrap"><table>
        <thead><tr><th>#</th><th>Round</th><th>When</th><th>Status</th><th>Participants</th><th>Present</th><th>Shortlisted</th><th /></tr></thead>
        <tbody>{j?.rounds.map((r) => (
          <tr key={r.id}><td>{r.seq}</td><td><Link to={`/placement/rounds/${r.id}`}>{r.name}</Link><div className="muted small">{KIND_LABEL[r.kind] || r.kind}{r.venue ? ` · ${r.venue}` : ''}</div></td><td>{fmt(r.scheduledAt)}</td><td><StatusBadge value={r.status} /></td><td>{r.participants}</td><td>{r.present}</td><td>{r.shortlisted}</td>
            <td>{r.status === 'active' && <Link className="btn sm primary" to={`/placement/rounds/${r.id}?shortlist=1`}>Upload shortlist</Link>}{r.status === 'done' && <Link className="btn sm" to={`/placement/rounds/${r.id}?shortlist=1`}>Update shortlist</Link>}</td></tr>
        ))}</tbody>
      </table></div>
      {j && !lastRoundDone && <AddRound jobId={id} onDone={reloadAll} />}
      <h2>Applicants {apps.data && `(${apps.data.length})`}</h2>
      <Loading state={apps} />
      <div className="table-wrap"><table>
        <thead><tr><th>Roll no</th><th>Student</th><th>CGPA</th><th>Status</th><th>Rounds</th><th /></tr></thead>
        <tbody>{apps.data?.map((a) => (
          <tr key={a.id}>
            <td>{a.student.rollNo}</td><td>{a.student.name}<div className="muted small">{a.student.branch}</div>{a.answers?.length > 0 && <div className="small" style={{ marginTop: 4 }}>{a.answers.map((x) => <div key={x.questionId}><span className="muted">{x.question}:</span> {x.fileId ? <a href="#" onClick={(e) => { e.preventDefault(); api.download(`/jobs/${id}/answer-files/${x.fileId}`, x.answer).catch((er) => tell(er.message)); }}>{x.answer}</a> : x.answer}</div>)}</div>}</td><td>{a.student.cgpa}</td>
            <td><StatusBadge value={a.status} /></td>
            <td className="small">{j?.rounds.map((r) => { const x = a.rounds.find((z) => z.roundId === r.id); return x ? `${r.seq}: ${x.attendance}/${x.outcome}` : null; }).filter(Boolean).join('  ')}</td>
            <td className="row">
              {a.resumeId && <button className="sm" onClick={() => api.openPdf(`/resumes/${a.resumeId}/file`)}>Resume</button>}
              {['active', 'selected'].includes(a.status) && <button className="sm danger" onClick={() => setWithdrawing(a)}>Withdraw</button>}
              {a.status === 'selected' && <button className="sm primary" onClick={async () => { const ctc = await askText('CTC for this offer (leave blank to use the job default)', { title: 'Create offer', defaultValue: j.ctcText || '', confirmLabel: 'Create offer' }); if (ctc !== null) run(async () => { await api.post('/offers', { applicationId: a.id, ctcText: ctc }); reloadAll(); }); }}>Create offer</button>}
            </td>
          </tr>
        ))}</tbody>
      </table></div>
      <h2>Eligible students {eligible.data && `(${eligible.data.length})`}</h2>
      <p className="muted small" style={{ marginTop: 0 }}>Everyone who meets this job's rules: cycle, programs, CGPA, school marks, branches, backlogs, and no penalty blocking it. {eligible.data && `${eligible.data.filter((x) => x.applicationStatus).length} of them have applied.`}</p>
      <Loading state={eligible} />
      {eligible.data && (() => {
        const shown = eligible.data.filter((x) => (!notYet || !x.applicationStatus) && (!eq.trim() || `${x.rollNo} ${x.name} ${x.email} ${x.branch}`.toLowerCase().includes(eq.trim().toLowerCase())));
        return (
          <>
            <div className="row" style={{ marginBottom: 8 }}>
              <input value={eq} onChange={(e) => setEq(e.target.value)} placeholder="Search roll number, name or branch" style={{ maxWidth: 280 }} />
              <label style={{ display: 'flex', gap: 6, alignItems: 'center', margin: 0 }}><input type="checkbox" checked={notYet} onChange={(e) => setNotYet(e.target.checked)} /> Only those who have not applied</label>
              <span className="muted small">{shown.length} shown</span>
            </div>
            <div className="table-wrap"><table>
              <thead><tr><th>Roll no</th><th>Student</th><th>Programme</th><th>CGPA</th><th>Applied</th></tr></thead>
              <tbody>
                {shown.map((x) => (
                  <tr key={x.id}>
                    <td>{x.rollNo}</td><td>{x.name}<div className="muted small">{x.email}</div></td>
                    <td>{x.program === 'MTech' ? 'M.Tech' : 'B.Tech'} · {x.branch} · {x.batch}</td><td>{x.cgpa}</td>
                    <td>{x.applicationStatus ? <StatusBadge value={x.applicationStatus} /> : <span className="muted">Not yet</span>}</td>
                  </tr>
                ))}
                {shown.length === 0 && <tr><td colSpan={5} className="muted">No students to show.</td></tr>}
              </tbody>
            </table></div>
          </>
        );
      })()}
    </Page>
  );
}

function AddRound({ jobId, onDone }) {
  const [open, setOpen] = useState(false);
  const [r, setR] = useState(blankRound());
  const { busy, error, run } = useAction();
  if (!open) return <p><button className="sm" onClick={() => setOpen(true)}>Add another round</button></p>;
  return (
    <div className="card form-grid">
      <div className="field"><label>Name</label><input value={r.name} onChange={(e) => setR({ ...r, name: e.target.value })} /></div>
      <div className="field"><label>Type</label><Select value={r.kind} onChange={(e) => setR({ ...r, kind: e.target.value })}><option value="test">Test</option><option value="interview">Interview</option><option value="ppt">PPT</option><option value="other">Other</option></Select></div>
      <div className="field"><label>Venue</label><input value={r.venue} onChange={(e) => setR({ ...r, venue: e.target.value })} /></div>
      <div className="field"><label>Date and time</label><DateTimeField value={r.scheduledAt} onChange={(v) => setR({ ...r, scheduledAt: v })} /></div>
      <div className="row">
        <button className="primary" disabled={busy || !r.name} onClick={() => run(async () => { await api.post(`/jobs/${jobId}/rounds`, { ...r, scheduledAt: localToIso(r.scheduledAt) }); setOpen(false); setR(blankRound()); onDone(); })}>Add</button>
        <button onClick={() => setOpen(false)}>Cancel</button>{error && <span className="error small">{error}</span>}
      </div>
    </div>
  );
}

// ---------------- Offers ----------------
export function AdminOffers() {
  const { param } = useCycle();
  const offers = useLoad(() => api.get(withCycle('/offers', param)), [param]);
  const { run, error } = useAction();
  return (
    <Page title="Offers" actions={<CycleTag />}>
      <Loading state={offers} />{error && <p className="error">{error}</p>}
      <div className="table-wrap"><table>
        <thead><tr><th>Student</th><th>Job</th><th>CTC</th><th>Status</th><th>Offered</th><th /></tr></thead>
        <tbody>{offers.data?.map((o) => (
          <tr key={o.id}>
            <td>{o.studentName}<div className="muted small">{o.rollNo}</div></td><td>{o.title}<div className="muted small">{o.company}</div></td><td>{o.ctcText}</td>
            <td><StatusBadge value={o.status} /></td><td>{fmt(o.createdAt)}</td>
            <td>{['pending', 'accepted'].includes(o.status) && <button className="sm danger" onClick={async () => (await askConfirm(o.status === 'accepted' ? 'This student already accepted. Rescinding makes them eligible again. Continue?' : 'Rescind this offer?', { title: 'Rescind offer', confirmLabel: 'Rescind', danger: true })) && run(async () => { await api.post(`/offers/${o.id}/rescind`); offers.reload(); })}>Rescind</button>}</td>
          </tr>
        ))}</tbody>
      </table></div>
    </Page>
  );
}

// ---------------- Audit ----------------
export function Audit() {
  const rows = useLoad(() => api.get('/admin/audit?limit=300'));
  return (
    <Page title="Audit log">
      <Loading state={rows} />
      <div className="table-wrap"><table>
        <thead><tr><th>When</th><th>Who</th><th>Action</th><th>Details</th></tr></thead>
        <tbody>{rows.data?.map((a) => (
          <tr key={a.id}><td>{fmt(a.created_at)}</td><td>{a.actor_email || 'system'}</td><td>{a.action}</td><td className="small muted">{a.detail ? JSON.stringify(a.detail) : ''}</td></tr>
        ))}</tbody>
      </table></div>
    </Page>
  );
}
