import { Link } from "react-router-dom";
import { api } from "../placement/api.js";
import { Badge, Page, useLoad } from "../placement/ui.jsx";
import { fmt, parseDate } from "../placement/util.js";

import { API_URL } from '../apiConfig.js';

async function loadProfile() {
  const res = await fetch(`${API_URL}/students/me`, { headers: { Authorization: `Bearer ${localStorage.getItem("token") || ""}` } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Failed to load your profile");
  return data.data;
}

const yes = (v) => !!Number(v);
const DAY = 86400000;

// A short phrase like "in 3 days" or "today".
function when(date, now) {
  const diff = date.getTime() - now;
  if (diff < 0) return "now";
  if (new Date(date).toDateString() === new Date(now).toDateString()) return "today";
  const days = Math.ceil(diff / DAY);
  return days === 1 ? "tomorrow" : `in ${days} days`;
}

const LINKS = [
  { to: "/placement/jobs", title: "Jobs", text: "Openings you can apply to" },
  { to: "/placement/applications", title: "My applications", text: "Status and rounds" },
  { to: "/placement/attend", title: "Mark attendance", text: "Scan or enter the code" },
  { to: "/placement/resumes", title: "Resumes", text: "Upload and manage" },
  { to: "/placement/offers", title: "Offers", text: "Accept or decline" },
  { to: "/placement/penalties", title: "Penalties", text: "Cases and appeals" },
  { to: "/details", title: "My details", text: "Marks, CGPA, eligibility" },
];

function Section({ title, link, children }) {
  return (
    <div className="card">
      <div className="row" style={{ justifyContent: "space-between", marginBottom: 6 }}>
        <h3 style={{ margin: 0 }}>{title}</h3>
        {link && <Link to={link.to} className="small">{link.label}</Link>}
      </div>
      {children}
    </div>
  );
}

export default function StudentDashboard() {
  const me = useLoad(loadProfile);
  const fy = useLoad(() => api.get("/jobs/final-year"));
  const jobs = useLoad(() => api.get("/jobs"));
  const apps = useLoad(() => api.get("/applications/mine"));
  const offers = useLoad(() => api.get("/offers/mine"));
  const penalties = useLoad(() => api.get("/penalties/mine"));
  const now = Date.now();
  const s = me.data;

  // Rounds the student is part of and that have not been marked yet.
  const upcoming = [];
  const liveNow = [];
  for (const a of apps.data || []) {
    if (a.status !== "active") continue;
    for (const r of a.rounds) {
      if (!r.reached || r.outcome !== "pending") continue;
      const d = parseDate(r.scheduledAt);
      if (r.attendanceOpen) liveNow.push({ a, r });
      if (d && d.getTime() >= now - 4 * 3600000) upcoming.push({ a, r, d });
    }
  }
  upcoming.sort((x, y) => x.d - y.d);

  const closing = (jobs.data || [])
    .filter((j) => j.canApply)
    .sort((x, y) => (parseDate(x.applyDeadline)?.getTime() ?? Infinity) - (parseDate(y.applyDeadline)?.getTime() ?? Infinity));
  const toApply = closing.length;
  const pendingOffers = (offers.data || []).filter((o) => o.status === "pending");
  const activePenalties = (penalties.data || []).filter((p) => p.status === "active");

  const attention = [];
  if (me.error) attention.push({ key: "err", text: me.error, tone: "red" });
  if (s && !yes(s.eligible_for_placement)) attention.push({ key: "inel", tone: "red", text: `You are not eligible for placement${s.ineligibility_reason ? `: ${s.ineligibility_reason}` : ""}.`, to: "/details", cta: "See details" });
  if (s && yes(s.banned)) attention.push({ key: "ban", tone: "red", text: "Your placement access is suspended.", to: "/details", cta: "See details" });
  liveNow.forEach(({ a, r }) => attention.push({ key: `live${r.id}`, tone: "green", text: `Attendance is open for ${r.name} · ${a.title} at ${a.company}.`, to: "/placement/attend", cta: "Mark attendance" }));
  if (pendingOffers.length) attention.push({ key: "offers", tone: "amber", text: `You have ${pendingOffers.length} offer${pendingOffers.length > 1 ? "s" : ""} waiting for your response.`, to: "/placement/offers", cta: "View offers" });
  if (activePenalties.length) attention.push({ key: "pen", tone: "red", text: `You have ${activePenalties.length} active penalt${activePenalties.length > 1 ? "ies" : "y"}.`, to: "/placement/penalties", cta: "View" });

  const first = (s?.name || "").split(" ")[0];
  return (
    <Page title={first ? `Welcome, ${first}` : "Dashboard"}>
      {s && (
        <div className="row" style={{ marginBottom: 14 }}>
          <Badge tone={yes(s.eligible_for_placement) ? "green" : "red"}>Placements: {yes(s.eligible_for_placement) ? "eligible" : "not eligible"}</Badge>
          {fy.data && Number(s.batch) === Number(fy.data.finalYear) && <Badge tone={yes(s.eligible_6m_intern) ? "green" : "grey"}>6-month internship: {yes(s.eligible_6m_intern) ? "eligible" : "not eligible"}</Badge>}
          <Link to="/details" className="small">View all my details</Link>
        </div>
      )}

      {attention.length > 0 && (
        <div style={{ marginBottom: 4 }}>
          {attention.map((x) => (
            <div key={x.key} className="card" style={{ borderLeft: `4px solid var(--${x.tone === "amber" ? "amber, #b26a00" : x.tone})`, display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
              <span>{x.text}</span>
              {x.to && <Link className="btn sm primary" to={x.to}>{x.cta}</Link>}
            </div>
          ))}
        </div>
      )}

      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", alignItems: "start" }}>
        <Section title="Coming up" link={{ to: "/placement/applications", label: "All applications" }}>
          {apps.loading ? <p className="muted">Loading…</p> : upcoming.length === 0 ? (
            <p className="muted" style={{ margin: 0 }}>Nothing scheduled right now. Rounds you are part of will show here with their date and venue.</p>
          ) : upcoming.slice(0, 6).map(({ a, r, d }) => (
            <div key={`${a.id}-${r.id}`} style={{ padding: "8px 0", borderTop: "1px solid var(--line)" }}>
              <div className="row" style={{ justifyContent: "space-between" }}>
                <b>{r.name}</b><span className="small">{when(d, now)}</span>
              </div>
              <div className="muted small">{a.title} at {a.company} · {fmt(r.scheduledAt)}{r.venue ? ` · ${r.venue}` : ""}</div>
            </div>
          ))}
        </Section>

        <Section title="Open for you" link={{ to: "/placement/jobs", label: toApply ? `All ${toApply} jobs` : "Jobs" }}>
          {jobs.loading ? <p className="muted">Loading…</p> : closing.length === 0 ? (
            <p className="muted" style={{ margin: 0 }}>No open jobs you can apply to right now.</p>
          ) : closing.slice(0, 5).map((j) => {
            const d = parseDate(j.applyDeadline);
            return (
              <div key={j.id} style={{ padding: "8px 0", borderTop: "1px solid var(--line)" }}>
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <b>{j.title} <span className="muted" style={{ fontWeight: 400 }}>· {j.company}</span></b>
                  {d && <span className="small">{d.getTime() - now < 2 * DAY ? <b style={{ color: "var(--red)" }}>closes {when(d, now)}</b> : `closes ${when(d, now)}`}</span>}
                </div>
                <div className="muted small">{[j.ctcText, d && `Apply by ${fmt(j.applyDeadline)}`].filter(Boolean).join(" · ")}</div>
              </div>
            );
          })}
        </Section>
      </div>

      <h3 style={{ margin: "18px 0 8px" }}>Go to</h3>
      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))" }}>
        {LINKS.map((l) => (
          <Link key={l.to} to={l.to} className="stat" style={{ textDecoration: "none", color: "inherit" }}>
            <b style={{ fontSize: 16 }}>{l.title}</b>
            <span className="muted small">{l.text}</span>
          </Link>
        ))}
      </div>
    </Page>
  );
}
