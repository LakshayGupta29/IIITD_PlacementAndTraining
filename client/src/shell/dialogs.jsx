import { useEffect, useRef, useState } from 'react';

// In-app replacements for window.confirm / prompt / alert.
// askConfirm(message, opts) -> Promise<boolean>
// askText(message, opts)    -> Promise<string | null>   (null = cancelled)
// tell(message, opts)       -> Promise<void>
// <DialogHost /> must be mounted once (it lives in AppShell).
let push = null;
const open = (d) => new Promise((resolve) => {
  if (!push) { resolve(d.kind === 'confirm' ? false : null); return; }
  push({ ...d, resolve });
});

export const askConfirm = (message, opts = {}) => open({ kind: 'confirm', message, ...opts });
export const askText = (message, opts = {}) => open({ kind: 'text', message, ...opts });
export const tell = (message, opts = {}) => open({ kind: 'alert', message, ...opts });

export function DialogHost() {
  const [queue, setQueue] = useState([]);
  const [text, setText] = useState('');
  const cur = queue[0];
  const inputRef = useRef(null);

  useEffect(() => { push = (d) => setQueue((q) => [...q, d]); return () => { push = null; }; }, []);
  useEffect(() => { setText(cur?.defaultValue || ''); }, [cur]);
  useEffect(() => { if (cur?.kind === 'text') inputRef.current?.focus(); }, [cur]);

  const finish = (value) => { cur.resolve(value); setQueue((q) => q.slice(1)); };
  const cancel = () => finish(cur.kind === 'confirm' ? false : cur.kind === 'alert' ? undefined : null);
  const ok = () => finish(cur.kind === 'confirm' ? true : cur.kind === 'alert' ? undefined : text.trim());

  useEffect(() => {
    if (!cur) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') cancel(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!cur) return null;
  const needsText = cur.kind === 'text' && cur.required && !text.trim();
  const title = cur.title || (cur.kind === 'alert' ? 'Notice' : cur.kind === 'text' ? 'Enter details' : 'Please confirm');
  return (
    <div className="modal-back" role="dialog" aria-modal="true" aria-label={title} style={{ zIndex: 100 }}
      onMouseDown={(e) => e.target === e.currentTarget && cancel()}>
      <div className="modal">
        <h2 style={{ margin: '0 0 8px' }}>{title}</h2>
        <p style={{ margin: '0 0 14px', whiteSpace: 'pre-line' }}>{cur.message}</p>
        {cur.kind === 'text' && (
          <div className="field">
            <input ref={inputRef} value={text} placeholder={cur.placeholder} onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !needsText && ok()} />
          </div>
        )}
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          {cur.kind !== 'alert' && <button onClick={cancel}>Cancel</button>}
          <button className={cur.danger ? 'primary danger-solid' : 'primary'} disabled={needsText} onClick={ok} autoFocus={cur.kind !== 'text'}>
            {cur.confirmLabel || (cur.kind === 'alert' ? 'OK' : 'Continue')}
          </button>
        </div>
      </div>
    </div>
  );
}
