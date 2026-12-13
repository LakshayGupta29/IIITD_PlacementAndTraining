import { API_URL } from '../apiConfig.js';
const BASE = `${API_URL}/placement`;

export class ApiError extends Error {
  constructor(status, message, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

async function request(method, url, { body, form, raw } = {}) {
  const headers = {};
  const token = localStorage.getItem('token');
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) payload = form;
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
  let res;
  try {
    res = await fetch(`${BASE}${url}`, { method, headers, body: payload });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection.');
  }
  if (raw && res.ok) return res;
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) {
    if (res.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.assign('/login');
    }
    // Anthropod's own middleware answers { message }, the placement routes answer { error }.
    throw new ApiError(res.status, data?.error || data?.message || `Request failed (${res.status})`, data);
  }
  return data;
}

export const api = {
  get: (u) => request('GET', u),
  post: (u, body) => request('POST', u, { body }),
  patch: (u, body) => request('PATCH', u, { body }),
  del: (u) => request('DELETE', u),
  upload: (u, form) => request('POST', u, { form }),
  // Saves any file with its own name (used for job attachments).
  async download(u, name) {
    const res = await request('GET', u, { raw: true });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(await res.blob());
    a.download = name || 'attachment';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  },
  async openPdf(u) {
    const res = await request('GET', u, { raw: true });
    const blob = await res.blob();
    window.open(URL.createObjectURL(blob), '_blank');
  },
};
