import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import Login from "./pages/Login";
import ChangePassword from "./pages/ChangePassword";
import StudentDashboard from "./pages/StudentDashboard";
import StudentDetails from "./pages/StudentDetails";
import PlaceComDashboard from "./pages/PlaceComDashboard";
import SCPDashboard from "./pages/SCPDashboard";
import SuperAdminDashboard from "./pages/SuperAdminDashboard";
import { DirectoryPage, ImportPage, RegisterPage, RolesPage } from "./pages/AdminPeople";

import RoleGuard from "./components/RoleGuard";
import AppShell from "./shell/AppShell";
import PlacementApp from "./placement/PlacementApp";

const ALL = ["student", "placecom", "scp", "admin", "super_admin"];
const ADMINS = ["admin", "super_admin"];
const guard = (roles, el) => <RoleGuard roles={roles}>{el}</RoleGuard>;

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/change-password" element={<ChangePassword />} />

        {/* Everything after sign-in lives in one shell: sidebar, user menu, content. */}
        <Route element={guard(ALL, <AppShell />)}>
          <Route path="/dashboard" element={guard(["student", "placecom", "scp"], <StudentDashboard />)} />
          <Route path="/details" element={guard(["student", "placecom", "scp"], <StudentDetails />)} />
          <Route path="/placecom" element={guard(["placecom", "scp"], <PlaceComDashboard />)} />
          <Route path="/scp" element={guard(["scp"], <SCPDashboard />)} />

          <Route path="/admin" element={<Navigate to="/placement/admin" replace />} />
          <Route path="/admin/directory" element={guard(ADMINS, <DirectoryPage />)} />
          <Route path="/admin/import" element={guard(ADMINS, <ImportPage />)} />
          <Route path="/admin/register" element={guard(ADMINS, <RegisterPage />)} />
          <Route path="/admin/roles" element={guard(["admin"], <RolesPage />)} />
          <Route path="/super-admin" element={guard(["super_admin"], <SuperAdminDashboard />)} />

          <Route path="/placement/*" element={<PlacementApp />} />
        </Route>

        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
