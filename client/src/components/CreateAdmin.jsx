import { useState } from "react";

import { API_URL } from '../apiConfig.js';

export default function CreateAdmin({ onCreated }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    console.log("Create Admin clicked");

    setMessage("");
    setError("");
    setLoading(true);

    try {
      const token = localStorage.getItem("token");

      console.log("Token:", token);
      console.log("Request:", `${API_URL}/admin/create`);

      if (!token) {
        throw new Error("No authentication token found. Please login again.");
      }

      const response = await fetch(`${API_URL}/admin/create`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const text = await response.text();

      console.log("Status:", response.status);
      console.log("Response:", text);

      let data;

      try {
        data = JSON.parse(text);
      } catch {
        throw new Error(
          `Server returned a non-JSON response (${response.status})`
        );
      }

      if (!response.ok) {
        throw new Error(data.message || "Failed to create admin");
      }

      setMessage("Admin account created successfully.");
      setEmail("");
      setPassword("");
      onCreated?.();
    } catch (err) {
      console.error("Create admin error:", err);
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl rounded-2xl border border-gray-200 bg-[#f9faf8] p-6">
      <div>
        <h2
          className="text-xl font-bold text-[#172018]"
          style={{ fontFamily: "Space Grotesk, sans-serif" }}
        >
          Create Admin
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          Create an administrator account for the placement system.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">
            Email
          </label>

          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@example.com"
            required
            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">
            Password
          </label>

          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Create a password"
            required
            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
          />
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
            {error}
          </div>
        )}

        {message && (
          <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {message}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-[#172018] px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Creating..." : "Create Admin"}
        </button>
      </form>
    </div>
  );
}