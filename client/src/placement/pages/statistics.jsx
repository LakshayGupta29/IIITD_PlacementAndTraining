import { Fragment, useEffect, useState } from 'react';
import { api } from '../api.js';
import { Loading, Page, Badge, useAction, useLoad } from '../ui.jsx';
import { useCycle, withCycle, CycleTag } from '../cycle.jsx';
import { fmt, JOB_TYPE_LABEL, CATEGORY_LABEL, PROG_LABEL } from '../util.js';
import { tell } from '../../shell/dialogs.jsx';

const TABS = [['overall', 'Overall'], ['branches', 'Branch-wise'], ['students', 'Student-wise']];
const ELIG = { eligible: ['green', 'Eligible'], blocked_by_penalty: ['amber', 'Blocked by penalty'], not_eligible: ['grey', 'Not eligible'] };
const progName = (p) => PROG_LABEL[p] || p;
const slug = (s) => String(s).replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '');

const Tiles = ({ items }) => <div className="grid">{items.map(([k, v]) => <div className="stat" key={k}><b>{v}</b><span className="muted">{k}</span></div>)}</div>;

function Bars({ title, data, label }) {
  const rows = Object.entries(data || {}); const max = Math.max(1, ...rows.map(([, v]) => v));
  if (!rows.length) return null;
  return (
    <div className="card">
      <h3>{title}</h3>
      {rows.map(([k, v]) => (
        <div key={k} className="row" style={{ flexWrap: 'nowrap', marginBottom: 6 }}>
          <span className="small" style={{ width: 170 }}>{label(k)}</span>
          <div style={{ flex: 1, background: 'var(--line)', borderRadius: 4, height: 10 }}><div style={{ width: `${(v / max) * 100}%`, height: '100%', background: 'var(--brand)', borderRadius: 4 }} /></div>
          <b className="small" style={{ width: 30, textAlign: 'right' }}>{v}</b>
        </div>
      ))}
    </div>
  );
}

function Overall({ d }) {
  const t = d.totals;
  return (
    <>
      <Tiles items={[['Students', t.students], ['Placed', t.placed], ['Placement rate', `${t.placedRate}%`], ['Students who applied', t.applicants], ['Jobs', t.jobs], ['Open jobs', t.jobsOpen], ['Companies', t.companies], ['Applications', t.applicationsTotal], ['Offers', t.offers], ['Offers accepted', t.offersAccepted]]} />
      <h2>Rounds and penalties</h2>
      <Tiles items={[['Rounds attended', t.roundsAttended], ['Rounds missed', t.roundsAbsent], ['Shortlisted', t.shortlisted], ['Students selected', t.selected], ['Students with a penalty', t.withPenalty], ['Avg applications / student', t.avgApplications], ['Avg eligible jobs / student', t.avgEligible], ['Slots blocked by penalties', t.blockedTotal]]} />
      <p className="muted small">Eligible jobs are counted after penalties: a job the student met the criteria for but was debarred from (and did not apply to) is not counted. Those are shown as "blocked".</p>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
        <Bars title="Jobs by type" data={d.jobTypes} label={(k) => JOB_TYPE_LABEL[k] || k} />
        <Bars title="Jobs by category" data={d.categories} label={(k) => CATEGORY_LABEL[k] || 'No category'} />
      </div>
    </>
  );
}

function Branches({ d }) {
  if (!d.branches.length) return <p className="muted">No students in this cycle yet.</p>;
  return (
    <div className="table-wrap"><table>
      <thead><tr><th>Branch</th><th>Students</th><th>Applied</th><th>Placed</th><th>Placed %</th><th>Applications</th><th>Avg / student</th><th>Avg eligible</th><th>Blocked</th><th>Rounds attended</th><th>Offers</th><th>With penalty</th></tr></thead>
      <tbody>{d.branches.map((b) => (
        <tr key={`${b.program}${b.branch}`}>
          <td><b>{progName(b.program)} {b.branch}</b></td><td>{b.students}</td><td>{b.applicants}</td><td>{b.placed}</td>
          <td>{b.placedRate}%<div style={{ height: 4, width: 70, background: 'var(--line)', borderRadius: 3, marginTop: 3 }}><div style={{ height: '100%', width: `${b.placedRate}%`, background: 'var(--brand)', borderRadius: 3 }} /></div></td>
          <td>{b.applicationsTotal}</td><td>{b.avgApplications}</td><td>{b.avgEligible}</td><td>{b.blockedTotal}</td><td>{b.roundsAttended}</td><td>{b.offers}</td><td>{b.withPenalty}</td>
        </tr>
      ))}</tbody>
    </table></div>
  );
}

function StudentProfile({ id, onLoaded }) {
  const p = useLoad(() => api.get(`/statistics/students/${id}`), [id]);
  const [open, setOpen] = useState(null);
  const d = p.data;
  useEffect(() => { onLoaded(d); }, [d, onLoaded]);
  if (!d) return <Loading state={p} />;
  const m = d.summary; const s = d.student;
  return (
    <>
      <div className="card">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div><h3 style={{ margin: 0 }}>{s.name} <span className="muted">· {s.rollNo}</span></h3><div className="muted small">{progName(s.program)} {s.branch} · Batch {s.batch} · CGPA {s.cgpa ?? '-'} · {s.email}</div></div>
          {m.placed ? <Badge tone="green">Placed</Badge> : <Badge tone="grey">Not placed</Badge>}
        </div>
      </div>
      <Tiles items={[['Eligible companies', m.eligibleJobs], ['Blocked by penalty', m.blockedByPenalty], ['Applied', m.applied], ['Withdrawn', m.withdrawn], ['Apply rate', `${m.applyRate}%`], ['Rounds attended', m.roundsAttended], ['Rounds missed', m.roundsAbsent], ['Shortlisted', m.roundsShortlisted], ['Offers', m.offers], ['Penalties', m.penalties]]} />
      <p className="muted small">Eligible companies are counted after penalties. {m.blockedByPenalty > 0 && `${m.blockedByPenalty} more met the criteria but a penalty stopped ${s.name.split(' ')[0]} from sitting for them.`}</p>
      {d.penalties.length > 0 && (<><h2>Penalties</h2><div className="table-wrap"><table><thead><tr><th>Rule</th><th>Penalty</th><th>Status</th><th>Recorded</th></tr></thead><tbody>{d.penalties.map((x) => <tr key={x.id}><td>{x.ruleCode}</td><td>{x.title}</td><td>{x.status}</td><td>{fmt(x.createdAt)}</td></tr>)}</tbody></table></div></>)}
      <h2>Companies</h2>
      <div className="table-wrap"><table>
        <thead><tr><th>Company</th><th>Role</th><th>Eligibility</th><th>Applied</th><th>Rounds attended</th><th>Status</th><th /></tr></thead>
        <tbody>{d.jobs.length === 0 && <tr><td colSpan={7} className="muted">No jobs match this student yet.</td></tr>}
          {d.jobs.map((j) => (
            <Fragment key={j.jobId}>
              <tr>
                <td><b>{j.company}</b></td><td>{j.title}<div className="muted small">{[JOB_TYPE_LABEL[j.jobType], CATEGORY_LABEL[j.category]].filter(Boolean).join(' · ')}</div></td>
                <td><Badge tone={ELIG[j.eligibility][0]}>{ELIG[j.eligibility][1]}</Badge></td>
                <td>{j.applied ? 'Yes' : 'No'}{j.withdrawnBy && <div className="muted small">withdrawn by {j.withdrawnBy}</div>}</td>
                <td>{j.applied ? `${j.roundsAttended} of ${j.roundsTotal}` : '-'}{j.roundsAbsent > 0 && <div className="small" style={{ color: 'var(--red)' }}>{j.roundsAbsent} missed</div>}</td>
                <td>{j.offer ? `Offer ${j.offer}` : j.applicationStatus || '-'}</td>
                <td>{j.applied && j.rounds.length > 0 && <button className="sm" onClick={() => setOpen(open === j.jobId ? null : j.jobId)}>{open === j.jobId ? 'Hide' : 'Rounds'}</button>}</td>
              </tr>
              {open === j.jobId && <tr><td colSpan={7} className="small">{j.rounds.map((r) => <div key={r.seq}>{r.seq}. {r.name}: <b>{r.attendance || 'not reached'}</b>{r.outcome && r.outcome !== 'pending' ? `, ${r.outcome}` : ''}</div>)}</td></tr>}
            </Fragment>
          ))}
        </tbody>
      </table></div>
    </>
  );
}

function StudentSearch() {
  const [q, setQ] = useState('');
  const [list, setList] = useState([]);
  const [picked, setPicked] = useState(null);
  const [prof, setProf] = useState(null);
  const { run, busy } = useAction();
  useEffect(() => {
    const t = setTimeout(async () => { try { setList(q.trim().length >= 2 ? await api.get(`/statistics/students?q=${encodeURIComponent(q.trim())}`) : []); } catch { setList([]); } }, 250);
    return () => clearTimeout(t);
  }, [q]);
  const exportDeck = () => run(async () => {
    if (!prof) return;
    const { studentDeck, saveBlob } = await import('../statsPptx.js');
    saveBlob(await studentDeck(prof), `student-${slug(prof.student.rollNo)}.pptx`);
  }).catch((e) => tell(e.message));
  return (
    <>
      <div className="row" style={{ marginBottom: 10 }}>
        <input style={{ maxWidth: 420 }} placeholder="Search by roll number, name or email" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
        {picked && prof && <button disabled={busy} onClick={exportDeck}>{busy ? 'Building…' : 'Download PPTX'}</button>}
      </div>
      {list.length > 0 && (
        <div className="table-wrap" style={{ marginBottom: 12 }}><table><tbody>{list.map((s) => (
          <tr key={s.id} style={{ cursor: 'pointer', background: picked === s.id ? 'var(--bg)' : undefined }} onClick={() => setPicked(s.id)}>
            <td><b>{s.rollNo}</b></td><td>{s.name}</td><td className="muted small">{progName(s.program)} {s.branch} · {s.batch}</td><td className="muted small">CGPA {s.cgpa ?? '-'}</td>
          </tr>))}</tbody></table></div>
      )}
      {q.trim().length >= 2 && list.length === 0 && <p className="muted">No student found.</p>}
      {picked ? <StudentProfile key={picked} id={picked} onLoaded={setProf} /> : <p className="muted">Pick a student to see their whole placement profile: applications, rounds attended in each job, penalties and eligible companies.</p>}
    </>
  );
}

export function Statistics() {
  const { param, current } = useCycle();
  const [tab, setTab] = useState('overall');
  const d = useLoad(() => api.get(withCycle('/statistics/overview', param)), [param]);
  const { run, busy } = useAction();
  const exportDeck = () => run(async () => {
    const { overviewDeck, saveBlob } = await import('../statsPptx.js');
    saveBlob(await overviewDeck(d.data, current?.name), `placement-statistics-${slug(current?.name || 'all')}.pptx`);
  }).catch((e) => tell(e.message));
  return (
    <Page title="Statistics" actions={<><CycleTag />{tab !== 'students' && d.data && <button disabled={busy} onClick={exportDeck}>{busy ? 'Building…' : 'Download PPTX'}</button>}</>}>
      <div className="row" style={{ marginBottom: 14 }}>
        {TABS.map(([k, l]) => <button key={k} className={tab === k ? 'primary' : ''} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      {tab !== 'students' && <Loading state={d} />}
      {tab === 'overall' && d.data && <Overall d={d.data} />}
      {tab === 'branches' && d.data && <Branches d={d.data} />}
      {tab === 'students' && <StudentSearch />}
    </Page>
  );
}
