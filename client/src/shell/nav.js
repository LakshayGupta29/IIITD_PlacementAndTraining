import { ADMIN_ROLES } from '../placement/session.js';

// One navigation model for the whole app. Each group lists links the role may see.
const P = '/placement';

export function navFor(role) {
  const groups = [];
  const isAdmin = ADMIN_ROLES.includes(role);
  const isStudentLike = ['student', 'placecom', 'scp'].includes(role);

  if (isStudentLike) {
    groups.push({
      label: 'Placements',
      items: [
        { to: '/dashboard', label: 'Dashboard', icon: 'grid', end: true },
        { to: '/details', label: 'My details', icon: 'user' },
        { to: `${P}/jobs`, label: 'Jobs', icon: 'briefcase' },
        { to: `${P}/applications`, label: 'My applications', icon: 'file' },
        { to: `${P}/resumes`, label: 'Resumes', icon: 'doc' },
        { to: `${P}/offers`, label: 'Offers', icon: 'gift' },
        { to: `${P}/attend`, label: 'Mark attendance', icon: 'check' },
        { to: `${P}/penalties`, label: 'Penalties', icon: 'shield' },
      ],
    });
  }
  if (role === 'placecom' || role === 'scp') {
    const items = [
      { to: '/placecom', label: 'My duties', icon: 'clipboard' },
      { to: `${P}/rounds`, label: 'Live rounds', icon: 'qr' },
    ];
    if (role === 'scp') items.unshift({ to: '/scp', label: 'Duty management', icon: 'users' });
    groups.push({ label: role === 'scp' ? 'Coordination' : 'Committee', items });
  }
  if (isAdmin) {
    groups.push({
      label: 'Placement',
      items: [
        { to: `${P}/admin`, label: 'Overview', icon: 'grid', end: true },
        { to: `${P}/admin/cycles`, label: 'Cycles', icon: 'toggle' },
        { to: `${P}/admin/jobs`, label: 'Jobs', icon: 'briefcase' },
        { to: `${P}/rounds`, label: 'Live rounds', icon: 'qr' },
        { to: `${P}/admin/offers`, label: 'Offers', icon: 'gift' },
        { to: `${P}/admin/statistics`, label: 'Statistics', icon: 'chart' },
        { to: `${P}/admin/penalties`, label: 'Penalties', icon: 'shield' },
        { to: `${P}/admin/audit`, label: 'Audit log', icon: 'list' },
      ],
    });
    groups.push({
      label: 'People',
      items: [
        { to: '/admin/directory', label: 'Student directory', icon: 'users' },
        { to: `${P}/admin/students`, label: 'Active / inactive', icon: 'toggle' },
        { to: `${P}/admin/cgpa`, label: 'Update CGPA', icon: 'upload' },
        { to: '/admin/import', label: 'Bulk import', icon: 'upload' },
        { to: '/admin/register', label: 'Register student', icon: 'plus' },
      ].concat(role === 'admin' ? [{ to: '/admin/roles', label: 'Roles', icon: 'shield' }] : []),
    });
  }
  if (role === 'super_admin') {
    groups.push({ label: 'System', items: [{ to: '/super-admin', label: 'Administrators', icon: 'shield' }] });
  }
  return groups;
}

export const homeFor = (role) =>
  role === 'super_admin' ? '/super-admin' : ADMIN_ROLES.includes(role) ? `${P}/admin` : '/dashboard';

export const ROLE_LABEL = { student: 'Student', placecom: 'PlaceCom', scp: 'SCP', admin: 'Admin', super_admin: 'Super admin' };
