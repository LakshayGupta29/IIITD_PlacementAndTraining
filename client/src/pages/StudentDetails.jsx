import { Link } from "react-router-dom";
import { api } from "../placement/api.js";
import { Badge, Loading, Page, useLoad } from "../placement/ui.jsx";

import { API_URL } from '../apiConfig.js';

async function loadProfile() {
  const res = await fetch(`${API_URL}/students/me`, { headers: { Authorization: `Bearer ${localStorage.getItem("token") || ""}` } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Failed to load your profile");
  return data.data;
}

const pct = (v) => (v === null || v === undefined || v === "" ? null : `${Number(v)}%`);
const num = (v) => (v === null || v === undefined || v === "" ? null : Number(v).toFixed(2));
const yes = (v) => !!Number(v);

function Item({ label, value, note }) {
  const empty = value === null || value === undefined || value === "";
  return (
    <div style={{ minWidth: 0 }}>
      <div className="muted small">{label}</div>
      <div style={{ fontSize: 16, fontWeight: 500, marginTop: 2, overflowWrap: "anywhere" }}>{empty ? <span className="muted">Not provided</span> : value}</div>
      {note && <div className="muted small" style={{ marginTop: 2 }}>{note}</div>}
    </div>
  );
}

const Grid = ({ children }) => <div style={{ display: "grid", gap: "18px 24px", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))" }}>{children}</div>;

export default function StudentDetails() {
  const me = useLoad(loadProfile);
  const s = me.data;
  const isMtech = s?.program === "MTech";
  return (
    <Page title="My details" back="/dashboard">
      <Loading state={me} />
      {s && (
        <>
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Student</h3>
            <Grid>
              <Item label="Full name" value={s.name} />
              <Item label="Roll number" value={s.roll_number} />
              <Item label="Email" value={s.email} />
              <Item label="Program" value={isMtech ? "M.Tech" : "B.Tech"} />
              <Item label="Branch" value={s.branch} />
              <Item label="Batch" value={s.batch} />
            </Grid>
          </div>

          <div className="card">
            <h3 style={{ marginTop: 0 }}>Academics</h3>
            {isMtech ? (
              <Grid>
                <Item label="Current CGPA (M.Tech)" value={num(s.cgpa)} />
                <Item label="B.Tech CGPA" value={num(s.btech_cgpa)} />
                <Item label="Backlogs" value={s.backlogs} />
              </Grid>
            ) : (
              <Grid>
                <Item label="Current CGPA" value={num(s.cgpa)} />
                <Item label="10th marks" value={pct(s.tenth_percent)} />
                <Item label="12th marks" value={pct(s.twelfth_percent)} />
                <Item label="Backlogs" value={s.backlogs} />
              </Grid>
            )}
            <p className="muted small" style={{ margin: "14px 0 0" }}>Something wrong here? Contact the placement cell to get it corrected.</p>
          </div>

          <div className="card">
            <h3 style={{ marginTop: 0 }}>Eligibility</h3>
            <Grid>
              <Item label="Placements" value={<Badge tone={yes(s.eligible_for_placement) ? "green" : "red"}>{yes(s.eligible_for_placement) ? "Eligible" : "Not eligible"}</Badge>} />
              <Item label="6-month internship" value={<Badge tone={yes(s.eligible_6m_intern) ? "green" : "grey"}>{yes(s.eligible_6m_intern) ? "Eligible" : "Not eligible"}</Badge>} note={yes(s.eligible_6m_intern) ? null : "You cannot apply to 6-month internships."} />
              <Item label="Specially abled (PwD)" value={yes(s.is_disabled) ? "Yes" : "No"} note={yes(s.is_disabled) ? "You can see and apply to jobs reserved for specially abled candidates." : null} />
            </Grid>
            {!yes(s.eligible_for_placement) && (
              <p style={{ marginBottom: 0 }}><b>Reason:</b> {s.ineligibility_reason || "Not specified"}{s.ineligibility_comment ? ` — ${s.ineligibility_comment}` : ""}</p>
            )}
          </div>

          {!!Number(s.banned) && (
            <div className="card" style={{ borderColor: "var(--red)" }}>
              <h3 style={{ marginTop: 0 }}>Your placement access is suspended</h3>
              <p style={{ marginBottom: 0 }}>{s.ban_reason || "No reason was given."}</p>
            </div>
          )}
          <p className="muted small"><Link to="/dashboard">Back to dashboard</Link></p>
        </>
      )}
    </Page>
  );
}
