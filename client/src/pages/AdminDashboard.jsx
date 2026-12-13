import { useState } from "react";
import BulkStudentImport from "../components/BulkStudentImport";
import StudentDirectory from "../components/StudentDirectory";
import StudentRegistration from "../components/StudentRegistration";
import StudentRoleManagement from "../components/StudentRoleManagement";
import LogoutButton from "../components/LogoutButton";

const sections = [
  ["home", "Home"],
  ["students", "Students"],
  ["import", "Import students"],
  ["register", "Register student"],
  ["roles", "Roles"],
];

export default function AdminDashboard() {
  const [open, setOpen] = useState(true);
  const [section, setSection] = useState("home");

  return (
    <div className="min-h-screen bg-[#f5f7f3]">
      <aside className={`${open ? "w-64" : "w-20"} fixed inset-y-0 left-0 z-10 border-r border-gray-200 bg-white p-4 transition-all`}>
        <div className="flex items-center justify-between">
          {open && <p className="text-sm font-bold uppercase tracking-[0.08em] text-emerald-700">Training &amp; Placement @ IIITD</p>}
          <button onClick={() => setOpen(!open)} className="rounded-lg border border-gray-200 px-3 py-2 text-gray-600">{open ? "←" : "→"}</button>
        </div>
        <nav className="mt-10 space-y-2">
          {sections.map(([id, label]) => (
            <button key={id} onClick={() => setSection(id)} className={`w-full rounded-xl px-4 py-3 text-left text-sm font-semibold ${section === id ? "bg-[#172018] text-white" : "text-gray-600 hover:bg-gray-100"}`}>
              {open ? label : label.charAt(0)}
            </button>
          ))}
        </nav>
        <div className="absolute bottom-6 left-4 right-4">{open && <LogoutButton />}</div>
      </aside>

      <div className={`${open ? "ml-64" : "ml-20"} min-h-screen transition-all`}>
        <header className="border-b border-gray-200 bg-white px-8 py-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-700">Placement administration</p>
              <h1 className="mt-1 text-2xl font-bold text-[#172018]">{sections.find(([id]) => id === section)?.[1]}</h1>
            </div>
            {!open && <LogoutButton />}
          </div>
        </header>

        <main className="mx-auto max-w-7xl space-y-8 px-8 py-10">
          {section === "home" && (
            <section className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
              <p className="text-gray-500">Dashboard statistics will appear here.</p>
            </section>
          )}
          {section === "students" && <StudentDirectory />}
          {section === "import" && <BulkStudentImport />}
          {section === "register" && <StudentRegistration />}
          {section === "roles" && <StudentRoleManagement />}
        </main>
      </div>
    </div>
  );
}
