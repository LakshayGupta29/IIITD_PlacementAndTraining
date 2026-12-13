import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { shiftLabel } from "../utils/shifts.js";
import { dutyTypeLabel } from "../utils/duties.js";
import { askConfirm } from '../shell/dialogs.jsx';
import Select from '../components/Select.jsx';

import { API_URL } from '../apiConfig.js';

export default function PlaceComDashboard() {
  const [duties, setDuties] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedDuty, setSelectedDuty] = useState(null);
  const [saving, setSaving] = useState(false);

  const user = JSON.parse(localStorage.getItem("user") || "null");

  const [form, setForm] = useState({
    totalDutyHours: "",
    attendanceSubmitted: false,
    feedbackSubmitted: false,
    questionBankShared: false,
    handedOffToStudentId: "",
    comments: "",
  });

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    const token = localStorage.getItem("token");

    if (!token) {
      setError("Authentication required");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const [dutiesResponse, membersResponse] = await Promise.all([
        fetch(`${API_URL}/duties/my`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }),
        fetch(`${API_URL}/duties/placecom-members`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }),
      ]);

      const dutiesData = await dutiesResponse.json();
      const membersData = await membersResponse.json();

      if (!dutiesResponse.ok) {
        throw new Error(
          dutiesData.message || "Failed to load duties"
        );
      }

      if (!membersResponse.ok) {
        throw new Error(
          membersData.message || "Failed to load PlaceCom members"
        );
      }

      setDuties(dutiesData.data || dutiesData || []);
      setMembers(membersData.data || membersData || []);
    } catch (err) {
      console.error("PLACECOM DASHBOARD ERROR:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/login";
  };

  const openEdit = (duty) => {
    setSelectedDuty(duty);

    setForm({
      totalDutyHours:
        duty.total_duty_hours !== null &&
        duty.total_duty_hours !== undefined
          ? duty.total_duty_hours
          : "",
      attendanceSubmitted:
        Boolean(duty.attendance_submitted),
      feedbackSubmitted:
        Boolean(duty.feedback_submitted),
      questionBankShared:
        Boolean(duty.question_bank_shared),
      handedOffToStudentId:
        duty.handed_off_to_student_id || "",
      comments: duty.comments || "",
    });
  };

  const closeEdit = () => {
    if (!saving) {
      setSelectedDuty(null);
    }
  };

  const updateForm = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const saveDuty = async () => {
    if (!selectedDuty) return;

    const token = localStorage.getItem("token");

    try {
      setSaving(true);
      setError("");

      const response = await fetch(
        `${API_URL}/duties/${selectedDuty.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            totalDutyHours:
              form.totalDutyHours === ""
                ? null
                : Number(form.totalDutyHours),

            attendanceSubmitted:
              Boolean(form.attendanceSubmitted),

            feedbackSubmitted:
              Boolean(form.feedbackSubmitted),

            questionBankShared:
              Boolean(form.questionBankShared),

            handedOffToStudentId:
              form.handedOffToStudentId === ""
                ? null
                : Number(form.handedOffToStudentId),

            comments:
              form.comments.trim() === ""
                ? null
                : form.comments.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to update duty"
        );
      }

      setSelectedDuty(null);
      await loadData();
    } catch (err) {
      console.error("UPDATE DUTY ERROR:", err);
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const completeDuty = async (duty) => {
    const confirmed = await askConfirm("Mark this duty as completed?", { title: "Complete duty", confirmLabel: "Mark completed" });

    if (!confirmed) return;

    const token = localStorage.getItem("token");

    try {
      setError("");

      const response = await fetch(
        `${API_URL}/duties/${duty.id}/complete`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to complete duty"
        );
      }

      await loadData();
    } catch (err) {
      console.error("COMPLETE DUTY ERROR:", err);
      setError(err.message);
    }
  };

  const totalDuties = duties.length;

  const completedDuties = duties.filter(
    (duty) => duty.status === "completed"
  ).length;

  const pendingDuties = duties.filter(
    (duty) => duty.status === "assigned"
  ).length;

  const totalHours = duties.reduce(
    (sum, duty) =>
      sum + Number(duty.total_duty_hours || 0),
    0
  );

  if (loading) {
    return (
      <div style={styles.page}>
        <main style={styles.main}>
          <div style={styles.loadingCard}>
            <div style={styles.eyebrow}>TRAINING &amp; PLACEMENT @ IIITD</div>

            <h1 style={styles.loadingTitle}>
              Loading PlaceCom dashboard
            </h1>

            <p style={styles.mutedText}>
              Fetching your placement committee duties...
            </p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <main style={styles.main}>
        <section style={styles.hero}>
          <div>
            <div style={styles.eyebrow}>
              PLACECOM DASHBOARD
            </div>

            <h1 style={styles.heroTitle}>
              Placement Committee Duties
            </h1>

            <p style={styles.heroSubtitle}>
              Manage assigned company duties and update their
              progress.
            </p>
          </div>
        </section>

        {error && (
          <div style={styles.errorBanner}>
            {error}
          </div>
        )}

        <section style={styles.statsGrid}>
          <StatCard
            label="TOTAL DUTIES"
            value={totalDuties}
          />

          <StatCard
            label="PENDING"
            value={pendingDuties}
          />

          <StatCard
            label="COMPLETED"
            value={completedDuties}
          />

          <StatCard
            label="TOTAL HOURS"
            value={totalHours.toFixed(2)}
          />
        </section>

        <section style={styles.card}>
          <div style={styles.cardHeader}>
            <div>
              <div style={styles.cardEyebrow}>
                ASSIGNED DUTIES
              </div>

              <h2 style={styles.cardTitle}>
                Your Placement Duties
              </h2>
            </div>

            <div style={styles.countBadge}>
              {duties.length} duties
            </div>
          </div>

          {duties.length === 0 ? (
            <div style={styles.emptyState}>
              <div style={styles.cardEyebrow}>
                NO DUTIES
              </div>

              <p style={styles.mutedText}>
                No placement duties have been assigned to you
                yet.
              </p>
            </div>
          ) : (
            <div style={styles.tableWrapper}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>Company</th>
                    <th style={styles.th}>Duty Type</th>
                    <th style={styles.th}>Date</th>
                    <th style={styles.th}>Shift</th>
                    <th style={styles.th}>Hours</th>
                    <th style={styles.th}>Attendance</th>
                    <th style={styles.th}>Feedback</th>
                    <th style={styles.th}>Question Bank</th>
                    <th style={styles.th}>Status</th>
                    <th style={styles.th}>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {duties.map((duty) => (
                    <tr key={duty.id}>
                      <td style={styles.td}>
                        <strong>
                          {duty.company_name}
                        </strong>

                        {(duty.hr_name ||
                          duty.hr_contact) && (
                          <div style={styles.smallText}>
                            {duty.hr_name || "HR"}
                            {duty.hr_contact
                              ? ` · ${duty.hr_contact}`
                              : ""}
                          </div>
                        )}
                      </td>

                      <td style={styles.td}>
                        {dutyTypeLabel(duty)}

                        {duty.co_assignees && (
                          <div style={styles.smallText}>
                            With: {duty.co_assignees}
                          </div>
                        )}
                      </td>

                      <td style={styles.td}>
                        {formatDate(duty.duty_date)}
                      </td>

                      <td style={styles.td}>
                        {shiftLabel(duty.shift)}
                      </td>

                      <td style={styles.td}>
                        {duty.total_duty_hours ?? "—"}
                      </td>

                      <td style={styles.td}>
                        <BooleanBadge
                          value={duty.attendance_submitted}
                        />
                      </td>

                      <td style={styles.td}>
                        <BooleanBadge
                          value={duty.feedback_submitted}
                        />
                      </td>

                      <td style={styles.td}>
                        <BooleanBadge
                          value={duty.question_bank_shared}
                        />
                      </td>

                      <td style={styles.td}>
                        <StatusBadge
                          status={duty.status}
                        />
                      </td>

                      <td style={styles.td}>
                        <button
                          style={styles.secondaryButton}
                          onClick={() => openEdit(duty)}
                        >
                          Update
                        </button>

                        {duty.status === "assigned" && (
                          <button
                            style={styles.completeButton}
                            onClick={() =>
                              completeDuty(duty)
                            }
                          >
                            Complete
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      {selectedDuty && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <div style={styles.modalHeader}>
              <div>
                <div style={styles.cardEyebrow}>
                  UPDATE DUTY
                </div>

                <h2 style={styles.cardTitle}>
                  {selectedDuty.company_name}
                </h2>

                <p style={styles.modalSubtitle}>
                  {dutyTypeLabel(selectedDuty)} ·{" "}
                  {formatDate(selectedDuty.duty_date)} ·{" "}
                  {shiftLabel(selectedDuty.shift)}
                </p>
              </div>

              <button
                onClick={closeEdit}
                style={styles.closeButton}
              >
                ×
              </button>
            </div>

            <div style={styles.formGrid}>
              <label style={styles.field}>
                <span style={styles.label}>
                  Total Duty Hours
                </span>

                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={form.totalDutyHours}
                  onChange={(e) =>
                    updateForm(
                      "totalDutyHours",
                      e.target.value
                    )
                  }
                  style={styles.input}
                  placeholder="e.g. 4.5"
                />
              </label>

              <label style={styles.field}>
                <span style={styles.label}>
                  Duty Handed Off To?
                </span>

                <Select
                  value={form.handedOffToStudentId}
                  onChange={(e) =>
                    updateForm(
                      "handedOffToStudentId",
                      e.target.value
                    )
                  }
                  style={styles.input}
                >
                  <option value="">
                    Not handed off
                  </option>

                  {members
                    .filter(
                      (member) =>
                        Number(member.student_id) !==
                        Number(
                          selectedDuty.assigned_to_student_id
                        )
                    )
                    .map((member) => (
                      <option
                        key={member.student_id}
                        value={member.student_id}
                      >
                        {member.name} (
                        {member.roll_number})
                      </option>
                    ))}
                </Select>
              </label>
            </div>

            <div style={styles.checkboxGrid}>
              <CheckboxField
                label="Attendance Taken & Submitted"
                checked={form.attendanceSubmitted}
                onChange={(value) =>
                  updateForm(
                    "attendanceSubmitted",
                    value
                  )
                }
              />

              <CheckboxField
                label="Feedback Form Submitted"
                checked={form.feedbackSubmitted}
                onChange={(value) =>
                  updateForm(
                    "feedbackSubmitted",
                    value
                  )
                }
              />

              <CheckboxField
                label="Question Bank Link Shared"
                checked={form.questionBankShared}
                onChange={(value) =>
                  updateForm(
                    "questionBankShared",
                    value
                  )
                }
              />
            </div>

            <label style={styles.field}>
              <span style={styles.label}>
                Comments
              </span>

              <textarea
                value={form.comments}
                onChange={(e) =>
                  updateForm("comments", e.target.value)
                }
                style={styles.textarea}
                rows={5}
                placeholder="Any feedback, problems, or anything else..."
              />
            </label>

            <div style={styles.modalActions}>
              <button
                onClick={closeEdit}
                style={styles.cancelButton}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                onClick={saveDuty}
                style={styles.primaryButton}
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Updates"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


function StatCard({ label, value }) {
  return (
    <div style={styles.statCard}>
      <div style={styles.statLabel}>{label}</div>
      <div style={styles.statValue}>{value}</div>
    </div>
  );
}

function BooleanBadge({ value }) {
  const isTrue = Boolean(value);

  return (
    <span
      style={
        isTrue
          ? styles.trueBadge
          : styles.falseBadge
      }
    >
      {isTrue ? "Yes" : "No"}
    </span>
  );
}

function StatusBadge({ status }) {
  const label =
    status === "completed"
      ? "Completed"
      : status === "cancelled"
      ? "Cancelled"
      : "Assigned";

  return (
    <span
      style={
        status === "completed"
          ? styles.trueBadge
          : status === "cancelled"
          ? styles.falseBadge
          : styles.pendingBadge
      }
    >
      {label}
    </span>
  );
}

function CheckboxField({
  label,
  checked,
  onChange,
}) {
  return (
    <label style={styles.checkboxField}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) =>
          onChange(e.target.checked)
        }
      />

      <span>{label}</span>
    </label>
  );
}

function formatDate(value) {
  if (!value) return "—";

  const dateString = String(value).split("T")[0];
  const parts = dateString.split("-");

  if (parts.length !== 3) return value;

  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

const styles = {
  page: { color: "#14201a" },

  header: {
    background: "#ffffff",
    borderBottom: "1px solid #dfe5df",
    position: "sticky",
    top: 0,
    zIndex: 10,
  },

  headerInner: {
    maxWidth: "1180px",
    margin: "0 auto",
    padding: "20px 32px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "30px",
  },

  brand: {
    display: "flex",
    flexDirection: "column",
    gap: "3px",
  },

  brandName: {
    color: "#12806b",
    fontSize: "18px",
    fontWeight: "800",
    letterSpacing: "4px",
  },

  brandSubtitle: {
    color: "#7a827d",
    fontSize: "10px",
    fontWeight: "600",
    letterSpacing: "1.5px",
  },

  nav: {
    display: "flex",
    alignItems: "center",
    gap: "24px",
  },

  navLink: {
    color: "#68716c",
    textDecoration: "none",
    fontSize: "14px",
    fontWeight: "600",
  },

  activeNavLink: {
    color: "#12806b",
    textDecoration: "none",
    fontSize: "14px",
    fontWeight: "700",
  },

  logoutButton: {
    background: "#ffffff",
    border: "1px solid #d8dfda",
    borderRadius: "10px",
    padding: "11px 20px",
    fontSize: "14px",
    fontWeight: "600",
    color: "#26312b",
    cursor: "pointer",
  },

  main: { margin: 0, padding: 0 },

  statsGrid: {
    display: "grid",
    gridTemplateColumns:
      "repeat(auto-fit, minmax(200px, 1fr))",
    gap: "16px",
    marginBottom: "22px",
  },
  hero: { marginBottom: "22px" },

  eyebrow: { display: "none" },
  heroTitle: { margin: 0, fontSize: "24px", lineHeight: "1.25", fontWeight: "600", letterSpacing: "-0.01em", color: "#14201a" },
  heroSubtitle: { marginTop: "6px", marginBottom: 0, color: "#66726b", fontSize: "14px", lineHeight: "1.5" },

  statCard: {
    background: "#ffffff",
    border: "1px solid #dfe5df",
    borderRadius: "18px",
    padding: "24px",
    boxShadow:
      "0 4px 18px rgba(28, 43, 34, 0.04)",
  },

  statLabel: {
    color: "#7b847e",
    fontSize: "11px",
    fontWeight: "800",
    letterSpacing: "1.5px",
    marginBottom: "10px",
  },

  statValue: {
    color: "#12806b",
    fontSize: "30px",
    fontWeight: "750",
  },

  card: { background: "#ffffff", border: "1px solid #e4e8e3", borderRadius: "12px", padding: "22px", marginBottom: "16px" },

  cardHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "28px",
    gap: "20px",
  },

  cardEyebrow: {
    color: "#12806b",
    fontSize: "11px",
    fontWeight: "800",
    letterSpacing: "2.2px",
    marginBottom: "8px",
  },

  cardTitle: {
    margin: 0,
    fontSize: "24px",
    fontWeight: "700",
    color: "#17201b",
  },

  countBadge: {
    padding: "9px 14px",
    borderRadius: "999px",
    background: "#e5f4ee",
    color: "#14745f",
    fontSize: "13px",
    fontWeight: "700",
    whiteSpace: "nowrap",
  },

  tableWrapper: {
    overflowX: "auto",
    border: "1px solid #e5eae6",
    borderRadius: "14px",
  },

  table: {
    width: "100%",
    borderCollapse: "collapse",
    minWidth: "880px",
  },

  th: {
    textAlign: "left",
    padding: "15px 14px",
    background: "#f7f9f7",
    color: "#68716c",
    fontSize: "11px",
    fontWeight: "800",
    letterSpacing: "0.8px",
    textTransform: "uppercase",
    borderBottom: "1px solid #e5eae6",
    whiteSpace: "nowrap",
  },

  td: {
    padding: "17px 14px",
    borderBottom: "1px solid #edf0ed",
    color: "#26312b",
    fontSize: "13px",
    verticalAlign: "middle",
  },

  smallText: {
    color: "#7a827d",
    fontSize: "11px",
    marginTop: "5px",
  },

  trueBadge: {
    display: "inline-flex",
    padding: "6px 10px",
    borderRadius: "999px",
    background: "#e5f4ee",
    color: "#14745f",
    fontSize: "12px",
    fontWeight: "700",
  },

  falseBadge: {
    display: "inline-flex",
    padding: "6px 10px",
    borderRadius: "999px",
    background: "#f8e8e5",
    color: "#a54b40",
    fontSize: "12px",
    fontWeight: "700",
  },

  pendingBadge: {
    display: "inline-flex",
    padding: "6px 10px",
    borderRadius: "999px",
    background: "#f4efe2",
    color: "#806b32",
    fontSize: "12px",
    fontWeight: "700",
  },

  secondaryButton: {
    background: "#ffffff",
    border: "1px solid #d8dfda",
    borderRadius: "8px",
    padding: "8px 12px",
    fontSize: "12px",
    fontWeight: "650",
    color: "#26312b",
    cursor: "pointer",
    marginRight: "6px",
  },

  completeButton: {
    background: "#17201b",
    border: "none",
    borderRadius: "8px",
    padding: "8px 12px",
    fontSize: "12px",
    fontWeight: "650",
    color: "#ffffff",
    cursor: "pointer",
  },

  emptyState: {
    padding: "35px",
    textAlign: "center",
    border: "1px dashed #cbd5cf",
    borderRadius: "14px",
  },

  mutedText: {
    color: "#707a74",
    fontSize: "15px",
    lineHeight: "1.6",
  },

  loadingCard: {
    background: "#ffffff",
    border: "1px solid #dfe5df",
    borderRadius: "20px",
    padding: "50px",
    textAlign: "center",
  },

  loadingTitle: {
    margin: 0,
    fontSize: "30px",
    fontWeight: "700",
  },

  errorBanner: {
    background: "#fffaf8",
    border: "1px solid #eadbd7",
    color: "#a54b40",
    borderRadius: "12px",
    padding: "14px 18px",
    marginBottom: "22px",
    fontSize: "14px",
    fontWeight: "600",
  },

  modalOverlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(23, 32, 27, 0.45)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "24px",
    zIndex: 100,
    overflowY: "auto",
  },

  modal: {
    width: "100%",
    maxWidth: "700px",
    background: "#ffffff",
    borderRadius: "20px",
    padding: "32px",
    boxShadow:
      "0 20px 60px rgba(23, 32, 27, 0.18)",
  },

  modalHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "20px",
    marginBottom: "28px",
  },

  modalSubtitle: {
    margin: "8px 0 0",
    color: "#707a74",
    fontSize: "14px",
  },

  closeButton: {
    width: "36px",
    height: "36px",
    borderRadius: "50%",
    border: "1px solid #d8dfda",
    background: "#ffffff",
    color: "#68716c",
    fontSize: "24px",
    lineHeight: "1",
    cursor: "pointer",
  },

  formGrid: {
    display: "grid",
    gridTemplateColumns:
      "repeat(auto-fit, minmax(240px, 1fr))",
    gap: "18px",
    marginBottom: "20px",
  },

  field: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    marginBottom: "18px",
  },

  label: {
    color: "#68716c",
    fontSize: "12px",
    fontWeight: "700",
  },

  input: {
    width: "100%",
    padding: "12px 13px",
    border: "1px solid #d8dfda",
    borderRadius: "10px",
    background: "#ffffff",
    color: "#17201b",
    outline: "none",
  },

  textarea: {
    width: "100%",
    padding: "12px 13px",
    border: "1px solid #d8dfda",
    borderRadius: "10px",
    background: "#ffffff",
    color: "#17201b",
    outline: "none",
    resize: "vertical",
  },

  checkboxGrid: {
    display: "grid",
    gap: "10px",
    marginBottom: "20px",
  },

  checkboxField: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    padding: "13px 14px",
    border: "1px solid #e1e6e2",
    borderRadius: "10px",
    color: "#26312b",
    fontSize: "14px",
    cursor: "pointer",
  },

  modalActions: {
    display: "flex",
    justifyContent: "flex-end",
    gap: "10px",
    marginTop: "10px",
  },

  cancelButton: {
    background: "#ffffff",
    border: "1px solid #d8dfda",
    borderRadius: "10px",
    padding: "12px 20px",
    fontSize: "14px",
    fontWeight: "650",
    color: "#26312b",
    cursor: "pointer",
  },

  primaryButton: {
    background: "#17201b",
    color: "#ffffff",
    border: "none",
    borderRadius: "10px",
    padding: "12px 20px",
    fontSize: "14px",
    fontWeight: "650",
    cursor: "pointer",
  },
};