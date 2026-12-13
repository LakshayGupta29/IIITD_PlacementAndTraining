import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { changePassword } from "../services/auth.service.js";

export default function ChangePassword() {
  const navigate = useNavigate();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await changePassword(newPassword, confirmPassword);
      const user = {
        ...JSON.parse(localStorage.getItem("user") || "{}"),
        ...response.data.user,
      };
      localStorage.setItem("user", JSON.stringify(user));
      navigate("/dashboard", { replace: true });
    } catch (changeError) {
      setError(changeError.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f7f3] flex items-center justify-center px-6">
      <form onSubmit={submit} className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-[0.08em] text-emerald-700">Training &amp; Placement @ IIITD</p>
        <h1 className="mt-3 text-3xl font-bold text-[#172018]">Set your password</h1>
        <p className="mt-3 text-sm text-gray-500">
          Create a password to activate your account.
        </p>
        <div className="mt-6 space-y-4">
          <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="New password" required className="w-full rounded-xl border border-gray-300 px-4 py-3" />
          <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Confirm new password" required className="w-full rounded-xl border border-gray-300 px-4 py-3" />
        </div>
        <p className="mt-3 text-xs text-gray-500">
          Use at least 8 characters with one capital letter, one lowercase
          letter, one number, and one symbol.
        </p>
        {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}
        <button disabled={loading} className="mt-6 w-full rounded-xl bg-[#172018] px-4 py-3 font-semibold text-white disabled:opacity-60">
          {loading ? "Saving..." : "Change password"}
        </button>
      </form>
    </div>
  );
}
