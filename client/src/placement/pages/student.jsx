import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import jsQR from 'jsqr';
import { api } from '../api.js';
import { Loading, Page, StatusBadge, useAction, useLoad } from '../ui.jsx';
import { fmt, groupText, criteriaText, JOB_TYPE_LABEL, CATEGORY_LABEL } from '../util.js';
import { askConfirm, tell } from '../../shell/dialogs.jsx';
import Select from '../../components/Select.jsx';

// ---------------- Jobs ----------------
// Pop-up with the job's extra questions; the answers go along with the application.
function AnswersDialog({ job, busy, error, onSubmit, onCancel }) {
  const [vals, setVals] = useState({});
  const set = (id, v) => setVals({ ...vals, [id]: v });
  const [files, setFiles] = useState({}); // question id -> { name, busy, error }
  const missing = job.questions.filter((q) => q.required && !(q.kind === 'multi' ? (vals[q.id] || []).length : String(vals[q.id] || '').trim()));
  const uploading = Object.values(files).some((f) => f.busy);
  const pick = async (q, file) => {
    if (!file) return;
    setFiles((f) => ({ ...f, [q.id]: { name: file.name, busy: true } }));
    try {
      const form = new FormData(); form.append('file', file);
      const up = await api.upload(`/jobs/${job.id}/answer-file`, form);
      setVals((v) => ({ ...v, [q.id]: up.id }));
      setFiles((f) => ({ ...f, [q.id]: { name: up.name } }));
    } catch (e) {
      setVals((v) => ({ ...v, [q.id]: '' }));
      setFiles((f) => ({ ...f, [q.id]: { name: file.name, error: e.message } }));
    }
  };
  return (
    <div className="modal-back" role="dialog" aria-modal="true" aria-label="A few questions" onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="modal" style={{ maxHeight: '90vh', overflowY: 'auto' }}>
        <h2 style={{ margin: '0 0 4px' }}>A few questions</h2>
        <p className="muted small" style={{ marginTop: 0 }}>{job.company} asks for this along with your application.</p>
        {job.questions.map((q) => (
          <div className="field" key={q.id}>
            <label>{q.label}{q.required && <span style={{ color: 'var(--danger, #b42318)' }}> *</span>}</label>
            {q.kind === 'file' && (
              <>
                <input type="file" accept=".pdf,.png,.jpg,.jpeg,.doc,.docx" onChange={(e) => pick(q, e.target.files?.[0])} />
                {files[q.id]?.busy && <span className="muted small">Uploading {files[q.id].name}…</span>}
                {files[q.id]?.error && <span className="error small">{files[q.id].error}</span>}
                {vals[q.id] && !files[q.id]?.busy && !files[q.id]?.error && <span className="muted small">Attached: {files[q.id]?.name}</span>}
              </>
            )}
            {q.kind === 'text' && <input value={vals[q.id] || ''} onChange={(e) => set(q.id, e.target.value)} maxLength={1000} />}
            {q.kind === 'choice' && (
              <Select value={vals[q.id] || ''} onChange={(e) => set(q.id, e.target.value)}>
                <option value="">Choose…</option>
                {q.options.map((o) => <option key={o} value={o}>{o}</option>)}
              </Select>
            )}
            {q.kind === 'multi' && q.options.map((o) => (
              <label key={o} style={{ display: 'flex', gap: 8, alignItems: 'center', fontWeight: 400 }}>
                <input type="checkbox" style={{ width: 'auto' }} checked={(vals[q.id] || []).includes(o)}
                  onChange={(e) => set(q.id, e.target.checked ? [...(vals[q.id] || []), o] : (vals[q.id] || []).filter((x) => x !== o))} /> {o}
              </label>
            ))}
          </div>
        ))}
        {error && <p className="error">{error}</p>}
        {missing.length > 0 && <p className="muted small">Answer the questions marked * to continue.</p>}
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button onClick={onCancel}>Cancel</button>
          <button className="primary" disabled={busy || uploading || missing.length > 0} onClick={() => onSubmit(vals)}>{busy ? 'Applying…' : 'Submit application'}</button>
        </div>
      </div>
    </div>
  );
}

function JobCard({ job, resumes, onApplied }) {
  const [asking, setAsking] = useState(false);
  const [resumeId, setResumeId] = useState('');
  const { busy, error, run } = useAction();
  const [open, setOpen] = useState(false);
  const chosen = resumeId || resumes[0]?.id || '';
  return (
    <div className="card">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div>
          <h3>{job.title} <span className="muted">· {job.company}</span></h3>
          <div className="muted small">
            {[job.location, job.ctcText, ...criteriaText(job), groupText(job.targetGroups), job.batch && `Batch ${job.batch}`, JOB_TYPE_LABEL[job.jobType], job.category && CATEGORY_LABEL[job.category]].filter(Boolean).join(' · ')}
            {job.attachments?.map((a) => <span key={a.id}> · <a href="#" onClick={(e) => { e.preventDefault(); api.download(`/jobs/${job.id}/attachments/${a.id}`, a.name).catch((er) => tell(er.message)); }}>{a.name}</a></span>)}
          </div>
          {job.applyDeadline && <div className="small" style={{ marginTop: 2 }}><b>Apply by:</b> {fmt(job.applyDeadline)}</div>}
        </div>
        {job.applicationStatus ? <StatusBadge value={job.applicationStatus} /> : null}
      </div>
      <div className="steps">
        {job.rounds.map((r) => <span key={r.id} className="step"><b>{r.seq}.</b> {r.name}{r.scheduledAt && <div className="muted small">{fmt(r.scheduledAt)}</div>}</span>)}
      </div>
      {job.description && (
        <p className="small" style={{ whiteSpace: 'pre-wrap' }}>
          {open ? job.description : job.description.slice(0, 220)}
          {job.description.length > 220 && <> <a href="#" onClick={(e) => { e.preventDefault(); setOpen(!open); }}>{open ? 'less' : '… more'}</a></>}
        </p>
      )}
      {job.blockers.length > 0 && <p className="error small">{job.blockers.join(' · ')}</p>}
      {job.canApply && (
        <div className="row" style={{ marginTop: 8 }}>
          {resumes.length === 0 ? (
            <span className="muted small">Upload a resume first. <Link to="/placement/resumes">Go to resumes</Link></span>
          ) : (
            <>
              <Select style={{ maxWidth: 260 }} value={chosen} onChange={(e) => setResumeId(e.target.value)}>
                {resumes.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
              </Select>
              <button className="primary" disabled={busy} onClick={() => (job.questions?.length ? setAsking(true) : run(async () => { await api.post(`/jobs/${job.id}/apply`, { resumeId: chosen }); onApplied(); }))}>
                {busy ? 'Applying…' : 'Apply'}
              </button>
            </>
          )}
          {error && !asking && <span className="error small">{error}</span>}
        </div>
      )}
      {asking && (
        <AnswersDialog job={job} busy={busy} error={error} onCancel={() => setAsking(false)}
          onSubmit={(answers) => run(async () => { await api.post(`/jobs/${job.id}/apply`, { resumeId: chosen, answers }); setAsking(false); onApplied(); })} />
      )}
    </div>
  );
}

export function Jobs() {
  const jobs = useLoad(() => api.get('/jobs'));
  const resumes = useLoad(() => api.get('/resumes/mine'));
  return (
    <Page title="Open jobs">
      <Loading state={jobs} />
      {jobs.data?.length === 0 && <p className="muted">No jobs are open right now.</p>}
      {jobs.data?.map((j) => <JobCard key={j.id} job={j} resumes={resumes.data || []} onApplied={jobs.reload} />)}
    </Page>
  );
}

// ---------------- Applications ----------------
export function Applications() {
  const apps = useLoad(() => api.get('/applications/mine'));
  const { busy, error, run } = useAction();
  return (
    <Page title="My applications">
      <p className="muted small">You can withdraw an application until the job's apply deadline. After that, contact the placement cell.</p>
      <Loading state={apps} />
      {error && <p className="error">{error}</p>}
      {apps.data?.length === 0 && <p className="muted">You have not applied to anything yet.</p>}
      {apps.data?.map((a) => (
        <div className="card" key={a.id}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div>
              <h3>{a.title} <span className="muted">· {a.company}</span></h3>
              <div className="muted small">Applied {fmt(a.appliedAt)}</div>
              {a.status === 'withdrawn' && a.withdrawComment && <div className="muted small">Withdrawal note: {a.withdrawComment}</div>}
            </div>
            <div className="row">
              <StatusBadge value={a.status} />
              {a.canWithdraw && (
                <button className="sm danger" disabled={busy} onClick={async () => (await askConfirm('Withdraw this application? You can apply again until the deadline.', { title: 'Withdraw application', confirmLabel: 'Withdraw', danger: true })) && run(async () => { await api.post(`/applications/${a.id}/withdraw`, {}); apps.reload(); })}>Withdraw</button>
              )}
            </div>
          </div>
          <div className="steps">
            {a.rounds.map((r) => (
              <div key={r.id} className={`step${r.reached ? '' : ' off'}`}>
                <b>{r.seq}. {r.name}</b>
                {r.scheduledAt && <div className="muted small">{fmt(r.scheduledAt)}{r.venue ? ` · ${r.venue}` : ''}</div>}
                {r.reached && (
                  <div className="row" style={{ marginTop: 4 }}>
                    <StatusBadge value={r.attendance} />
                    {r.outcome !== 'pending' && <StatusBadge value={r.outcome} />}
                  </div>
                )}
                {r.attendanceOpen && <div style={{ marginTop: 6 }}><Link className="btn sm" to="/placement/attend">Mark attendance</Link></div>}
              </div>
            ))}
          </div>
        </div>
      ))}
    </Page>
  );
}

// ---------------- Resumes ----------------
export function Resumes() {
  const list = useLoad(() => api.get('/resumes/mine'));
  const { busy, error, run } = useAction();
  const fileRef = useRef(null);
  const [label, setLabel] = useState('');
  const upload = () => run(async () => {
    const f = fileRef.current.files[0];
    if (!f) throw new Error('Choose a PDF first');
    if (f.size > 2 * 1024 * 1024) throw new Error('The PDF must be 2 MB or smaller');
    const form = new FormData();
    form.append('file', f);
    if (label.trim()) form.append('label', label.trim());
    await api.upload('/resumes', form);
    fileRef.current.value = '';
    setLabel('');
    list.reload();
  });
  return (
    <Page title="Resumes">
      <div className="card">
        <p className="muted small" style={{ marginTop: 0 }}>PDF only, up to 2 MB, up to 5 resumes. Once uploaded a resume cannot be edited, so applications always keep the version you applied with.</p>
        <div className="row">
          <input ref={fileRef} type="file" accept="application/pdf" style={{ maxWidth: 280 }} />
          <input placeholder="Label, e.g. Software roles" value={label} onChange={(e) => setLabel(e.target.value)} style={{ maxWidth: 240 }} />
          <button className="primary" disabled={busy} onClick={upload}>{busy ? 'Uploading…' : 'Upload'}</button>
        </div>
        {error && <p className="error">{error}</p>}
      </div>
      <Loading state={list} />
      {list.data?.length === 0 && <p className="muted">No resumes yet.</p>}
      {list.data?.length > 0 && (
        <div className="table-wrap"><table>
          <thead><tr><th>Label</th><th>File</th><th>Size</th><th>Uploaded</th><th /></tr></thead>
          <tbody>{list.data.map((r) => (
            <tr key={r.id}>
              <td>{r.label}</td><td>{r.originalName}</td><td>{Math.round(r.sizeBytes / 1024)} KB</td><td>{fmt(r.createdAt)}</td>
              <td className="row">
                <button className="sm" onClick={() => api.openPdf(`/resumes/${r.id}/file`)}>View</button>
                <button className="sm danger" onClick={async () => (await askConfirm('Delete this resume? Applications that already used it keep their copy.', { title: 'Delete resume', confirmLabel: 'Delete', danger: true })) && run(async () => { await api.del(`/resumes/${r.id}`); list.reload(); })}>Delete</button>
              </td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
    </Page>
  );
}

// ---------------- Offers ----------------
export function MyOffers() {
  const offers = useLoad(() => api.get('/offers/mine'));
  const { busy, error, run } = useAction();
  const hasPending = offers.data?.some((o) => o.status === 'pending');
  return (
    <Page title="Offers">
      <Loading state={offers} />
      {error && <p className="error">{error}</p>}
      {hasPending && (
        <div className="notice">
          <b>Accepting an offer is final for placements.</b> Your other applications are withdrawn, your other pending offers are cancelled,
          and you will no longer be eligible for further drives.
        </div>
      )}
      {offers.data?.length === 0 && <p className="muted">No offers yet.</p>}
      {offers.data?.map((o) => (
        <div className="card" key={o.id}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div><h3>{o.title} <span className="muted">· {o.company}</span></h3><div className="muted small">{[o.ctcText, `Offered ${fmt(o.createdAt)}`].filter(Boolean).join(' · ')}</div>{o.note && <p className="small">{o.note}</p>}</div>
            <StatusBadge value={o.status} />
          </div>
          {o.status === 'pending' && (
            <div className="row">
              <button className="primary" disabled={busy} onClick={async () => (await askConfirm(`Accept the offer from ${o.company}? You will become ineligible for any other placement.`, { title: 'Accept offer', confirmLabel: 'Accept' })) && run(async () => { await api.post(`/offers/${o.id}/accept`); offers.reload(); })}>Accept</button>
              <button disabled={busy} onClick={async () => (await askConfirm('Decline this offer?', { title: 'Decline offer', confirmLabel: 'Decline', danger: true })) && run(async () => { await api.post(`/offers/${o.id}/decline`); offers.reload(); })}>Decline</button>
            </div>
          )}
        </div>
      ))}
    </Page>
  );
}

// ---------------- Attendance ----------------
// What a scanned QR holds: a link with ?p=<rotating code> or ?c=<static passcode>.
const parseScan = (text) => {
  try {
    const u = new URL(text);
    if (u.searchParams.get('c')) return { kind: 'code', value: u.searchParams.get('c') };
    if (u.searchParams.get('p')) return { kind: 'qr', value: u.searchParams.get('p') };
  } catch { /* not a link */ }
  const t = text.trim();
  return t.split('.').length === 3 ? { kind: 'qr', value: t } : { kind: 'code', value: t };
};

export function Attend() {
  const [params, setParams] = useSearchParams();
  const [result, setResult] = useState(null);
  const [manual, setManual] = useState('');
  const [scanning, setScanning] = useState(false);
  const [camError, setCamError] = useState('');
  const videoRef = useRef(null);
  const sentRef = useRef(new Set());
  const options = useLoad(() => api.get('/attendance/options'), []);
  const [picked, setPicked] = useState('');
  const [pending, setPending] = useState(null); // a scanned code waiting for the process to be chosen
  const list = options.data || [];
  const roundId = picked || (list.length === 1 ? list[0].roundId : '');
  const chosen = list.find((o) => o.roundId === roundId);
  const roundRef = useRef(''); roundRef.current = roundId;
  const chosenRef = useRef(null); chosenRef.current = chosen;

  const alreadyText = (label) => `You are already marked present for ${label}. Nothing more to do.`;

  const submit = async ({ kind, value }) => {
    if (!roundRef.current) {
      setPending({ kind, value }); setScanning(false);
      setResult({ ok: false, text: 'Choose which process you are marking attendance for, and it will be submitted.' });
      return;
    }
    if (chosenRef.current?.present) { setResult({ ok: false, already: true, text: alreadyText(chosenRef.current.label) }); setScanning(false); setPending(null); return; }
    const key = `${kind}:${value}:${roundRef.current}`;
    if (sentRef.current.has(key)) return;
    sentRef.current.add(key);
    try {
      const body = kind === 'code' ? { code: value, roundId: roundRef.current } : { payload: value, roundId: roundRef.current };
      const r = await api.post(kind === 'code' ? '/attendance/code' : '/attendance/mark', body);
      setResult(r.already ? { ok: false, already: true, text: alreadyText(r.round) } : { ok: true, text: `Marked present: ${r.round}` });
      setScanning(false); setPending(null); options.reload();
    } catch (e) {
      const at = e.data?.startsAt ? ` It opens ${fmt(e.data.startsAt)}.` : e.data?.endsAt ? ` It ended ${fmt(e.data.endsAt)}.` : '';
      setResult({ ok: false, text: `${e.message}.${at}`.replace(/\.\./g, '.') });
      sentRef.current.delete(key);
    }
  };

  // Opened from the phone camera: the QR is a link carrying ?p=<code>.
  useEffect(() => {
    const p = params.get('p');
    const c = params.get('c');
    if (p || c) { submit(c ? { kind: 'code', value: c } : { kind: 'qr', value: p }); setParams({}, { replace: true }); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A scan that arrived before a process was chosen is submitted as soon as one is.
  useEffect(() => { if (pending && roundId) { const p = pending; setPending(null); submit(p); } }, [pending, roundId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!scanning) return undefined;
    let stream; let raf; let stopped = false;
    const canvas = document.createElement('canvas');
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        const v = videoRef.current;
        v.srcObject = stream;
        await v.play();
        const tick = () => {
          if (stopped) return;
          if (v.readyState === v.HAVE_ENOUGH_DATA) {
            canvas.width = v.videoWidth; canvas.height = v.videoHeight;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            ctx.drawImage(v, 0, 0);
            const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(img.data, img.width, img.height);
            if (code?.data) submit(parseScan(code.data));
          }
          raf = requestAnimationFrame(tick);
        };
        tick();
      } catch {
        setCamError('Camera not available. Use your phone camera app on the QR code instead, or type the passcode below.');
        setScanning(false);
      }
    })();
    return () => { stopped = true; cancelAnimationFrame(raf); stream?.getTracks().forEach((t) => t.stop()); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanning]);

  return (
    <Page title="Mark attendance">
      <p className="muted">Scan the QR code shown by the invigilator, or type the passcode you were given. A QR on a screen changes every few seconds, so scan it while you are in the room.</p>
      <div className="card">
        <label htmlFor="attend-process">Which process are you marking attendance for?</label>
        {options.loading ? <p className="muted small">Loading…</p> : list.length === 0
          ? <p className="muted small">No attendance is open for you right now. Ask the invigilator to start it.</p>
          : <Select id="attend-process" value={roundId} onChange={(e) => { setPicked(e.target.value); setResult(null); }}>
              <option value="">Select a process…</option>
              {list.map((o) => <option key={o.roundId} value={o.roundId}>{o.label}{o.present ? ' (already marked)' : ''}</option>)}
            </Select>}
        {chosen?.present && !result && <div className="notice" style={{ marginTop: 8 }}>{alreadyText(chosen.label)}</div>}
      </div>
      {result && <div className={result.ok ? 'ok-note' : 'notice'}>{result.text}</div>}
      <div className="card scan">
        {!scanning ? <button className="primary" onClick={() => { setResult(null); setCamError(''); setScanning(true); }}>Scan with camera</button>
          : <><video ref={videoRef} playsInline muted /><div><button onClick={() => setScanning(false)}>Stop</button></div></>}
        {camError && <p className="error small">{camError}</p>}
      </div>
      <div className="card">
        <label>Or type the passcode</label>
        <form className="row" onSubmit={(e) => { e.preventDefault(); submit({ kind: 'code', value: manual }); }}>
          <input value={manual} onChange={(e) => setManual(e.target.value.toUpperCase())} placeholder="XXXX-XXXX" maxLength={12} autoCapitalize="characters" autoComplete="off" spellCheck={false}
            style={{ fontFamily: 'ui-monospace, Menlo, monospace', letterSpacing: 2, maxWidth: 220 }} />
          <button className="primary" type="submit" disabled={manual.replace(/[^A-Za-z0-9]/g, '').length < 8}>Mark me present</button>
        </form>
      </div>
    </Page>
  );
}
