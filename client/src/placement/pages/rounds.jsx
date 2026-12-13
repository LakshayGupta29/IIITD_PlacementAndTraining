import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import QRCode from 'qrcode';
import { api } from '../api.js';
import { ADMIN_ROLES, useAuth } from '../session.js';
import { DateTimeField, Loading, Page, StatusBadge, useAction, useLoad } from '../ui.jsx';
import { fmt, localToIso, apiToLocal } from '../util.js';
import { attendancePdf } from '../attendancePdf.js';
import { askConfirm, askText, tell } from '../../shell/dialogs.jsx';
import { useCycle, withCycle, CycleTag } from '../cycle.jsx';
import Select from '../../components/Select.jsx';

// ---------------- Live rounds ----------------
export function RoundsList() {
  const { user } = useAuth();
  const [view, setView] = useState('live');
  const { param } = useCycle();
  const adminView = ['admin', 'super_admin'].includes(user?.role);
  const rounds = useLoad(() => api.get(withCycle(`/rounds?view=${view}`, adminView ? param : '')), [view, param, adminView]);
  const nav = useNavigate();
  const { run, error } = useAction();
  const start = (r) => run(async () => {
    const s = r.openSessionId ? { id: r.openSessionId } : await api.post(`/rounds/${r.id}/sessions`);
    nav(`/placement/qr/${s.id}`);
  });
  const archive = async (r) => {
    const waiting = r.total - r.present;
    const ok = waiting <= 0 || await askConfirm(`${waiting} of ${r.total} student(s) are not marked present. Move this round to Past anyway? Attendance will stop. You can move it back later.`, { title: 'Move to Past', confirmLabel: 'Move to Past' });
    if (ok) run(async () => { await api.post(`/rounds/${r.id}/archive`); rounds.reload(); });
  };
  const restore = (r) => run(async () => { await api.post(`/rounds/${r.id}/unarchive`); rounds.reload(); });
  const canMove = ['admin', 'super_admin', 'scp'].includes(user?.role);
  const past = view === 'past';
  return (
    <Page title="Live rounds" back="/placement" actions={adminView ? <CycleTag /> : null}>
      <div className="seg" role="tablist" aria-label="Round view">
        <button role="tab" aria-selected={!past} className={!past ? 'on' : ''} onClick={() => setView('live')}>Live &amp; upcoming</button>
        <button role="tab" aria-selected={past} className={past ? 'on' : ''} onClick={() => setView('past')}>Past</button>
      </div>
      <p className="muted">{past
        ? 'Rounds that are finished or that you moved to Past. Open one to see attendance or upload a shortlist.'
        : user?.role === 'placecom'
          ? 'Rounds you have been assigned a duty for. Open attendance to show the rotating QR code.'
          : 'Rounds that are running or coming up. Open attendance to show the rotating QR code.'}</p>
      <Loading state={rounds} />{error && <p className="error">{error}</p>}
      {rounds.data?.length === 0 && <p className="muted">{past ? 'No past rounds yet.' : user?.role === 'placecom' ? 'No rounds assigned to you right now. SCP assigns round duties from the duty form.' : 'No live or upcoming rounds.'}</p>}
      {rounds.data?.map((r) => {
        const everyonePresent = r.total > 0 && r.present === r.total;
        return (
          <div className="card row" key={r.id} style={{ justifyContent: 'space-between' }}>
            <div>
              <h3>{r.company} · {r.jobTitle} <StatusBadge value={r.status === 'pending' ? 'upcoming' : r.status === 'done' ? 'finished' : r.archived ? 'past' : 'live'} /></h3>
              <div>Round {r.seq}: {r.name} <span className="muted small">{[fmt(r.scheduledAt), r.venue].filter(Boolean).join(' · ')}</span></div>
              <div className="muted small">{r.present} of {r.total} present{!past && everyonePresent ? ' · everyone is in' : ''}</div>
            </div>
            <div className="row">
              <Link className="btn" to={`/placement/rounds/${r.id}`}>Open</Link>
              {!past && r.status === 'active' && r.attendanceClosedAt && <StatusBadge value="attendance closed" />}
              {!past && r.status === 'active' && !r.attendanceClosedAt && <button className="primary" onClick={() => start(r)}>{r.openSessionId ? 'Show QR' : 'Start attendance'}</button>}
              {!past && r.status === 'active' && canMove && <button className={everyonePresent ? 'primary' : ''} onClick={() => archive(r)} title="Take this round off the live list">Move to past</button>}
              {past && r.archived && r.status !== 'done' && canMove && <button onClick={() => restore(r)}>Move back to live</button>}
            </div>
          </div>
        );
      })}
    </Page>
  );
}

// ---------------- QR screen ----------------
export function QrScreen() {
  const { sessionId } = useParams();
  const canvasRef = useRef(null);
  const [info, setInfo] = useState({ present: 0, total: 0 });
  const [error, setError] = useState('');
  const [left, setLeft] = useState(1);
  const nav = useNavigate();

  useEffect(() => {
    let timer; let raf; let stopped = false; let deadline = 0; let step = 5000;
    const load = async () => {
      try {
        const t = await api.get(`/sessions/${sessionId}/token`);
        if (stopped) return;
        const url = `${window.location.origin}/placement/attend?p=${t.payload}`;
        await QRCode.toCanvas(canvasRef.current, url, { width: 520, margin: 1, errorCorrectionLevel: 'M' });
        setInfo({ present: t.present, total: t.total });
        setError('');
        step = t.stepMs;
        deadline = Date.now() + t.expiresInMs;
        timer = setTimeout(load, t.expiresInMs + 60);
      } catch (e) {
        setError(e.message);
        timer = setTimeout(load, 3000);
      }
    };
    const tick = () => { setLeft(Math.max(0, (deadline - Date.now()) / step)); raf = requestAnimationFrame(tick); };
    load(); tick();
    return () => { stopped = true; clearTimeout(timer); cancelAnimationFrame(raf); };
  }, [sessionId]);

  const close = async () => { await api.post(`/sessions/${sessionId}/close`); nav('/placement/rounds'); };
  return (
    <Page title="Attendance" back="/placement/rounds" actions={<button onClick={close} title="Stops this QR code. Use Close attendance on the round page to finish attendance for good.">Stop QR code</button>}>
      <div className="qr-screen">
        {error ? <p className="error">{error}</p> : <canvas ref={canvasRef} />}
        <div className="bar"><i style={{ width: `${left * 100}%` }} /></div>
        <h2 style={{ margin: '6px 0' }}>{info.present} / {info.total} present</h2>
        <p className="muted">Students scan this code with the portal or their phone camera. It changes every 5 seconds.</p>
      </div>
    </Page>
  );
}

// ---------------- Static passcode (admin) ----------------
const showCode = (c) => `${c.slice(0, 4)}-${c.slice(4)}`;

function StaticCodePanel({ roundId, round }) {
  const code = useLoad(() => api.get(`/rounds/${roundId}/static-code`), [roundId]);
  const [form, setForm] = useState(null); // null = hidden, otherwise { startsAt, endsAt }
  const [copied, setCopied] = useState(false);
  const { run, busy, error } = useAction();
  const canvas = useRef(null);
  const c = code.data;
  useEffect(() => {
    if (c && canvas.current) QRCode.toCanvas(canvas.current, `${window.location.origin}/placement/attend?c=${c.passcode}`, { width: 220, margin: 1, errorCorrectionLevel: 'M' });
  }, [c]);

  const generate = () => run(async () => {
    await api.post(`/rounds/${roundId}/static-code`, { startsAt: localToIso(form.startsAt), endsAt: localToIso(form.endsAt) });
    setForm(null); code.reload();
  });
  const copy = async () => { try { await navigator.clipboard.writeText(showCode(c.passcode)); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* clipboard not available */ } };
  const download = () => run(async () => {
    const blob = await attendancePdf({
      institute: 'Indraprastha Institute of Information Technology Delhi',
      address: 'Okhla Industrial Estate, Phase III, Near Govind Puri Metro Station, New Delhi, Delhi, New Delhi, 110020',
      company: round?.company || '', stage: round?.name || '', position: round?.jobTitle || '',
      passcode: c.passcode, link: `${window.location.origin}/placement/attend?c=${c.passcode}`,
      validity: c.startsAt || c.endsAt ? `${c.startsAt ? `Valid from ${fmt(c.startsAt)}` : 'Valid now'}${c.endsAt ? ` until ${fmt(c.endsAt)}` : ''}` : '',
    });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `attendance-${(round?.company || 'round').replace(/\W+/g, '-')}-${(round?.name || '').replace(/\W+/g, '-')}.pdf`;
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
  const when = c && (c.startsAt || c.endsAt
    ? `${c.startsAt ? `From ${fmt(c.startsAt)}` : 'Open now'}${c.endsAt ? ` until ${fmt(c.endsAt)}` : ', no end time'}`
    : 'No time limit. It works until you turn it off or the round is finalised.');

  return (
    <div className="card">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div><h3 style={{ margin: 0 }}>Static code</h3><div className="muted small">A fixed passcode and QR that you share yourself. Students type the passcode on the Mark attendance page.</div></div>
        {!form && <button onClick={() => setForm({ startsAt: '', endsAt: '' })}>{c ? 'Generate a new code' : 'Generate code'}</button>}
      </div>
      {form && (
        <div style={{ marginTop: 12 }}>
          <div className="grid2" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
            <div className="field"><label>Starts (optional)</label><DateTimeField value={form.startsAt} onChange={(v) => setForm({ ...form, startsAt: v })} /></div>
            <div className="field"><label>Ends (optional)</label><DateTimeField value={form.endsAt} onChange={(v) => setForm({ ...form, endsAt: v })} /></div>
          </div>
          <p className="muted small">Leave both empty for a code with no time limit. {c && 'The current code stops working as soon as you generate a new one.'}</p>
          <div className="row"><button className="primary" disabled={busy} onClick={generate}>{busy ? 'Generating…' : 'Generate'}</button><button onClick={() => setForm(null)}>Cancel</button></div>
        </div>
      )}
      {error && <p className="error">{error}</p>}
      {c && (
        <div className="row" style={{ marginTop: 12, alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
          <canvas ref={canvas} aria-label="Static attendance QR code" />
          <div>
            <div style={{ fontFamily: 'ui-monospace, Menlo, monospace', fontSize: 36, fontWeight: 700, letterSpacing: 2 }}>{showCode(c.passcode)}</div>
            <div className="muted small" style={{ margin: '4px 0 10px' }}>{when} · {c.markedCount} marked with this code</div>
            <div className="row">
              <button onClick={copy}>{copied ? 'Copied' : 'Copy passcode'}</button>
              <button disabled={busy} onClick={download}>Download PDF</button>
              <button onClick={async () => (await askConfirm('Turn this code off? Students will no longer be able to use it.', { title: 'Turn off code', confirmLabel: 'Turn off', danger: true })) && run(async () => { await api.post(`/sessions/${c.id}/close`); code.reload(); })}>Turn off</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------- Round detail ----------------
const STATUS_TEXT = {
  matched: 'Matched', ambiguous: 'Several students share this name', not_found: 'Not found',
  not_in_round: 'Student exists but is not in this round', duplicate: 'Duplicate row',
};

function ShortlistPanel({ round, onDone }) {
  const fileRef = useRef(null);
  const panelRef = useRef(null);
  const [params] = useSearchParams();
  // Arriving from "Upload shortlist" on the job page: scroll here and focus the file picker.
  useEffect(() => {
    if (params.get('shortlist') && panelRef.current) {
      panelRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      fileRef.current?.focus();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round.id]);
  const { busy, error, run } = useAction();
  const [preview, setPreview] = useState(null);
  const [picked, setPicked] = useState({}); // row number -> studentId (or '' for skipped)
  const [result, setResult] = useState(null);
  const [mode, setMode] = useState('csv'); // 'csv' | 'manual'
  const [ticks, setTicks] = useState({}); // studentId -> true
  const [q, setQ] = useState('');

  const finalised = round.status === 'done';
  const people = (round.participants || []).filter((p) => (finalised ? p.applicationStatus !== 'withdrawn' : p.applicationStatus === 'active'));
  const was = (p) => p.outcome === 'shortlisted';

  // Open the tick list: for a finalised round it starts from the current shortlist.
  const openTickList = (ids) => {
    setTicks(ids ? Object.fromEntries(ids.map((i) => [i, true])) : finalised ? Object.fromEntries(people.filter(was).map((p) => [p.studentId, true])) : {});
    setMode('manual'); setResult(null);
  };

  const doPreview = () => run(async () => {
    const f = fileRef.current.files[0];
    if (!f) throw new Error('Choose a CSV or Excel file');
    const form = new FormData(); form.append('file', f);
    const p = await api.upload(`/rounds/${round.id}/shortlist/preview`, form);
    const init = {};
    p.rows.forEach((r) => { if (r.status === 'matched') init[r.rowNo] = r.student.studentId; });
    setPicked(init); setPreview(p); setResult(null);
  });

  const ids = [...new Set(Object.values(picked).filter(Boolean))];
  const confirmIt = async () => {
    const absent = preview.rows.filter((r) => picked[r.rowNo] && r.student && r.student.attendance !== 'present').length;
    const msg = `Shortlist ${ids.length} student(s)? Everyone else in this round (${preview.summary.participants - ids.length}) will be rejected and notified.` + (absent ? `\n\n${absent} shortlisted student(s) were not marked present.` : '');
    if (!(await askConfirm(msg, { title: 'Confirm shortlist', confirmLabel: 'Shortlist' }))) return;
    run(async () => { setResult(await api.post(`/rounds/${round.id}/shortlist/confirm`, { studentIds: ids })); setPreview(null); onDone(); });
  };

  const tickedIds = people.filter((p) => ticks[p.studentId]).map((p) => p.studentId);
  const noSelection = async () => {
    if (!(await askConfirm(`Nobody is shortlisted. All ${people.length} student(s) in this round are rejected and notified, every later round is closed, and the job is closed. This cannot be undone.`, { title: 'End the process', confirmLabel: 'Continue', danger: true }))) return;
    const comment = await askText('Add a comment (optional). Students see it in their notification, and it is kept in the audit log.', { title: 'End the process', confirmLabel: 'End process', placeholder: 'For example: the company will not hire this year', danger: true });
    if (comment === null) return;
    run(async () => { setResult(await api.post(`/rounds/${round.id}/shortlist/confirm`, { noSelection: true, comment })); onDone(); });
  };
  const saveTicks = async () => {
    if (finalised) {
      const added = people.filter((p) => ticks[p.studentId] && !was(p)).length;
      const removed = people.filter((p) => !ticks[p.studentId] && was(p)).length;
      if (!added && !removed) { await tell('The shortlist is the same as before. Nothing to save.'); return; }
      if (!(await askConfirm(`Added: ${added}\nRemoved: ${removed}\n\nEveryone affected is notified.`, { title: 'Update shortlist', confirmLabel: 'Save changes' }))) return;
      run(async () => { setResult({ updated: await api.post(`/rounds/${round.id}/shortlist/update`, { studentIds: tickedIds }) }); onDone(); });
    } else {
      const notPresent = people.filter((p) => ticks[p.studentId] && p.attendance !== 'present').length;
      const msg = `Shortlist ${tickedIds.length} student(s)? Everyone else in this round (${people.length - tickedIds.length}) will be rejected and notified.` + (notPresent ? `\n\n${notPresent} shortlisted student(s) were not marked present.` : '');
      if (!(await askConfirm(msg, { title: 'Confirm shortlist', confirmLabel: 'Shortlist' }))) return;
      run(async () => { setResult(await api.post(`/rounds/${round.id}/shortlist/confirm`, { studentIds: tickedIds })); onDone(); });
    }
  };

  if (round.status === 'pending') return null;
  const note = result && (result.updated
    ? <div className="ok-note">Shortlist updated: {result.updated.added} added, {result.updated.removed} removed, {result.updated.shortlisted} on the shortlist now.</div>
    : result.processClosed
      ? <div className="ok-note">Process ended. {result.rejected} student(s) were rejected and the job is closed.</div>
      : <div className="ok-note">Shortlisted {result.shortlisted}, rejected {result.rejected}.{result.nextRound ? ` Next round: ${result.nextRound}.` : ' All rounds complete; you can now create offers from the job page.'}</div>);
  if (!finalised && result) return note; // just finalised; the page reloads into the finalised view
  const shown = people.filter((p) => !q.trim() || `${p.rollNo} ${p.name} ${p.branch || ''}`.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <div className="card" ref={panelRef}>
      <h3 style={{ marginTop: 0 }}>{finalised ? 'Update shortlist' : 'Shortlist'}</h3>
      {finalised && <p className="muted small" style={{ marginTop: 0 }}>This round is finalised. You can still correct who is on the shortlist. Students added move to the next round, students removed are rejected, and everyone affected is notified. A student already marked in the next round, or holding an offer, cannot be removed.</p>}
      {note}
      <div className="seg" role="tablist" aria-label="How to shortlist">
        <button role="tab" aria-selected={mode === 'csv'} className={mode === 'csv' ? 'on' : ''} onClick={() => setMode('csv')}>Upload CSV / Excel</button>
        <button role="tab" aria-selected={mode === 'manual'} className={mode === 'manual' ? 'on' : ''} onClick={() => openTickList()}>Tick manually</button>
      </div>
      {error && <p className="error">{error}</p>}

      {mode === 'manual' && (
        <>
          <div className="row" style={{ marginBottom: 8 }}>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search roll number or name" style={{ maxWidth: 260 }} />
            {!finalised && <button className="sm" onClick={() => setTicks(Object.fromEntries(people.filter((p) => p.attendance === 'present').map((p) => [p.studentId, true])))}>Tick everyone present</button>}
            <button className="sm" onClick={() => setTicks({})}>Clear</button>
            <span className="muted small">{tickedIds.length} of {people.length} ticked</span>
          </div>
          <div className="table-wrap"><table>
            <thead><tr><th style={{ width: 40 }}>
              <input type="checkbox" aria-label="Tick all shown" checked={shown.length > 0 && shown.every((p) => ticks[p.studentId])}
                onChange={(e) => setTicks({ ...ticks, ...Object.fromEntries(shown.map((p) => [p.studentId, e.target.checked])) })} />
            </th><th>Roll no</th><th>Student</th><th>Attendance</th>{finalised && <th>On shortlist</th>}</tr></thead>
            <tbody>{shown.map((p) => (
              <tr key={p.studentId}>
                <td><input type="checkbox" checked={!!ticks[p.studentId]} onChange={(e) => setTicks({ ...ticks, [p.studentId]: e.target.checked })} aria-label={`Shortlist ${p.name}`} /></td>
                <td>{p.rollNo}</td><td>{p.name}<div className="muted small">{p.branch}</div></td>
                <td><StatusBadge value={p.attendance} /></td>
                {finalised && <td>{was(p) ? 'Yes' : 'No'}{!!ticks[p.studentId] !== was(p) && <span className="small" style={{ color: 'var(--amber, #b26a00)' }}> · will change</span>}</td>}
              </tr>
            ))}</tbody>
          </table></div>
          <div className="row" style={{ marginTop: 12 }}>
            <button className="primary" disabled={busy || (!finalised && tickedIds.length === 0)} onClick={saveTicks}>{finalised ? 'Save changes' : `Confirm shortlist (${tickedIds.length})`}</button>
            {!finalised && <button className="danger" disabled={busy} onClick={noSelection} title="Nobody is selected from this round">End process</button>}
          </div>
        </>
      )}

      {mode === 'csv' && (
        <>
          <p className="muted small" style={{ marginTop: 0 }}>A CSV or Excel (.xlsx) file with roll number, email or name (any one, or a mix). You will see how each row matched before anything is saved.</p>
          <div className="row"><input ref={fileRef} type="file" accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" style={{ maxWidth: 300 }} /><button className="primary" disabled={busy} onClick={doPreview}>Preview</button></div>
          {preview && (
            <>
              <p>{preview.summary.matched} matched · {preview.summary.ambiguous} ambiguous · {preview.summary.notFound + preview.summary.notInRound} unmatched · {preview.summary.duplicate} duplicate · {preview.summary.participants} students in the round</p>
              <div className="table-wrap"><table>
                <thead><tr><th>Row</th><th>In file</th><th>Result</th><th>Include</th></tr></thead>
                <tbody>{preview.rows.map((r) => (
                  <tr key={r.rowNo}>
                    <td>{r.rowNo}</td>
                    <td className="small">{[r.roll, r.email, r.name].filter(Boolean).join(' · ')}</td>
                    <td><StatusBadge value={r.status} /> <span className="small muted">{STATUS_TEXT[r.status]}{r.matchedBy ? ` (by ${r.matchedBy})` : ''}</span>
                      {r.student && <div className="small">{r.student.rollNo} · {r.student.name} {r.student.attendance !== 'present' && <span className="error">(not marked present)</span>}</div>}
                      {r.warning && <div className="small error">{r.warning}</div>}</td>
                    <td>
                      {r.status === 'matched' && <input type="checkbox" checked={!!picked[r.rowNo]} onChange={(e) => setPicked({ ...picked, [r.rowNo]: e.target.checked ? r.student.studentId : '' })} />}
                      {r.status === 'ambiguous' && (
                        <Select value={picked[r.rowNo] || ''} onChange={(e) => setPicked({ ...picked, [r.rowNo]: e.target.value })}>
                          <option value="">Skip this row</option>
                          {r.candidates.map((c) => <option key={c.studentId} value={c.studentId}>{c.rollNo} · {c.name}</option>)}
                        </Select>
                      )}
                    </td>
                  </tr>
                ))}</tbody>
              </table></div>
              <div className="row" style={{ marginTop: 12 }}>
                {!finalised && <button className="primary" disabled={busy || ids.length === 0} onClick={confirmIt}>Confirm shortlist ({ids.length})</button>}
                <button className={finalised ? 'primary' : ''} disabled={ids.length === 0} onClick={() => { openTickList(ids); setPreview(null); }}>Review in tick list ({ids.length})</button>
                <button onClick={() => setPreview(null)}>Cancel</button>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

export function RoundDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const data = useLoad(() => api.get(`/rounds/${id}`), [id]);
  const { run, error } = useAction();
  const r = data.data;

  const manual = async (p, attendance) => {
    const note = await askText(`Reason for marking ${p.name} ${attendance}?`, { title: 'Mark attendance', required: true, confirmLabel: 'Mark ' + attendance });
    if (note) run(async () => { await api.post(`/rounds/${id}/attendance`, { studentId: p.studentId, attendance, note }); data.reload(); });
  };
  const isAdmin = ADMIN_ROLES.includes(user.role);
  const [sched, setSched] = useState(null); // null = hidden, otherwise a "YYYY-MM-DDTHH:mm" string
  const closed = !!r?.attendanceClosedAt;
  const closeAll = async () => {
    const waiting = r.participants.filter((p) => p.attendance === 'pending').length;
    const msg = `Close attendance for this round? Every QR code and passcode stops, ${waiting} student(s) still pending are marked absent, and penalties for absentees are proposed to the admin. Only an admin can reopen it.`;
    if (await askConfirm(msg, { title: 'Close attendance', confirmLabel: 'Close attendance', danger: true })) run(async () => { await api.post(`/rounds/${id}/attendance/close`); data.reload(); });
  };
  const reopen = async () => {
    if (await askConfirm('Reopen attendance? Nobody will be penalised for marks made from now on, and penalties already proposed for this round are cancelled for students marked present.', { title: 'Reopen attendance', confirmLabel: 'Reopen' })) run(async () => { await api.post(`/rounds/${id}/attendance/reopen`); data.reload(); });
  };
  const saveSchedule = (at) => run(async () => { await api.post(`/rounds/${id}/attendance/schedule-close`, { at }); setSched(null); data.reload(); });
  const openQr = () => run(async () => { const s = await api.post(`/rounds/${id}/sessions`); nav(`/placement/qr/${s.id}`); });
  const present = r?.participants.filter((p) => p.attendance === 'present').length || 0;

  return (
    <Page back="/placement/rounds" title={r ? `${r.company} · ${r.jobTitle}` : 'Round'} actions={r && r.status === 'active' && (<>
      {!closed && <button className="primary" onClick={openQr}>{r.openSessionId ? 'Show QR' : 'Start attendance'}</button>}
      {!closed && r.openSessionId && <button onClick={() => run(async () => { await api.post(`/sessions/${r.openSessionId}/close`); data.reload(); })}>Stop QR code</button>}
      {!closed && <button onClick={closeAll}>Close attendance</button>}
      {closed && isAdmin && <button className="primary" onClick={reopen}>Reopen attendance</button>}
    </>)}>
      <Loading state={data} />{error && <p className="error">{error}</p>}
      {r && <p>Round {r.seq}: <b>{r.name}</b> <StatusBadge value={r.status} /> <span className="muted small">{[fmt(r.scheduledAt), r.venue].filter(Boolean).join(' · ')}</span></p>}
      {r && <p className="muted">{present} of {r.participants.length} present</p>}
      {r && r.status === 'active' && closed && <p className="ok-note">Attendance closed {fmt(r.attendanceClosedAt)}. {isAdmin ? 'You can reopen it, or correct a mark below.' : 'Only an admin can reopen it.'}{r.attendanceReopened && ' It was reopened before, so no new penalties are proposed for this round.'}</p>}
      {r && r.status === 'active' && !closed && (
        <p className="muted small">
          {r.attendanceCloseAt ? <>Attendance closes by itself at <b>{fmt(r.attendanceCloseAt)}</b>. <button className="sm" onClick={() => saveSchedule(null)}>Cancel</button> </> : null}
          {sched === null
            ? <button className="sm" onClick={() => setSched(r.attendanceCloseAt ? apiToLocal(r.attendanceCloseAt) : '')}>{r.attendanceCloseAt ? 'Change closing time' : 'Schedule closing time'}</button>
            : (
              <span className="row" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <DateTimeField value={sched} onChange={setSched} />
                <button className="sm primary" disabled={!sched} onClick={() => saveSchedule(localToIso(sched))}>Save</button>
                <button className="sm" onClick={() => setSched(null)}>Cancel</button>
              </span>
            )}
        </p>
      )}
      {r && r.status === 'active' && ADMIN_ROLES.includes(user.role) && <StaticCodePanel roundId={id} round={r} />}
      {r && ADMIN_ROLES.includes(user.role) && <ShortlistPanel key={r.status} round={r} onDone={data.reload} />}
      {r && r.status === 'active' && !closed && !r.openSessionId && r.participants.some((p) => p.attendance === 'pending') && (
        <p><button className="sm" onClick={async () => (await askConfirm('Mark everyone still pending as absent?', { title: 'Mark remaining absent', confirmLabel: 'Mark absent' })) && run(async () => { await api.post(`/rounds/${id}/attendance/mark-remaining-absent`); data.reload(); })}>Mark remaining as absent</button></p>
      )}
      <div className="table-wrap"><table>
        <thead><tr><th>Roll no</th><th>Student</th><th>Attendance</th><th>Outcome</th><th /></tr></thead>
        <tbody>{r?.participants.map((p) => (
          <tr key={p.arId}>
            <td>{p.rollNo}</td><td>{p.name}<div className="muted small">{p.branch}</div></td>
            <td><StatusBadge value={p.attendance} />{p.markedVia && <span className="muted small"> {{ qr: 'QR', code: 'passcode' }[p.markedVia] || 'manual'} {fmt(p.markedAt)}</span>}{p.note && <div className="muted small">{p.note}</div>}</td>
            <td>{p.outcome !== 'pending' && <StatusBadge value={p.outcome} />}</td>
            <td className="row">{r.status === 'active' && (!closed || isAdmin) && <>
              {p.attendance !== 'present' && <button className="sm" onClick={() => manual(p, 'present')}>Mark present</button>}
              {p.attendance !== 'absent' && <button className="sm" onClick={() => manual(p, 'absent')}>Mark absent</button>}
            </>}</td>
          </tr>
        ))}</tbody>
      </table></div>
    </Page>
  );
}
