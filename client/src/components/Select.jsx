import { Children, Fragment, isValidElement, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

// A drop-in replacement for the browser's <select>. It takes the same props (value, onChange, disabled, required,
// className, style, ...) and the same <option> / <optgroup> children, and calls onChange with an event-like
// object ({ target: { value, name } }), so existing code does not change. The list is drawn by the page itself,
// so it looks and behaves the same in every browser.

const text = (node) => Children.toArray(node).map((c) => (typeof c === 'string' || typeof c === 'number' ? String(c) : isValidElement(c) ? text(c.props.children) : '')).join('');

// Flattens <option>, <optgroup> and fragments/arrays into [{ kind: 'group', label } | { kind: 'option', value, label, disabled }].
function readItems(children, out = []) {
  Children.forEach(children, (c) => {
    if (!isValidElement(c)) return;
    if (c.type === 'option') {
      const label = text(c.props.children);
      out.push({ kind: 'option', value: String(c.props.value ?? label), label, disabled: !!c.props.disabled });
    } else if (c.type === 'optgroup') {
      out.push({ kind: 'group', label: c.props.label });
      readItems(c.props.children, out);
    } else if (c.type === Fragment || c.props?.children) {
      readItems(c.props.children, out);
    }
  });
  return out;
}

export default function Select({ value, defaultValue, onChange, children, disabled, required, className = '', style, name, id, title, placeholder, autoFocus, ...rest }) {
  const items = useMemo(() => readItems(children), [children]);
  const options = items.filter((i) => i.kind === 'option');
  const [inner, setInner] = useState(defaultValue ?? '');
  const controlled = value !== undefined;
  const current = String(controlled ? (value ?? '') : inner);
  const selected = options.find((o) => o.value === current);
  // An option with an empty value is the "nothing chosen" prompt; it is shown muted.
  const shown = selected ?? (options.find((o) => o.value === '') || null);
  const isPrompt = !selected || selected.value === '';

  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [pos, setPos] = useState(null);
  const box = useRef(null);
  const list = useRef(null);
  const typed = useRef({ s: '', t: 0 });
  const listId = useId();

  const pick = useCallback((o) => {
    if (o.disabled) return;
    if (!controlled) setInner(o.value);
    onChange?.({ target: { value: o.value, name }, currentTarget: { value: o.value, name }, preventDefault() {}, stopPropagation() {} });
    setOpen(false);
    box.current?.focus();
  }, [controlled, onChange, name]);

  // Place the list under the box (or above it when there is no room), in page coordinates so no container clips it.
  const place = useCallback(() => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    const below = window.innerHeight - r.bottom - 8;
    const above = r.top - 8;
    const up = below < 180 && above > below;
    const maxHeight = Math.max(120, Math.min(280, up ? above : below));
    setPos({ left: r.left, width: Math.max(r.width, 140), top: up ? undefined : r.bottom + 4, bottom: up ? window.innerHeight - r.top + 4 : undefined, maxHeight });
  }, []);

  useLayoutEffect(() => { if (open) place(); }, [open, place]);
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (!box.current?.contains(e.target) && !list.current?.contains(e.target)) setOpen(false); };
    const onScroll = (e) => { if (!list.current?.contains(e.target)) place(); };
    document.addEventListener('mousedown', close);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', onScroll, true);
    return () => { document.removeEventListener('mousedown', close); window.removeEventListener('resize', place); window.removeEventListener('scroll', onScroll, true); };
  }, [open, place]);
  useEffect(() => { if (open) setActive(Math.max(0, options.findIndex((o) => o.value === current))); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (open) list.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' }); }, [active, open, pos]);

  const move = (d) => {
    let i = active;
    for (let n = 0; n < options.length; n++) { i = (i + d + options.length) % options.length; if (!options[i].disabled) break; }
    setActive(i);
  };
  const onKeyDown = (e) => {
    if (disabled) return;
    if (e.key === 'Tab') { setOpen(false); return; }
    if (e.key === 'Escape') { if (open) { e.preventDefault(); e.stopPropagation(); setOpen(false); } return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!open) setOpen(true); else move(e.key === 'ArrowDown' ? 1 : -1); return; }
    if (e.key === 'Home' || e.key === 'End') { if (open) { e.preventDefault(); setActive(e.key === 'Home' ? 0 : options.length - 1); } return; }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!open) setOpen(true); else if (options[active]) pick(options[active]);
      return;
    }
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { // jump to the option that starts with what was typed
      const now = Date.now();
      typed.current.s = now - typed.current.t > 700 ? e.key.toLowerCase() : typed.current.s + e.key.toLowerCase();
      typed.current.t = now;
      const hit = options.findIndex((o) => !o.disabled && o.label.toLowerCase().startsWith(typed.current.s));
      if (hit >= 0) { if (open) setActive(hit); else pick(options[hit]); }
    }
  };

  let optIndex = -1;
  return (
    <>
      <div
        ref={box} id={id} title={title} role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? listId : undefined}
        aria-disabled={disabled || undefined} aria-label={rest['aria-label']} aria-required={required || undefined}
        tabIndex={disabled ? -1 : 0} autoFocus={autoFocus}
        className={`sel-box ${open ? 'is-open' : ''} ${disabled ? 'is-disabled' : ''} ${className}`} style={style}
        onClick={() => !disabled && setOpen((o) => !o)} onKeyDown={onKeyDown}
      >
        <span className={`sel-value ${isPrompt ? 'is-prompt' : ''}`}>{shown?.label || placeholder || ' '}</span>
        <svg className="sel-caret" width="14" height="14" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 7.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        {/* Keeps the form's own "required" check working. */}
        {required && <input tabIndex={-1} aria-hidden="true" className="sel-proxy" required value={current} onChange={() => {}} />}
      </div>
      {open && pos && createPortal(
        <div ref={list} id={listId} role="listbox" className="sel-list" style={{ left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom, maxHeight: pos.maxHeight }}>
          {items.map((it, k) => {
            if (it.kind === 'group') return <div key={`g${k}`} className="sel-group">{it.label}</div>;
            optIndex += 1;
            const idx = optIndex;
            return (
              <div
                key={`o${k}`} role="option" aria-selected={it.value === current} aria-disabled={it.disabled || undefined}
                data-active={idx === active} className={`sel-opt ${it.value === current ? 'is-selected' : ''} ${it.disabled ? 'is-disabled' : ''}`}
                onMouseEnter={() => setActive(idx)} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(it)}
              >
                {it.label || ' '}
              </div>
            );
          })}
        </div>,
        document.body
      )}
    </>
  );
}
