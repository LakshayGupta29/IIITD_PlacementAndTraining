export class ApiError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

export const bad = (msg, extra) => new ApiError(400, msg, extra);
export const conflict = (msg, extra) => new ApiError(409, msg, extra);
export const notFound = (msg = 'Not found') => new ApiError(404, msg);

export function errorHandler(err, req, res, _next) {
  if (err instanceof ApiError) {
    return res.status(err.status).json({ error: err.message, ...err.extra });
  }
  if (err?.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'File is too large' });
  }
  if (err?.name === 'MulterError') {
    return res.status(400).json({ error: err.message });
  }
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON body' });
  }
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
}

export const str = (v, max = 255) => {
  if (v === undefined || v === null) return null;
  const s = String(v).trim();
  if (s === '') return null;
  if (s.length > max) throw bad(`Value too long (max ${max} characters)`);
  return s;
};

export const requiredStr = (v, label, max = 255) => {
  const s = str(v, max);
  if (!s) throw bad(`${label} is required`);
  return s;
};

export const num = (v, label, { min = -Infinity, max = Infinity, int = false } = {}) => {
  if (v === undefined || v === null || v === '') return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < min || n > max || (int && !Number.isInteger(n))) {
    throw bad(`${label} is invalid`);
  }
  return n;
};
