import { useEffect, useState } from "react";
import Select from './Select.jsx';

import { API_URL } from '../apiConfig.js';

export default function StudentRoleManagement() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  const fetchStudents = async () => {
    try {
      setLoading(true);
      setError("");

      const token =
        localStorage.getItem("token");

      const response = await fetch(
        `${API_URL}/admin/students`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Failed to fetch students"
        );
      }

      setStudents(data.data || []);
    } catch (error) {
      console.error(error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  const updateRole = async (id, role) => {
    try {
      setUpdatingId(id);
      setError("");
      setMessage("");

      const token =
        localStorage.getItem("token");

      const response = await fetch(
        `${API_URL}/admin/students/${id}/role`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            role,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Failed to update role"
        );
      }

      setStudents((current) =>
        current.map((student) =>
          student.id === id
            ? {
                ...student,
                role,
              }
            : student
        )
      );

      setMessage(
        `${data.data.email} is now ${role}.`
      );
    } catch (error) {
      console.error(error);
      setError(error.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const getRoleLabel = (role) => {
    if (role === "placecom") {
      return "PlaceCom";
    }

    if (role === "scp") {
      return "SCP";
    }

    return "Student";
  };

  const q = query.trim().toLowerCase();
  const visible = students.filter(
    (student) =>
      (roleFilter === "all" || student.role === roleFilter) &&
      (!q ||
        [student.email, student.name, student.roll_number]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(q)))
  );

  if (loading) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
        <p className="text-gray-500">
          Loading students...
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-700">
          Role Management
        </p>

        <h2
          className="mt-2 text-2xl font-bold text-[#172018]"
          style={{
            fontFamily:
              "Space Grotesk, sans-serif",
          }}
        >
          Manage Student Roles
        </h2>

        <p className="mt-2 text-gray-500">
          Assign students to the Placement Committee
          or SCP.
        </p>
      </div>

      {error && (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {message && (
        <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          {message}
        </div>
      )}

      <div className="mt-6 flex flex-wrap gap-3">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by email, name or roll number"
          className="min-w-[16rem] flex-1 rounded-xl border border-gray-300 px-4 py-2 text-sm outline-none focus:border-emerald-600"
        />
        <Select
          value={roleFilter}
          onChange={(event) => setRoleFilter(event.target.value)}
          className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 outline-none focus:border-emerald-600"
        >
          <option value="all">All roles</option>
          <option value="student">Student</option>
          <option value="placecom">PlaceCom</option>
          <option value="scp">SCP</option>
        </Select>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-gray-200 text-left">
              <th className="px-4 py-4 text-sm font-semibold text-gray-500">
                Email
              </th>

              <th className="px-4 py-4 text-sm font-semibold text-gray-500">
                Account
              </th>

              <th className="px-4 py-4 text-sm font-semibold text-gray-500">
                Current Role
              </th>

              <th className="px-4 py-4 text-sm font-semibold text-gray-500">
                Assign Role
              </th>
            </tr>
          </thead>

          <tbody>
            {visible.map((student) => (
              <tr
                key={student.id}
                className="border-b border-gray-100"
              >
                <td className="px-4 py-5">
                  <p className="font-medium text-[#172018]">
                    {student.email}
                  </p>
                </td>

                <td className="px-4 py-5 text-sm">
                  {student.role !== "student" || student.activated_at ? (
                    <span className="font-medium text-emerald-700">
                      {student.role === "student" ? "Activated" : "Active"}
                    </span>
                  ) : (
                    <span className="font-medium text-amber-700">
                      Pending activation
                    </span>
                  )}
                </td>

                <td className="px-4 py-5">
                  <span className="rounded-full bg-gray-100 px-3 py-1 text-sm font-medium text-gray-700">
                    {getRoleLabel(student.role)}
                  </span>
                </td>

                <td className="px-4 py-5">
                  <Select
                    value={student.role}
                    disabled={
                      updatingId === student.id
                    }
                    onChange={(event) =>
                      updateRole(
                        student.id,
                        event.target.value
                      )
                    }
                    className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 outline-none focus:border-emerald-600"
                  >
                    <option value="student">
                      Student
                    </option>

                    <option value="placecom">
                      PlaceCom
                    </option>

                    <option value="scp">
                      SCP
                    </option>
                  </Select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {visible.length === 0 && (
          <div className="py-10 text-center text-gray-500">
            No students found.
          </div>
        )}
      </div>
    </div>
  );
}