// Reads the session Anthropod's Login page already stores: localStorage "token" and "user".
export const getUser = () => {
  try { return JSON.parse(localStorage.getItem('user') || 'null'); } catch { return null; }
};

export const useAuth = () => ({ user: getUser() });

export const ADMIN_ROLES = ['admin', 'super_admin'];
export const STAFF_ROLES = ['admin', 'super_admin', 'scp', 'placecom'];
export const STUDENT_ROLES = ['student', 'scp', 'placecom'];

// Where each role's existing Anthropod dashboard lives.
export const DASHBOARD = { student: '/dashboard', placecom: '/placecom', scp: '/scp', admin: '/admin', super_admin: '/super-admin' };
