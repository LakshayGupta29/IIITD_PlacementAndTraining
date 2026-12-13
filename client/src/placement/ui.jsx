import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { localToText, textToLocal } from './util.js';

export function useLoad(fn, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const load = useCallback(async () => {
    try {
      const data = await fn();
      setState({ data, error: null, loading: false });
    } catch (e) {
      setState((s) => ({ ...s, error: e.message, loading: false }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => { load(); }, [load]);
  return { ...state, reload: load };
}

export const Loading = ({ state }) =>
  state.loading ? <p className="muted">Loading…</p> : state.error ? <p className="error">{state.error}</p> : null;

export const Badge = ({ tone = 'grey', children }) => <span className={`badge ${tone}`}>{children}</span>;

const TONES = {
  active: 'blue', open: 'green', draft: 'grey', closed: 'grey', done: 'green', pending: 'grey',
  selected: 'green', offered: 'amber', placed: 'green', rejected: 'red', withdrawn: 'grey',
  present: 'green', absent: 'red', shortlisted: 'green', accepted: 'green', declined: 'grey',
  rescinded: 'grey', inactive: 'grey', matched: 'green', ambiguous: 'amber', not_found: 'red',
  not_in_round: 'red', duplicate: 'amber',
};
export const StatusBadge = ({ value }) => <Badge tone={TONES[value] || 'grey'}>{String(value).replace(/_/g, ' ')}</Badge>;

// `back` is the page to fall back to; the button goes to the previous page when there is one.
export function Page({ title, actions, back, children }) {
  const nav = useNavigate();
  const goBack = () => (window.history.state?.idx > 0 ? nav(-1) : nav(back, { replace: true }));
  return (
    <section className="page">
      {back && <div style={{ marginBottom: 8 }}><button type="button" className="sm" onClick={goBack} aria-label="Go back">&larr; Back</button></div>}
      <div className="page-head">
        <h1>{title}</h1>
        <div className="row">{actions}</div>
      </div>
      {children}
    </section>
  );
}

export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async (fn) => {
    setBusy(true);
    setError('');
    try { return await fn(); } catch (e) { setError(e.message); return undefined; } finally { setBusy(false); }
  };
  return { busy, error, run, setError };
}

// A date-and-time box that always reads dd/mm/yyyy hh:mm. `value` is "YYYY-MM-DDTHH:mm" or "".
export function DateTimeField({ value, onChange, required }) {
  const [text, setText] = useState(localToText(value));
  const picker = useRef(null);
  useEffect(() => { setText((t) => (textToLocal(t) === (value || null) || (!value && !t) ? t : localToText(value))); }, [value]);
  const bad = text.trim() !== '' && textToLocal(text) === null;
  const change = (t) => {
    setText(t);
    if (t.trim() === '') onChange('');
    else { const v = textToLocal(t); if (v) onChange(v); }
  };
  return (
    <div style={{ position: 'relative' }}>
      <input value={text} onChange={(e) => change(e.target.value)} placeholder="dd/mm/yyyy hh:mm" required={required} inputMode="numeric"
        style={bad ? { borderColor: 'var(--red)', paddingRight: 38 } : { paddingRight: 38 }} aria-invalid={bad} />
      <button type="button" aria-label="Pick from calendar" onClick={() => picker.current?.showPicker?.()}
        style={{ position: 'absolute', right: 4, top: 4, bottom: 4, padding: '0 8px', border: 0, background: 'transparent' }}>&#128197;</button>
      <input ref={picker} type="datetime-local" tabIndex={-1} aria-hidden="true" value={value || ''}
        onChange={(e) => { setText(localToText(e.target.value)); onChange(e.target.value); }}
        style={{ position: 'absolute', right: 0, bottom: 0, width: 1, height: 1, opacity: 0, pointerEvents: 'none' }} />
      {bad && <div className="error small">Use dd/mm/yyyy hh:mm</div>}
    </div>
  );
}

// A centred confirmation popup. Pass requireText to make the person type it before the button unlocks.
export function ConfirmDialog({ title, children, confirmLabel = 'Confirm', danger, requireText, busy, error, onConfirm, onCancel }) {
  const [typed, setTyped] = useState('');
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);
  const locked = requireText && typed.trim().toLowerCase() !== String(requireText).toLowerCase();
  return (
    <div className="modal-back" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="modal">
        <h2 style={{ margin: '0 0 8px' }}>{title}</h2>
        <div className="muted" style={{ marginBottom: 12 }}>{children}</div>
        {requireText && (
          <div className="field"><label>Type <b>{requireText}</b> to confirm</label><input value={typed} onChange={(e) => setTyped(e.target.value)} autoFocus /></div>
        )}
        {error && <p className="error">{error}</p>}
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button onClick={onCancel}>Cancel</button>
          <button className={danger ? 'primary danger-solid' : 'primary'} disabled={busy || locked} onClick={onConfirm}>{busy ? 'Working…' : confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}

// A dialog that asks for a written note (a withdrawal comment, a reason, an appeal).
export function PromptDialog({ title, children, label = 'Comment', placeholder, minLength = 3, confirmLabel = 'Submit', danger, busy, error, onSubmit, onCancel }) {
  const [text, setText] = useState('');
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);
  return (
    <div className="modal-back" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="modal">
        <h2 style={{ margin: '0 0 8px' }}>{title}</h2>
        {children && <div className="muted" style={{ marginBottom: 12 }}>{children}</div>}
        <div className="field"><label>{label}</label><textarea rows={4} value={text} placeholder={placeholder} onChange={(e) => setText(e.target.value)} autoFocus />
          {text.trim().length < minLength && <div className="muted small" style={{ marginTop: 4 }}>Write at least {minLength} characters to enable “{confirmLabel}” ({minLength - text.trim().length} more needed).</div>}
        </div>
        {error && <p className="error">{error}</p>}
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button onClick={onCancel}>Cancel</button>
          <button className={danger ? 'primary danger-solid' : 'primary'} disabled={busy || text.trim().length < minLength} onClick={() => onSubmit(text.trim())}>{busy ? 'Working…' : confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
