import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../placement/api.js';
import { fmt } from '../placement/util.js';

const BELL = 'M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0';

// The in-app bell: same messages as the emails, shown whether or not email is set up.
export default function NotificationBell() {
  const [data, setData] = useState({ unread: 0, items: [] });
  const [open, setOpen] = useState(false);
  const box = useRef(null);

  const load = useCallback(async () => {
    try { setData(await api.get('/notifications')); } catch { /* signed out or offline: keep what we have */ }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 60_000);
    const onFocus = () => load();
    window.addEventListener('focus', onFocus);
    return () => { clearInterval(t); window.removeEventListener('focus', onFocus); };
  }, [load]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown); document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const markRead = async (n) => {
    if (n.read) return;
    setData((d) => ({ unread: Math.max(0, d.unread - 1), items: d.items.map((x) => (x.id === n.id ? { ...x, read: true } : x)) }));
    try { await api.post(`/notifications/${n.id}/read`); } catch { load(); }
  };
  const readAll = async () => {
    setData((d) => ({ unread: 0, items: d.items.map((x) => ({ ...x, read: true })) }));
    try { await api.post('/notifications/read-all'); } catch { load(); }
  };

  return (
    <div className="bell" ref={box}>
      <button className="bell-btn" aria-label={`Notifications${data.unread ? `, ${data.unread} unread` : ''}`} aria-expanded={open}
        onClick={() => { setOpen(!open); if (!open) load(); }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={BELL} /></svg>
        {data.unread > 0 && <span className="bell-count">{data.unread > 9 ? '9+' : data.unread}</span>}
      </button>
      {open && (
        <div className="bell-panel" role="dialog" aria-label="Notifications">
          <div className="bell-head">
            <b>Notifications</b>
            {data.unread > 0 && <button className="linklike" onClick={readAll}>Mark all read</button>}
          </div>
          {data.items.length === 0 ? <p className="muted small" style={{ padding: 16, margin: 0 }}>Nothing yet. Updates about jobs, rounds, shortlists and offers will show up here.</p> : (
            <ul className="bell-list">
              {data.items.map((n) => (
                <li key={n.id} className={n.read ? '' : 'unread'} onClick={() => markRead(n)}>
                  <div className="bell-subject">{!n.read && <span className="dot" aria-hidden="true" />}{n.subject}</div>
                  <div className="bell-body">{n.body}</div>
                  <div className="muted small">{fmt(n.createdAt)}</div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
