import { useState } from "react";
import { BRANCHES_BY_PROGRAM } from "../placement/branches.js";
import Select from './Select.jsx';

import { API_URL } from '../apiConfig.js';

const initialForm = {
  roll_number: "", name: "", email: "", batch: "", program: "BTech",
  branch: "CSE", cgpa: "", backlogs: "0", eligible_for_placement: true,
  tenth_percent: "", twelfth_percent: "", btech_cgpa: "", is_disabled: false, eligible_6m_intern: false,
};

export default function StudentRegistration() {
  const [form, setForm] = useState(initialForm);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const submit = async (event) => {
    event.preventDefault();
    setMessage("");
    setError("");

    try {
      const response = await fetch(`${API_URL}/admin/students/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
        },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) {
        const details = data.data?.errors?.[0]?.errors?.join(", ");
        throw new Error(details || data.message || "Student registration failed");
      }
      if (data.data?.students?.[0]?.invitation_sent) {
        setMessage("Student registered. The mail server accepted the invitation.");
      } else {
        setError("Student registered, but the invitation email was not confirmed. Contact the administrator before trying again.");
      }
      setForm(initialForm);
    } catch (registrationError) {
      setError(registrationError.message);
    }
  };

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-700">Individual registration</p>
      <h2 className="mt-2 text-2xl font-bold text-[#172018]">Register one student</h2>
      <p className="mt-2 text-gray-500">The student receives a temporary password at the supplied email.</p>
      {message && <p className="mt-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</p>}
      {error && <p className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <form onSubmit={submit} className="mt-6 grid gap-4 md:grid-cols-2">
        {[
          ["roll_number", "Roll number"], ["name", "Name"], ["email", "Email"],
          ["batch", "Batch"], ["cgpa", "CGPA"], ["backlogs", "Backlogs"],
        ].map(([field, label]) => (
          <label key={field} className="text-sm font-medium text-gray-700">
            {label}
            <input
              required={["roll_number", "name", "email", "batch", "cgpa"].includes(field)}
              type={["batch", "cgpa", "backlogs"].includes(field) ? "number" : "text"}
              value={form[field]}
              onChange={(event) => update(field, event.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
            />
          </label>
        ))}
        <label className="text-sm font-medium text-gray-700">Program
          <Select value={form.program} onChange={(e) => setForm((c) => ({ ...c, program: e.target.value, branch: BRANCHES_BY_PROGRAM[e.target.value][0] }))} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"><option>BTech</option><option>MTech</option></Select>
        </label>
        <label className="text-sm font-medium text-gray-700">Branch
          <Select value={form.branch} onChange={(e) => update("branch", e.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2">{(BRANCHES_BY_PROGRAM[form.program] || []).map((b) => <option key={b}>{b}</option>)}</Select>
        </label>
        <label className="text-sm font-medium text-gray-700">Placement eligibility
          <Select value={String(form.eligible_for_placement)} onChange={(e) => update("eligible_for_placement", e.target.value === "true")} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"><option value="true">Eligible</option><option value="false">Not eligible</option></Select>
        </label>
        {form.program === "BTech" ? (
          <>
            {[["tenth_percent", "10th marks (%)"], ["twelfth_percent", "12th marks (%)"]].map(([field, label]) => (
              <label key={field} className="text-sm font-medium text-gray-700">{label}
                <input type="number" step="0.01" min="0" max="100" value={form[field]} onChange={(e) => update(field, e.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
              </label>
            ))}
          </>
        ) : (
          <label className="text-sm font-medium text-gray-700">B.Tech CGPA
            <input type="number" step="0.01" min="0" max="10" value={form.btech_cgpa} onChange={(e) => update("btech_cgpa", e.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
          </label>
        )}
        <label className="text-sm font-medium text-gray-700">Specially abled (PwD)
          <Select value={String(form.is_disabled)} onChange={(e) => update("is_disabled", e.target.value === "true")} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"><option value="false">No</option><option value="true">Yes</option></Select>
        </label>
        <label className="text-sm font-medium text-gray-700">Eligible for 6-month internship
          <Select value={String(form.eligible_6m_intern)} onChange={(e) => update("eligible_6m_intern", e.target.value === "true")} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"><option value="false">No</option><option value="true">Yes</option></Select>
        </label>
        <div className="md:col-span-2">
          <button className="rounded-xl bg-[#172018] px-5 py-3 font-semibold text-white">Register student</button>
        </div>
      </form>
    </section>
  );
}
