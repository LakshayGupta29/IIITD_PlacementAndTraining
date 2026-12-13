import { Navigate, Route, Routes } from 'react-router-dom';
import { ADMIN_ROLES, STAFF_ROLES, STUDENT_ROLES, useAuth } from './session.js';
import { homeFor } from '../shell/nav.js';
import { Jobs, Applications, Resumes, MyOffers, Attend } from './pages/student.jsx';
import { Dashboard, Students, AdminJobs, JobForm, JobDetail, AdminOffers, Audit } from './pages/admin.jsx';
import { RoundsList, RoundDetail, QrScreen } from './pages/rounds.jsx';
import { MyPenalties, AdminPenalties } from './pages/penalties.jsx';
import UpdateCgpa from './pages/cgpa.jsx';
import { Cycles } from './pages/cycles.jsx';
import { Statistics } from './pages/statistics.jsx';

// Routes are declared with the roles allowed to see them; anything else bounces to the role's home.
function Only({ roles, children }) {
  const { user } = useAuth();
  return roles.includes(user?.role) ? children : <Navigate to={homeFor(user?.role)} replace />;
}

// Rendered inside the app shell (sidebar and top bar come from AppShell).
export default function PlacementApp() {
  const S = STUDENT_ROLES, A = ADMIN_ROLES, STAFF = STAFF_ROLES;
  const guard = (roles, el) => <Only roles={roles}>{el}</Only>;
  return (
    <Routes>
      <Route path="/" element={<Navigate to="jobs" replace />} />
      <Route path="jobs" element={guard(S, <Jobs />)} />
      <Route path="applications" element={guard(S, <Applications />)} />
      <Route path="resumes" element={guard(S, <Resumes />)} />
      <Route path="offers" element={guard(S, <MyOffers />)} />
      <Route path="attend" element={guard(S, <Attend />)} />
      <Route path="penalties" element={guard(S, <MyPenalties />)} />

      <Route path="admin" element={guard(A, <Dashboard />)} />
      <Route path="admin/students" element={guard(A, <Students />)} />
      <Route path="admin/jobs" element={guard(A, <AdminJobs />)} />
      <Route path="admin/jobs/new" element={guard(A, <JobForm />)} />
      <Route path="admin/jobs/:id/edit" element={guard(A, <JobForm />)} />
      <Route path="admin/jobs/:id" element={guard(A, <JobDetail />)} />
      <Route path="admin/offers" element={guard(A, <AdminOffers />)} />
      <Route path="admin/audit" element={guard(A, <Audit />)} />
      <Route path="admin/penalties" element={guard(A, <AdminPenalties />)} />
      <Route path="admin/cycles" element={guard(A, <Cycles />)} />
      <Route path="admin/statistics" element={guard(A, <Statistics />)} />
      <Route path="admin/cgpa" element={guard(A, <UpdateCgpa />)} />

      <Route path="rounds" element={guard(STAFF, <RoundsList />)} />
      <Route path="rounds/:id" element={guard(STAFF, <RoundDetail />)} />
      <Route path="qr/:sessionId" element={guard(STAFF, <QrScreen />)} />
      <Route path="*" element={<Navigate to="jobs" replace />} />
    </Routes>
  );
}
