import { Router } from 'express';
import multer from 'multer';
import { bad } from '../http.js';
import { ADMIN_ROLES, requireRoles } from '../auth.js';
import { toCsvBuffer, isXlsx } from '../../services/tabular.js';

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

// Turns an uploaded .xlsx into CSV text, for pages that read and preview the file in the browser.
export function tabularRoutes() {
  const r = Router();
  r.post('/csv', requireRoles(...ADMIN_ROLES), upload.single('file'), (req, res) => {
    if (!req.file) throw bad('Attach a file in the "file" field');
    if (!isXlsx(req.file.buffer, req.file.originalname)) throw bad('That is not an .xlsx file');
    try {
      res.json({ csv: toCsvBuffer(req.file.buffer, req.file.originalname).toString('utf8') });
    } catch (e) {
      throw bad(e.message);
    }
  });
  return r;
}
