import { useEffect, useState } from "react";
import Select from './Select.jsx';

import { API_URL } from '../apiConfig.js';

const editableFields = [
  ["name", "Name"], ["email", "Email"], ["batch", "Batch"], ["program", "Program"],
  ["branch", "Branch"], ["cgpa", "CGPA"], ["backlogs", "Backlogs"],
  ["eligible_for_placement", "Eligible for placement"],
  ["ineligibility_reason", "Ineligibility reason"],
  ["ineligibility_comment", "Ineligibility comment"],
  ["tenth_percent", "10th marks (%)"], ["twelfth_percent", "12th marks (%)"], ["btech_cgpa", "B.Tech CGPA (M.Tech)"],
  ["is_disabled", "Specially abled (PwD)"], ["eligible_6m_intern", "Eligible for 6-month internship"],
];
const YES_NO_FIELDS = ["eligible_for_placement", "is_disabled", "eligible_6m_intern"];

export default function StudentDirectory() {
  const [students, setStudents] = useState([]);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    if (!selected) return undefined;
    const onKey = (e) => e.key === "Escape" && setSelected(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);
  const [form, setForm] = useState({});
  const [banReason, setBanReason] = useState("");
  const [file, setFile] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [del, setDel] = useState(null); // { impact, typed, busy, err }

  const openDelete = async () => {
    setDel({ impact: null, typed: "", busy: false, err: "" });
    try {
      const data = await request(`/admin/students/${selected.id}/delete-impact`);
      setDel((d) => d && { ...d, impact: data.data });
    } catch (e) {
      setDel((d) => d && { ...d, err: e.message });
    }
  };

  const confirmDelete = async () => {
    setDel((d) => ({ ...d, busy: true, err: "" }));
    try {
      await request(`/admin/students/${selected.id}`, { method: "DELETE" });
      const roll = selected.roll_number;
      setDel(null);
      setSelected(null);
      setMessage(`Student ${roll} deleted.`);
      load();
    } catch (e) {
      setDel((d) => ({ ...d, busy: false, err: e.message }));
    }
  };

  const request = async (path, options = {}) => {
    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
        Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
        ...options.headers,
      },
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Request failed");
    return data;
  };

  const load = async () => {
    try {
      const data = await request(`/admin/students/search?query=${encodeURIComponent(query)}`);
      setStudents(data.data.students || []);
    } catch (loadError) {
      setError(loadError.message);
    }
  };

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [query]);

  const selectStudent = (student) => {
    setDel(null);
    setError("");
    setMessage("");
    setSelected(student);
    setForm({ ...student });
    setBanReason(student.ban_reason || "");
    setMessage("");
    setError("");
  };

  const save = async () => {
    try {
      const fields = Object.fromEntries(
        editableFields
          .map(([field]) => [field, form[field]])
          .filter(([, value]) => value !== undefined && value !== "")
      );
      const data = await request(`/admin/students/${selected.id}`, {
        method: "PATCH",
        body: JSON.stringify(fields),
      });
      setMessage("Student details updated successfully.");
      setSelected(data.data);
      setForm(data.data);
      await load();
    } catch (saveError) {
      setError(saveError.message);
    }
  };

  const toggleBan = async () => {
    try {
      const path = selected.banned
        ? `/admin/students/${selected.id}/unban`
        : `/admin/students/${selected.id}/ban`;
      const data = await request(path, {
        method: "POST",
        body: JSON.stringify({ reason: banReason }),
      });
      setSelected(data.data);
      setForm(data.data);
      setMessage(selected.banned ? "Student unbanned." : "Student banned.");
      await load();
    } catch (banError) {
      setError(banError.message);
    }
  };

  const bulkUpdate = async () => {
    if (!file) return setError("Choose a CSV or Excel (.xlsx) file first.");
    try {
      const body = new FormData();
      body.append("file", file);
      const data = await request("/admin/students/bulk-update", { method: "POST", body });
      setMessage(`${data.updated} student record(s) updated.`);
      setFile(null);
      await load();
    } catch (bulkError) {
      setError(bulkError.message);
    }
  };

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-700">Student directory</p>
          <h2 className="mt-2 text-2xl font-bold text-[#172018]">Search and modify students</h2>
          <p className="mt-2 text-gray-500">CSV or Excel updates require a roll_number column. Include only the fields you want to change.</p>
        </div>
        <div className="flex items-center gap-2">
          <input type="file" accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={(event) => setFile(event.target.files?.[0] || null)} className="max-w-[220px] text-sm" />
          <button onClick={bulkUpdate} className="rounded-xl bg-[#172018] px-4 py-2 text-sm font-semibold text-white">Update from file</button>
        </div>
      </div>

      <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by roll number, name, or email" className="mt-6 w-full rounded-xl border border-gray-300 px-4 py-3" />
      {!selected && error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {!selected && message && <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</p>}

      <div className="mt-6 overflow-x-auto">
        <table className="w-full text-left">
          <thead><tr className="border-b text-sm text-gray-500"><th className="px-3 py-3">Roll number</th><th className="px-3 py-3">Name</th><th className="px-3 py-3">Email</th><th className="px-3 py-3">Status</th><th className="px-3 py-3" /></tr></thead>
          <tbody>
            {students.map((student) => (
              <tr key={student.id} className="border-b border-gray-100">
                <td className="px-3 py-4 font-medium">{student.roll_number}</td>
                <td className="px-3 py-4">{student.name}</td>
                <td className="px-3 py-4">{student.email}</td>
                <td className="px-3 py-4">
                  <span className={student.banned ? "font-semibold text-red-700" : "text-emerald-700"}>{student.banned ? "Banned" : "Active"}</span>
                </td>
                <td className="px-3 py-4 text-right"><button onClick={() => selectStudent(student)} className="rounded-lg border border-gray-300 px-3 py-2 text-sm">Modify</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {students.length === 0 && <p className="py-8 text-center text-gray-500">No students found.</p>}
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 sm:items-center" onMouseDown={(e) => e.target === e.currentTarget && setSelected(null)} role="dialog" aria-modal="true" aria-label={`Modify ${selected.roll_number}`}>
        <div className="my-auto w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl">
          <div className="flex items-start justify-between gap-4">
            <div><h3 className="text-xl font-bold">Modify {selected.roll_number}</h3><p className="mt-0.5 text-sm text-gray-500">{selected.name}</p></div>
            <button onClick={() => setSelected(null)} aria-label="Close" className="rounded-lg px-2 py-1 text-xl leading-none text-gray-400 hover:bg-gray-100 hover:text-gray-700">×</button>
          </div>
          {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          {message && <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</p>}
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {editableFields.map(([field, label]) => (
              <label key={field} className="text-sm font-medium text-gray-700">
                {label}
                {YES_NO_FIELDS.includes(field) ? (
                  <Select value={String(!!Number(form[field] ?? (field === "eligible_for_placement" ? 1 : 0)))} onChange={(e) => setForm({ ...form, [field]: e.target.value === "true" })} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"><option value="true">Yes</option><option value="false">No</option></Select>
                ) : (
                  <input value={form[field] ?? ""} onChange={(e) => setForm({ ...form, [field]: e.target.value })} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
                )}
              </label>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-gray-100 pt-5">
            <button onClick={save} className="rounded-xl bg-[#172018] px-4 py-2 font-semibold text-white">Save changes</button>
            <input value={banReason} onChange={(e) => setBanReason(e.target.value)} placeholder="Reason for ban" className="rounded-xl border border-gray-300 px-3 py-2" />
            <button onClick={toggleBan} className={`rounded-xl px-4 py-2 font-semibold text-white ${selected.banned ? "bg-emerald-700" : "bg-red-700"}`}>{selected.banned ? "Unban student" : "Ban student"}</button>
            <button onClick={openDelete} className="ml-auto rounded-xl border border-red-300 px-4 py-2 font-semibold text-red-700 hover:bg-red-50">Delete student</button>
          </div>
          {del && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
              <p className="font-semibold">Delete {selected.roll_number} permanently?</p>
              {del.impact ? (
                <p className="mt-1">
                  This removes the student's login, profile, {del.impact.applications} application(s), {del.impact.offers} offer(s), {del.impact.resumes} resume(s) and {del.impact.duties} duty assignment(s).
                  {del.impact.acceptedOffers > 0 && <strong> They have {del.impact.acceptedOffers} accepted offer(s).</strong>} This cannot be undone.
                </p>
              ) : !del.err && <p className="mt-1">Checking what will be removed…</p>}
              <label className="mt-3 block">Type <b>{selected.roll_number}</b> to confirm
                <input value={del.typed} onChange={(e) => setDel({ ...del, typed: e.target.value })} className="mt-1 w-full rounded-lg border border-red-300 bg-white px-3 py-2" />
              </label>
              {del.err && <p className="mt-2 text-red-700">{del.err}</p>}
              <div className="mt-3 flex gap-2">
                <button disabled={del.busy || !del.impact || del.typed.trim() !== String(selected.roll_number)} onClick={confirmDelete} className="rounded-lg bg-red-700 px-4 py-2 font-semibold text-white disabled:opacity-40">{del.busy ? "Deleting…" : "Delete student"}</button>
                <button onClick={() => setDel(null)} className="rounded-lg border border-gray-300 bg-white px-4 py-2">Cancel</button>
              </div>
            </div>
          )}
        </div>
        </div>
      )}
    </section>
  );
}
