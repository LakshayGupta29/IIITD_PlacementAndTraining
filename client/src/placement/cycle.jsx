import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { api } from './api.js';
import { Badge } from './ui.jsx';

// The admin's "current cycle". Every cycle-aware admin page reads it from here, and the sidebar dropdown changes it.
// The choice is remembered in this browser only.
const KEY = 'placement.cycle';
const Ctx = createContext({ cycles: [], unassigned: 0, selected: null, current: null, param: '', ready: true, failed: false, setSelected() {}, reload() {} });

const read = () => { try { return localStorage.getItem(KEY) || null; } catch { return null; } };
const write = (v) => { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch { /* storage unavailable */ } };

export function CycleProvider({ enabled, children }) {
  const [data, setData] = useState({ cycles: [], unassignedJobs: 0 });
  const [ready, setReady] = useState(!enabled);
  const [pick, setPick] = useState(read);
  const [failed, setFailed] = useState(false);
  const loc = useLocation();

  const reload = useCallback(async () => {
    if (!enabled) return;
    try { setData(await api.get('/cycles')); setFailed(false); } catch { setFailed(true); }
    setReady(true);
  }, [enabled]);
  // Load on start, then again whenever the admin moves to another page or returns to the tab, so the dropdown
  // never shows an old list (for example right after cycles were created).
  useEffect(() => { reload(); }, [reload, loc.pathname]);
  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === 'visible') reload(); };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', reload);
    return () => { document.removeEventListener('visibilitychange', onVisible); window.removeEventListener('focus', reload); };
  }, [reload]);

  const value = useMemo(() => {
    const cycles = data.cycles || [];
    const unassigned = data.unassignedJobs || 0;
    // Fall back to the first cycle when nothing valid is remembered.
    let selected = pick;
    const valid = selected === 'none' ? unassigned > 0 : cycles.some((c) => c.id === selected);
    if (!valid) selected = cycles[0]?.id || (unassigned > 0 ? 'none' : null);
    if (!cycles.length) selected = null;
    const current = cycles.find((c) => c.id === selected) || null;
    return {
      cycles, unassigned, selected, current, ready, failed,
      param: selected ? `cycle=${selected}` : '',
      setSelected: (v) => { write(v); setPick(v); },
      reload,
    };
  }, [data, pick, ready, failed, reload]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useCycle = () => useContext(Ctx);

// Adds ?cycle=... to an API path.
export const withCycle = (url, param) => (param ? `${url}${url.includes('?') ? '&' : '?'}${param}` : url);

// Small badge showing which cycle an admin page is filtered to.
export function CycleTag() {
  const { current, selected, ready } = useCycle();
  return ready && selected ? <Badge tone="blue">{current ? current.name : 'Unassigned jobs'}</Badge> : null;
}
