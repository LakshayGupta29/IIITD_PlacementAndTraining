import { useCallback, useEffect, useState } from "react";
import CreateAdmin from "../components/CreateAdmin.jsx";

import { API_URL } from '../apiConfig.js';

export default function SuperAdminDashboard() {
  const [admins, setAdmins] = useState([]);
  const [error, setError] = useState("");

  const loadAdmins = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/admin/admins`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token") || ""}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to load administrators");
      setAdmins(data.data || []);
    } catch (loadError) {
      setError(loadError.message);
    }
  }, []);

  useEffect(() => {
    loadAdmins();
  }, [loadAdmins]);

  return (
    <div>
      <main>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 600, letterSpacing: "-0.01em" }}>
          Manage administrators
        </h1>
        <p className="mt-1 text-sm text-gray-500">Create administrators and review existing administrator accounts.</p>

        {error && <div className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          <CreateAdmin onCreated={loadAdmins} />

          <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-700">Directory</p>
                <h2 className="mt-2 text-2xl font-bold text-[#172018]">Administrators</h2>
              </div>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700">{admins.length}</span>
            </div>

            <div className="mt-6 space-y-3">
              {admins.map((admin) => (
                <div key={admin.id} className="flex items-center justify-between rounded-xl border border-gray-200 px-4 py-4">
                  <div>
                    <p className="font-semibold text-[#172018]">{admin.email}</p>
                    <p className="mt-1 text-xs uppercase tracking-wide text-gray-500">
                      {admin.role === "super_admin" ? "Super admin" : "Admin"}
                    </p>
                  </div>
                  <span className="text-xs text-gray-500">
                    {admin.activated_at ? "Active" : "Pending"}
                  </span>
                </div>
              ))}
              {admins.length === 0 && <p className="rounded-xl border border-dashed border-gray-300 px-4 py-10 text-center text-gray-500">No administrators found.</p>}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
