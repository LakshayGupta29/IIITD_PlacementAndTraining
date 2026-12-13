import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { getUser } from '../placement/session.js';
import { navFor, ROLE_LABEL } from './nav.js';
import NotificationBell from './NotificationBell.jsx';
import './shell.css';
import { DialogHost } from './dialogs.jsx';
import { CycleProvider, useCycle } from '../placement/cycle.jsx';
import { ADMIN_ROLES } from '../placement/session.js';
import Select from '../components/Select.jsx';

const PATHS = {
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8',
  briefcase: 'M3 8h18v11H3zM8 8V5h8v3M3 13h18',
  file: 'M7 3h7l4 4v14H7zM14 3v4h4M10 13h5M10 17h5',
  doc: 'M6 3h9l3 3v15H6zM9 10h6M9 14h6M9 18h4',
  gift: 'M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-2-4-6-3-5 0M12 7c2-4 6-3 5 0',
  check: 'M5 12l4 4 10-10',
  clipboard: 'M9 4h6v3H9zM7 5H5v16h14V5h-2M9 12h6M9 16h4',
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h3v3h-3zM19 14v6M14 20h3',
  users: 'M16 20v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M21 20v-1a4 4 0 0 0-3-3.9M16 4.1a3.5 3.5 0 0 1 0 6.8',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  chart: 'M4 20V11M10 20V4M16 20v-7M22 20H2',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  toggle: 'M7 8h10a4 4 0 0 1 0 8H7A4 4 0 0 1 7 8zM8 12h.01',
  upload: 'M12 16V4M7 9l5-5 5 5M4 20h16',
  plus: 'M12 5v14M5 12h14',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  menu: 'M4 7h16M4 12h16M4 17h16',
  logout: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10',
};

export const Icon = ({ name, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={PATHS[name] || PATHS.grid} />
  </svg>
);

function CyclePicker() {
  const { cycles, unassigned, selected, setSelected, ready, failed, reload } = useCycle();
  const nav = useNavigate();
  if (!ready) return null;
  // Only say "create" when the list loaded fine and is really empty.
  if (failed && !cycles.length) {
    return (
      <div className="sb-cycle">
        <label>Cycle</label>
        <button type="button" className="sm" onClick={reload}>Could not load cycles. Retry</button>
      </div>
    );
  }
  if (!cycles.length) {
    return (
      <div className="sb-cycle">
        <label>Cycle</label>
        <button type="button" className="sm" onClick={() => nav('/placement/admin/cycles')}>Create your first cycle</button>
      </div>
    );
  }
  return (
    <div className="sb-cycle">
      <label htmlFor="cycle-pick">Cycle</label>
      <Select id="cycle-pick" value={selected || ''} onChange={(e) => setSelected(e.target.value)}>
        {cycles.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        {unassigned > 0 && <option value="none">Unassigned (older jobs)</option>}
      </Select>
    </div>
  );
}

export default function AppShell() {
  const user = getUser();
  return (
    <CycleProvider enabled={ADMIN_ROLES.includes(user?.role)}>
      <Shell />
    </CycleProvider>
  );
}

function Shell() {
  const user = getUser();
  const nav = useNavigate();
  const loc = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [loc.pathname]);

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    nav('/login', { replace: true });
  };
  const name = user?.name || user?.email || '';
  const initial = (name[0] || '?').toUpperCase();

  return (
    <div className="app">
      <header className="mobilebar">
        <button className="iconbtn" aria-label="Open menu" onClick={() => setOpen(true)}><Icon name="menu" /></button>
        <span className="wordmark">Training &amp; Placement @ IIITD</span>
        <span />
      </header>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <aside className={`sidebar${open ? ' open' : ''}`}>
        <div className="sb-brand"><span className="wordmark">Training &amp; Placement @ IIITD</span><span className="sb-sub">Placement portal</span></div>
        {ADMIN_ROLES.includes(user?.role) && <CyclePicker />}
        <nav className="sb-nav">
          {navFor(user?.role).map((g) => (
            <div className="sb-group" key={g.label}>
              <div className="sb-label">{g.label}</div>
              {g.items.map((it) => (
                <NavLink key={it.to} to={it.to} end={it.end} className={({ isActive }) => `sb-link${isActive ? ' active' : ''}`}>
                  <Icon name={it.icon} /><span>{it.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sb-user">
          <div className="avatar">{initial}</div>
          <div className="who">
            <div className="who-name" title={name}>{name}</div>
            <div className="who-role">{ROLE_LABEL[user?.role] || user?.role}</div>
          </div>
          <button className="iconbtn" onClick={logout} title="Sign out" aria-label="Sign out"><Icon name="logout" /></button>
        </div>
      </aside>
      {user && !['admin', 'super_admin'].includes(user.role) && <NotificationBell />}
      <main className="content"><div className="content-in"><Outlet /></div></main>
      <DialogHost />
    </div>
  );
}
