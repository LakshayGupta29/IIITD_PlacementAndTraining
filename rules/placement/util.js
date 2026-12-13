import crypto from 'node:crypto';
import { bad } from './http.js';

export const uid = () => crypto.randomUUID();
export const nowSql = (d = new Date()) => d.toISOString().slice(0, 19).replace('T', ' ');

export function toSql(v) {
  if (v === undefined || v === null || v === '') return null;
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) throw bad('Invalid date');
  return nowSql(d);
}

export const placeholders = (arr) => arr.map(() => '?').join(',');

const PW_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
export function genPassword(len = 10) {
  let out = '';
  for (let i = 0; i < len; i++) out += PW_CHARS[crypto.randomInt(PW_CHARS.length)];
  return out;
}

export const normUsername = (s) => String(s || '').trim().toLowerCase();

// "2026-10-25 14:30:00" (UTC from the database) -> "25/10/2026 20:00 IST", for emails and messages.
// India has no daylight saving, so a fixed +05:30 offset is exact.
export const fmtIst = (v) => {
  const m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
  if (!m) return '';
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) + 330 * 60_000);
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())} IST`;
};
