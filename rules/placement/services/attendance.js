import crypto from 'node:crypto';

export const STEP_MS = 5000;

export const stepAt = (now = Date.now()) => Math.floor(now / STEP_MS);

const sign = (secret, sessionId, step) =>
  crypto.createHmac('sha256', secret).update(`${sessionId}:${step}`).digest('hex').slice(0, 20);

export function makePayload(session, now = Date.now()) {
  const step = stepAt(now);
  return `${session.id}.${step}.${sign(session.secret, session.id, step)}`;
}

export function parsePayload(payload) {
  if (typeof payload !== 'string') return null;
  const parts = payload.trim().split('.');
  if (parts.length !== 3) return null;
  const [sid, step, sig] = parts;
  if (!/^[0-9a-f-]{36}$/i.test(sid) || !/^\d{1,12}$/.test(step) || !/^[0-9a-f]{20}$/.test(sig)) return null;
  return { sid, step: Number(step), sig };
}

// Accepts the current 5 second step and the one before it (up to about 10 seconds old),
// which covers scan-and-submit latency on a slow network.
export function verifyPayload(parsed, session, now = Date.now()) {
  const current = stepAt(now);
  if (parsed.step !== current && parsed.step !== current - 1) return { ok: false, reason: 'expired' };
  const expected = Buffer.from(sign(session.secret, session.id, parsed.step));
  const given = Buffer.from(parsed.sig);
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) {
    return { ok: false, reason: 'invalid' };
  }
  return { ok: true };
}
