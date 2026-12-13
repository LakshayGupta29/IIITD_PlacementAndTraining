import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { shiftLabel } from "../utils/shifts.js";
import { DUTY_TYPES, dutyTypeLabel } from "../utils/duties.js";
import Select from '../components/Select.jsx';

import { API_URL } from '../apiConfig.js';

// shiftMode "whole": every assigned member does the whole shift.
// shiftMode "partial": each assigned member is marked Shift 1 or Shift 2.
// assignments maps studentId -> "whole_shift" | "shift1" | "shift2".
function createEmptyForm() {
  return {
    companyName: "",
    hrName: "",
    hrContact: "",
    roundId: "",
    dutyType: "PPT",
    dutyTypeOther: "",
    dutyDate: "",
    shiftMode: "whole",
    assignments: {},
  };
}

export default function SCPDashboard() {
  const [members, setMembers] = useState([]);
  const [duties, setDuties] = useState([]);
  const [liveRounds, setLiveRounds] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [section, setSection] = useState("assign");
  const [success, setSuccess] = useState("");
  const [memberQuery, setMemberQuery] = useState("");

  const [form, setForm] = useState(createEmptyForm());

  const [assigning, setAssigning] = useState(false);
  const datePickerRef = useRef(null);

  const user = JSON.parse(
    localStorage.getItem("user") || "null"
  );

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

      // Live placement rounds feed the Type of Duty dropdown. Optional: the form still works without them.
      fetch(`${API_URL}/placement/rounds`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((r) => (r.ok ? r.json() : []))
        .then((rows) => setLiveRounds(Array.isArray(rows) ? rows : []))
        .catch(() => setLiveRounds([]));

      const [membersResponse, dutiesResponse] =
        await Promise.all([
          fetch(`${API_URL}/duties/placecom-members`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }),

          fetch(`${API_URL}/duties/all`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }),
        ]);

      const membersData =
        await membersResponse.json();

      const dutiesData =
        await dutiesResponse.json();

      if (!membersResponse.ok) {
        throw new Error(
          membersData.message ||
            "Failed to load PlaceCom members"
        );
      }

      if (!dutiesResponse.ok) {
        throw new Error(
          dutiesData.message ||
            "Failed to load duties"
        );
      }

      setMembers(
        membersData.data || membersData || []
      );

      setDuties(
        dutiesData.data || dutiesData || []
      );
    } catch (err) {
      console.error("SCP DASHBOARD ERROR:", err);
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

  const updateForm = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const setAssignment = (studentId, shift) => {
    setForm((previous) => {
      const assignments = { ...previous.assignments };

      if (shift) {
        assignments[studentId] = shift;
      } else {
        delete assignments[studentId];
      }

      return { ...previous, assignments };
    });
  };

  const changeShiftMode = (mode) => {
    setForm((previous) => {
      const assignments = {};

      // Keep the same people selected; whole -> everyone whole shift,
      // partial -> everyone starts on Shift 1 and can be moved to Shift 2.
      for (const id of Object.keys(previous.assignments)) {
        assignments[id] = mode === "whole" ? "whole_shift" : "shift1";
      }

      return { ...previous, shiftMode: mode, assignments };
    });
  };

  const clearAssignments = () => {
    setForm((previous) => ({ ...previous, assignments: {} }));
  };

  const openDatePicker = () => {
    const datePicker = datePickerRef.current;

    if (!datePicker) return;

    if (typeof datePicker.showPicker === "function") {
      datePicker.showPicker();
    } else {
      datePicker.click();
    }
  };

  const assignDuty = async (event) => {
    event.preventDefault();

    const assignmentList = Object.entries(form.assignments).map(
      ([studentId, shift]) => ({
        studentId: Number(studentId),
        shift,
      })
    );

    if (
      (!form.roundId && !form.companyName.trim()) ||
      !form.dutyType ||
      !form.dutyDate
    ) {
      setError(
        "Company Name, Type of Duty and Date are required."
      );
      return;
    }

    if (!form.roundId && form.dutyType === "Other" && !form.dutyTypeOther.trim()) {
      setError("Please describe the duty when the type is Other.");
      return;
    }

    if (assignmentList.length === 0) {
      setError("Assign the duty to at least one member.");
      return;
    }

    const dutyDate = toIsoDate(form.dutyDate);

    if (!dutyDate) {
      setError("Date must be in DD/MM/YYYY format.");
      return;
    }

    const token = localStorage.getItem("token");

    try {
      setAssigning(true);
      setError("");
      setSuccess("");

      const response = await fetch(
        `${API_URL}/duties`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            roundId: form.roundId || undefined,
            companyName: form.companyName.trim(),
            hrName:
              form.hrName.trim() === ""
                ? null
                : form.hrName.trim(),
            hrContact:
              form.hrContact.trim() === ""
                ? null
                : form.hrContact.trim(),
            dutyType: form.dutyType,
            dutyTypeOther:
              form.dutyType === "Other"
                ? form.dutyTypeOther.trim()
                : null,
            dutyDate,
            assignments: assignmentList,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to assign duty"
        );
      }

      setForm(createEmptyForm());
      setMemberQuery("");
      setSuccess(data.message || "Duty assigned successfully");

      await loadData();
    } catch (err) {
      console.error("ASSIGN DUTY ERROR:", err);
      setError(err.message);
    } finally {
      setAssigning(false);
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

  const sortedMembers = [...members].sort((firstMember, secondMember) => {
    const hoursDifference =
      Number(firstMember.total_duty_hours || 0) -
      Number(secondMember.total_duty_hours || 0);

    if (hoursDifference !== 0) return hoursDifference;

    return String(firstMember.name || "").localeCompare(
      String(secondMember.name || "")
    );
  });

  const SECTIONS = [
    { id: "assign", label: "Assign Duty" },
    { id: "workload", label: "Workload", count: members.length },
    { id: "records", label: "Records", count: duties.length },
  ];

  const assignedCount = Object.keys(form.assignments).length;

  const shiftCounts = Object.values(form.assignments).reduce(
    (counts, shift) => ({
      ...counts,
      [shift]: (counts[shift] || 0) + 1,
    }),
    { shift1: 0, shift2: 0, whole_shift: 0 }
  );

  const visibleMembers = sortedMembers.filter((member) => {
    const query = memberQuery.trim().toLowerCase();

    if (!query) return true;

    return [member.name, member.email, member.roll_number]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(query));
  });

  if (loading) {
    return (
      <div style={styles.page}>
        <main style={styles.main}>
          <div style={styles.loadingCard}>
            <div style={styles.eyebrow}>
              TRAINING &amp; PLACEMENT @ IIITD
            </div>

            <h1 style={styles.loadingTitle}>
              Loading SCP dashboard
            </h1>

            <p style={styles.mutedText}>
              Fetching placement committee information...
            </p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <div style={styles.layout}>
        <aside style={styles.sidebar}>
          <div style={styles.sidebarTitle}>
            SCP PANEL
          </div>

          {SECTIONS.map(({ id, label, count }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setSection(id);
                setSuccess("");
              }}
              style={
                section === id
                  ? styles.sideButtonActive
                  : styles.sideButton
              }
            >
              <span>{label}</span>

              {count !== undefined && (
                <span style={styles.sideCount}>
                  {count}
                </span>
              )}
            </button>
          ))}
        </aside>

        <main style={styles.content}>
        <section style={styles.hero}>
          <div>
            <div style={styles.eyebrow}>
              STUDENT COORDINATION PANEL
            </div>

            <h1 style={styles.heroTitle}>
              Placement Committee Management
            </h1>

            <p style={styles.heroSubtitle}>
              Assign duties to PlaceCom members and track
              placement activity.
            </p>
          </div>
        </section>

          {error && (
            <div style={styles.errorBanner}>
              {error}
            </div>
          )}

          {success && (
            <div style={styles.successBanner}>
              {success}
            </div>
          )}

          {section === "assign" && (
            <>
        <section style={styles.card}>
          <div style={styles.cardHeader}>
            <div>
              <div style={styles.cardEyebrow}>
                ASSIGN DUTY
              </div>

              <h2 style={styles.cardTitle}>
                Assign a Placement Duty
              </h2>
            </div>
          </div>

          <form onSubmit={assignDuty}>
            <div style={styles.formSectionTitle}>
              1 · Duty details
            </div>

            <div style={styles.formGrid}>
              <label style={styles.field}>
                <span style={styles.label}>
                  Company Name *
                </span>

                <input
                  type="text"
                  value={form.companyName}
                  onChange={(e) =>
                    updateForm(
                      "companyName",
                      e.target.value
                    )
                  }
                  style={styles.input}
                  placeholder="Company name"
                  disabled={Boolean(form.roundId)}
                />
              </label>

              <label style={styles.field}>
                <span style={styles.label}>
                  HR Name
                </span>

                <input
                  type="text"
                  value={form.hrName}
                  onChange={(e) =>
                    updateForm(
                      "hrName",
                      e.target.value
                    )
                  }
                  style={styles.input}
                  placeholder="Optional"
                />
              </label>

              <label style={styles.field}>
                <span style={styles.label}>
                  HR Contact
                </span>

                <input
                  type="text"
                  value={form.hrContact}
                  onChange={(e) =>
                    updateForm(
                      "hrContact",
                      e.target.value
                    )
                  }
                  style={styles.input}
                  placeholder="Optional"
                />
              </label>

              <label style={styles.field}>
                <span style={styles.label}>
                  Type of Duty *
                </span>

                <Select
                  value={form.roundId || "__other__"}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (v === "__other__") {
                      setForm((f) => ({ ...f, roundId: "" }));
                    } else {
                      const round = liveRounds.find((r) => r.id === v);
                      setForm((f) => ({
                        ...f,
                        roundId: v,
                        companyName: round?.company || f.companyName,
                      }));
                    }
                  }}
                  style={styles.input}
                >
                  {liveRounds.map((r) => (
                    <option key={r.id} value={r.id}>
                      {`${r.company} · ${r.jobTitle} · Round ${r.seq}: ${r.name}`}
                    </option>
                  ))}
                  <option value="__other__">Other (enter manually)</option>
                </Select>
              </label>

              {!form.roundId && (
                <label style={styles.field}>
                  <span style={styles.label}>
                    Duty Kind *
                  </span>

                  <Select
                    value={form.dutyType}
                    onChange={(e) =>
                      updateForm("dutyType", e.target.value)
                    }
                    style={styles.input}
                  >
                    {DUTY_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </Select>
                </label>
              )}

              {!form.roundId && form.dutyType === "Other" && (
                <label style={styles.field}>
                  <span style={styles.label}>
                    Describe the Duty *
                  </span>

                  <input
                    type="text"
                    value={form.dutyTypeOther}
                    onChange={(e) =>
                      updateForm(
                        "dutyTypeOther",
                        e.target.value
                      )
                    }
                    style={styles.input}
                    placeholder="e.g. Hall arrangement"
                  />
                </label>
              )}

              <label style={styles.field}>
                <span style={styles.label}>
                  Date *
                </span>

                <div style={styles.dateInputWrapper}>
                  <input
                    type="text"
                    value={form.dutyDate}
                    onChange={(e) =>
                      updateForm(
                        "dutyDate",
                        e.target.value
                      )
                    }
                    style={styles.dateTextInput}
                    placeholder="DD/MM/YYYY"
                    inputMode="numeric"
                    maxLength={10}
                    aria-label="Duty date in day, month, year format"
                  />

                  <button
                    type="button"
                    style={styles.calendarButton}
                    onClick={openDatePicker}
                    aria-label="Select duty date from calendar"
                    title="Select date from calendar"
                  >
                    <CalendarLogo />
                  </button>

                  <input
                    ref={datePickerRef}
                    type="date"
                    value={toIsoDate(form.dutyDate) || ""}
                    onChange={(e) =>
                      updateForm(
                        "dutyDate",
                        formatDate(e.target.value)
                      )
                    }
                    style={styles.calendarPicker}
                    tabIndex={-1}
                    aria-hidden="true"
                  />
                </div>
              </label>

              <label style={styles.field}>
                <span style={styles.label}>
                  Shift *
                </span>

                <Select
                  value={form.shiftMode}
                  onChange={(e) =>
                    changeShiftMode(e.target.value)
                  }
                  style={styles.input}
                >
                  <option value="whole">
                    Whole Shift
                  </option>
                  <option value="partial">
                    Partial (Shift 1 / Shift 2)
                  </option>
                </Select>
              </label>
            </div>

            <div style={styles.formSectionTitle}>
              2 · Assign members
            </div>

            <div style={styles.assignToolbar}>
              <input
                type="text"
                value={memberQuery}
                onChange={(e) =>
                  setMemberQuery(e.target.value)
                }
                placeholder="Search members"
                style={{ ...styles.input, maxWidth: "260px" }}
              />

              <div style={styles.assignSummary}>
                {assignedCount === 0
                  ? "No one assigned yet"
                  : form.shiftMode === "whole"
                    ? `${assignedCount} assigned · Whole shift`
                    : `${assignedCount} assigned · Shift 1: ${shiftCounts.shift1} · Shift 2: ${shiftCounts.shift2}`}
              </div>

              {assignedCount > 0 && (
                <button
                  type="button"
                  onClick={clearAssignments}
                  style={styles.linkButton}
                >
                  Clear all
                </button>
              )}
            </div>

            <div style={styles.memberList}>
              {visibleMembers.length === 0 && (
                <div style={styles.emptyState}>
                  No members match your search.
                </div>
              )}

              {visibleMembers.map((member) => {
                const memberId = member.student_id;
                const value = memberId
                  ? form.assignments[memberId] || ""
                  : "";

                return (
                  <div
                    key={memberId || member.user_id}
                    style={{
                      ...styles.memberRow,
                      ...(value ? styles.memberRowActive : {}),
                      opacity: memberId ? 1 : 0.5,
                    }}
                  >
                    <div>
                      <strong>
                        {member.name || member.email}
                      </strong>

                      <div style={styles.smallText}>
                        {member.roll_number || "No student record"}
                        {memberId
                          ? ` · ${member.pending_duties ?? 0} pending · ${Number(
                              member.total_duty_hours || 0
                            ).toFixed(1)} h`
                          : ""}
                      </div>
                    </div>

                    <Select
                      value={value}
                      disabled={!memberId}
                      onChange={(e) =>
                        setAssignment(memberId, e.target.value)
                      }
                      style={{
                        ...styles.input,
                        width: "190px",
                      }}
                    >
                      <option value="">Not assigned</option>

                      {form.shiftMode === "whole" ? (
                        <option value="whole_shift">
                          Whole shift
                        </option>
                      ) : (
                        <>
                          <option value="shift1">
                            Shift 1
                          </option>
                          <option value="shift2">
                            Shift 2
                          </option>
                        </>
                      )}
                    </Select>
                  </div>
                );
              })}
            </div>

            <div style={styles.formNote}>
              Each assigned member fills in their own duty hours,
              attendance, feedback, question bank, handoff and
              comments after completing the duty.
            </div>

            <button
              type="submit"
              style={styles.primaryButton}
              disabled={assigning}
            >
              {assigning
                ? "Assigning..."
                : "Assign Duty"}
            </button>
          </form>
        </section>
            </>
          )}

          {section === "workload" && (
            <>
        <section style={styles.statsGrid}>
          <StatCard
            label="PLACECOM MEMBERS"
            value={members.length}
          />

          <StatCard
            label="TOTAL DUTIES"
            value={totalDuties}
          />

          <StatCard
            label="PENDING DUTIES"
            value={pendingDuties}
          />

          <StatCard
            label="COMPLETED DUTIES"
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
                PLACECOM WORKLOAD
              </div>

              <h2 style={styles.cardTitle}>
                Duty Summary
              </h2>
            </div>
          </div>

          {members.length === 0 ? (
            <div style={styles.emptyState}>
              No PlaceCom members found.
            </div>
          ) : (
            <div style={styles.tableWrapper}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>
                      Member
                    </th>
                    <th style={styles.th}>
                      Roll Number
                    </th>
                    <th style={styles.th}>
                      Total Duties
                    </th>
                    <th style={styles.th}>
                      Completed
                    </th>
                    <th style={styles.th}>
                      Pending
                    </th>
                    <th style={styles.th}>
                      Total Hours
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {sortedMembers.map((member) => (
                    <tr key={member.id}>
                      <td style={styles.td}>
                        <strong>{member.name}</strong>

                        <div style={styles.smallText}>
                          {member.email}
                        </div>
                      </td>

                      <td style={styles.td}>
                        {member.roll_number}
                      </td>

                      <td style={styles.td}>
                        {member.total_duties ?? 0}
                      </td>

                      <td style={styles.td}>
                        {member.completed_duties ?? 0}
                      </td>

                      <td style={styles.td}>
                        {member.pending_duties ?? 0}
                      </td>

                      <td style={styles.td}>
                        {Number(
                          member.total_duty_hours || 0
                        ).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

            </>
          )}

          {section === "records" && (
            <>
        <section style={styles.card}>
          <div style={styles.cardHeader}>
            <div>
              <div style={styles.cardEyebrow}>
                DUTY RECORDS
              </div>

              <h2 style={styles.cardTitle}>
                All Placement Duties
              </h2>
            </div>

            <div style={styles.countBadge}>
              {duties.length} {duties.length === 1 ? "record" : "records"}
            </div>
          </div>

          {duties.length === 0 ? (
            <div style={styles.emptyState}>
              No duties have been assigned yet.
            </div>
          ) : (
            <div style={styles.tableWrapper}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>
                      Company / HR
                    </th>

                    <th style={styles.th}>
                      Assigned To
                    </th>

                    <th style={styles.th}>
                      Duty Type
                    </th>

                    <th style={styles.th}>
                      Date
                    </th>

                    <th style={styles.th}>
                      Shift
                    </th>

                    <th style={styles.th}>
                      Hours
                    </th>

                    <th style={styles.th}>
                      Attendance
                    </th>

                    <th style={styles.th}>
                      Feedback
                    </th>

                    <th style={styles.th}>
                      Question Bank
                    </th>

                    <th style={styles.th}>
                      Handed Off To
                    </th>

                    <th style={styles.th}>
                      Comments
                    </th>

                    <th style={styles.th}>
                      Status
                    </th>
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
                        {duty.assigned_to_name ||
                          duty.assigned_to_student_name ||
                          "—"}

                        <div style={styles.smallText}>
                          {duty.assigned_to_roll_number ||
                            ""}
                        </div>

                        {duty.co_assignees && (
                          <div style={styles.smallText}>
                            With: {duty.co_assignees}
                          </div>
                        )}
                      </td>

                      <td style={styles.td}>
                        {dutyTypeLabel(duty)}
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
                          value={
                            duty.attendance_submitted
                          }
                        />
                      </td>

                      <td style={styles.td}>
                        <BooleanBadge
                          value={
                            duty.feedback_submitted
                          }
                        />
                      </td>

                      <td style={styles.td}>
                        <BooleanBadge
                          value={
                            duty.question_bank_shared
                          }
                        />
                      </td>

                      <td style={styles.td}>
                        {duty.handed_off_to_name ||
                          duty.handed_off_to_student_name ||
                          "—"}
                      </td>

                      <td
                        style={{
                          ...styles.td,
                          maxWidth: "220px",
                        }}
                      >
                        {duty.comments || "—"}
                      </td>

                      <td style={styles.td}>
                        <StatusBadge
                          status={duty.status}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
            </>
          )}
        </main>
      </div>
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

function CalendarLogo() {
  return (
    <svg
      viewBox="0 0 32 32"
      width="21"
      height="21"
      aria-hidden="true"
    >
      <rect
        x="4"
        y="7"
        width="24"
        height="21"
        rx="2"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
      />
      <path
        d="M4 13h24M10 4v6M22 4v6"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M10 18h.01M16 18h.01M22 18h.01M10 23h.01M16 23h.01M22 23h.01"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function formatDate(value) {
  if (!value) return "—";

  const dateString = String(value).split("T")[0];
  const parts = dateString.split("-");

  if (parts.length !== 3) {
    return value;
  }

  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function toIsoDate(value) {
  const match = String(value).match(
    /^(\d{2})\/(\d{2})\/(\d{4})$/
  );

  if (!match) return null;

  const [, day, month, year] = match;
  const date = new Date(
    Number(year),
    Number(month) - 1,
    Number(day)
  );

  if (
    date.getFullYear() !== Number(year) ||
    date.getMonth() !== Number(month) - 1 ||
    date.getDate() !== Number(day)
  ) {
    return null;
  }

  return `${year}-${month}-${day}`;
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
    maxWidth: "1380px",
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

  layout: { display: "flex", flexDirection: "column", gap: "18px" },

  sidebar: { display: "flex", flexDirection: "row", flexWrap: "wrap", gap: "4px", background: "#ffffff", border: "1px solid #e4e8e3", borderRadius: "12px", padding: "6px", alignItems: "center" },

  sidebarTitle: { display: "none" },

  sideButton: { display: "flex", gap: "8px", alignItems: "center", padding: "8px 14px", border: "none", borderRadius: "8px", background: "transparent", color: "#4b5650", fontSize: "14px", fontWeight: "500", cursor: "pointer" },

  sideButtonActive: { display: "flex", gap: "8px", alignItems: "center", padding: "8px 14px", border: "none", borderRadius: "8px", background: "#e8f4ee", color: "#047857", fontSize: "14px", fontWeight: "600", cursor: "pointer" },

  sideCount: {
    fontSize: "12px",
    fontWeight: "700",
    opacity: 0.7,
  },

  content: {
    flex: "1 1 640px",
    minWidth: 0,
  },

  formSectionTitle: {
    color: "#12806b",
    fontSize: "12px",
    fontWeight: "800",
    letterSpacing: "1.4px",
    textTransform: "uppercase",
    margin: "6px 0 14px",
  },

  assignToolbar: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: "14px",
    marginBottom: "12px",
  },

  assignSummary: {
    color: "#4b5650",
    fontSize: "13px",
    fontWeight: "650",
  },

  linkButton: {
    background: "none",
    border: "none",
    color: "#a54b40",
    fontSize: "13px",
    fontWeight: "700",
    cursor: "pointer",
    padding: 0,
  },

  memberList: {
    border: "1px solid #d8dfda",
    borderRadius: "14px",
    maxHeight: "380px",
    overflowY: "auto",
    marginBottom: "22px",
    background: "#ffffff",
  },

  memberRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "16px",
    padding: "12px 16px",
    borderBottom: "1px solid #eef1ee",
  },

  memberRowActive: {
    background: "#eef7f3",
  },

  successBanner: {
    background: "#e5f4ee",
    border: "1px solid #bfe3d4",
    color: "#14745f",
    borderRadius: "12px",
    padding: "14px 18px",
    marginBottom: "22px",
    fontSize: "14px",
    fontWeight: "650",
  },

  statCard: {
    background: "#ffffff",
    border: "1px solid #dfe5df",
    borderRadius: "18px",
    padding: "24px",
    boxShadow:
      "0 4px 18px rgba(28, 43, 34, 0.04)",
  },
  statsGrid: {
    display: "grid",
    gridTemplateColumns:
      "repeat(auto-fit, minmax(190px, 1fr))",
    gap: "16px",
    marginBottom: "22px",
  },
  hero: { display: "none" },
  eyebrow: { display: "none" },
  heroTitle: { margin: 0, fontSize: "24px", fontWeight: "600", color: "#14201a" },
  heroSubtitle: { marginTop: "6px", marginBottom: 0, color: "#66726b", fontSize: "14px" },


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

  formGrid: {
    display: "grid",
    gridTemplateColumns:
      "repeat(auto-fit, minmax(240px, 1fr))",
    gap: "18px",
    marginBottom: "10px",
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

  dateInputWrapper: {
    position: "relative",
  },

  dateTextInput: {
    width: "100%",
    padding: "12px 48px 12px 13px",
    border: "1px solid #d8dfda",
    borderRadius: "10px",
    background: "#ffffff",
    color: "#17201b",
    outline: "none",
    boxSizing: "border-box",
  },

  calendarButton: {
    position: "absolute",
    top: "50%",
    right: "8px",
    transform: "translateY(-50%)",
    width: "34px",
    height: "34px",
    border: "none",
    borderRadius: "8px",
    background: "#f1f5f2",
    color: "#17201b",
    fontFamily: "Arial, sans-serif",
    fontSize: "20px",
    fontWeight: "700",
    lineHeight: 1,
    cursor: "pointer",
    zIndex: 1,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 0,
  },

  calendarPicker: {
    position: "absolute",
    top: "50%",
    right: "18px",
    width: "1px",
    height: "1px",
    opacity: 0,
    pointerEvents: "none",
  },

  formNote: {
    background: "#f5f8f5",
    border: "1px solid #e1e7e2",
    borderRadius: "10px",
    padding: "13px 15px",
    color: "#707a74",
    fontSize: "13px",
    lineHeight: "1.5",
    marginBottom: "20px",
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

  tableWrapper: {
    overflowX: "auto",
    border: "1px solid #e5eae6",
    borderRadius: "14px",
  },

  table: {
    width: "100%",
    borderCollapse: "collapse",
    minWidth: "900px",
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

  emptyState: {
    padding: "35px",
    textAlign: "center",
    border: "1px dashed #cbd5cf",
    borderRadius: "14px",
    color: "#707a74",
    fontSize: "14px",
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

  mutedText: {
    color: "#707a74",
    fontSize: "15px",
    lineHeight: "1.6",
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
};