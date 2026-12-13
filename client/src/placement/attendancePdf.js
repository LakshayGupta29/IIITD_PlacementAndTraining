import QRCode from 'qrcode';
import logoUrl from './assets/iiitd-logo.png';

// Builds a one-page A4 poster (institute, process details, QR, passcode) as a PDF Blob.
// Text is real PDF text (selectable and copyable, standard Helvetica) and the QR is vector.
// Only the logo is an image. No PDF library is needed.
const W = 595.28;
const H = 841.89;

const loadLogoJpeg = async () => {
  const img = new Image(); img.src = logoUrl; await img.decode();
  const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
  const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(img, 0, 0);
  const bin = atob(c.toDataURL('image/jpeg', 0.95).split(',')[1]);
  const bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return { bytes, w: c.width, h: c.height };
};

const hex = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(3)).join(' ');
const num = (n) => Number(n.toFixed(2));
// WinAnsi-safe text for a PDF string: anything outside Latin-1 becomes '?'.
const clean = (t) => String(t ?? '').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-')
  .replace(/[^\x20-\x7E\xA0-\xFF]/g, '?').replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');

export async function attendancePdf({ institute, address, company, stage, position, passcode, link, validity, appName }) {
  const measureCtx = document.createElement('canvas').getContext('2d');
  // Arial / Liberation Sans have the same widths as Helvetica.
  const width = (t, size, bold) => { measureCtx.font = `${bold ? 'bold ' : ''}${size}px Helvetica, Arial, "Liberation Sans", sans-serif`; return measureCtx.measureText(t).width; };

  const ops = [];
  const Y = (y) => num(H - y);
  const rect = (x, y, w, h, color) => ops.push(`${hex(color)} rg ${num(x)} ${Y(y + h)} ${num(w)} ${num(h)} re f`);
  const rrPath = (x, y, w, h, r) => {
    const k = r * 0.5523; const X2 = x + w; const Y2 = y + h;
    const P = (a, b) => `${num(a)} ${Y(b)}`;
    return `${P(x + r, y)} m ${P(X2 - r, y)} l ${P(X2 - r + k, y)} ${P(X2, y + r - k)} ${P(X2, y + r)} c ${P(X2, Y2 - r)} l `
      + `${P(X2, Y2 - r + k)} ${P(X2 - r + k, Y2)} ${P(X2 - r, Y2)} c ${P(x + r, Y2)} l ${P(x + r - k, Y2)} ${P(x, Y2 - r + k)} ${P(x, Y2 - r)} c `
      + `${P(x, y + r)} l ${P(x, y + r - k)} ${P(x + r - k, y)} ${P(x + r, y)} c h`;
  };
  const rrect = (x, y, w, h, r, fill, stroke) => {
    ops.push(`${rrPath(x, y, w, h, r)} ${fill ? `${hex(fill)} rg` : ''} ${stroke ? `${hex(stroke)} RG 0.8 w` : ''} ${fill && stroke ? 'B' : fill ? 'f' : 'S'}`);
  };
  const text = (t, x, y, size, color, { bold = false, align = 'left' } = {}) => {
    const s = clean(t); const w = width(String(t ?? ''), size, bold);
    const xx = align === 'center' ? x - w / 2 : x;
    ops.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${hex(color)} rg ${num(xx)} ${Y(y)} Td (${s}) Tj ET`);
  };
  const wrap = (t, x, y, maxW, size, lineH, color, bold) => {
    let line = ''; let yy = y;
    for (const word of String(t).split(/\s+/)) {
      const test = line ? `${line} ${word}` : word;
      if (width(test, size, bold) > maxW && line) { text(line, x, yy, size, color, { bold }); line = word; yy += lineH; } else line = test;
    }
    if (line) text(line, x, yy, size, color, { bold });
    return yy + lineH;
  };
  const fit = (t, maxW, size, bold) => { let s = String(t ?? ''); while (width(s, size, bold) > maxW && s.length > 4) s = `${s.slice(0, -4)}...`; return s; };

  // page (design A: scan-first poster)
  rect(0, 0, W, H, '#ffffff');
  const GREEN = '#047857'; const INK = '#14201a'; const MUTED = '#66726b';
  const mid = (t, yy, size, color, bold) => text(t, W / 2, yy, size, color, { bold, align: 'center' });

  // green header band: logo on a white tile, institute and cell name
  const logo = await loadLogoJpeg();
  const BAND = 150; const PAD = 8; const lh = 70; const lw = (lh * logo.w) / logo.h;
  rect(0, 0, W, BAND, GREEN);
  rrect(44, (BAND - lh - 2 * PAD) / 2, lw + 2 * PAD, lh + 2 * PAD, 10, '#ffffff');
  ops.push(`q ${num(lw)} 0 0 ${num(lh)} ${num(44 + PAD)} ${Y((BAND - lh) / 2 + lh)} cm /Im0 Do Q`);
  const tx = 44 + lw + 2 * PAD + 20;
  const nameLines = []; { let line = ''; for (const w of String(institute).split(' ')) { const t = line ? `${line} ${w}` : w; if (width(t, 17, true) > W - tx - 40 && line) { nameLines.push(line); line = w; } else line = t; } nameLines.push(line); }
  const blockH = nameLines.length * 21 + 22; let ty = BAND / 2 - blockH / 2 + 16;
  nameLines.forEach((l) => { text(l, tx, ty, 17, '#ffffff', { bold: true }); ty += 21; });
  text('Training & Placement Cell', tx, ty + 4, 12, '#d1fae5');

  // company, position and stage, then the pill
  let y = BAND + 70;
  const cl = []; { let line = ''; for (const w of String(company).split(' ')) { const t = line ? `${line} ${w}` : w; if (width(t, 34, true) > W - 100 && line) { cl.push(line); line = w; } else line = t; } cl.push(line); }
  cl.slice(0, 2).forEach((l) => { mid(fit(l, W - 80, 34, true), y, 34, INK, true); y += 40; });
  y -= 6;
  mid(fit([position, stage].filter(Boolean).join(' \xB7 '), W - 100, 14, false), y + 10, 14, MUTED, false);
  y += 36;
  const pw = 108; rrect((W - pw) / 2, y, pw, 26, 13, GREEN);
  mid('Attendance', y + 17.5, 12, '#ffffff', true);
  y += 26 + 30;

  // QR in a bold dark frame
  const FR = 288; const fx = (W - FR) / 2;
  rrect(fx, y, FR, FR, 24, INK);
  rrect(fx + 14, y + 14, FR - 28, FR - 28, 14, '#ffffff');
  const size = FR - 28 - 20; const qx = fx + 24; const qy = y + 24;
  const qr = QRCode.create(link, { errorCorrectionLevel: 'M' });
  const n = qr.modules.size; const cell = size / n;
  ops.push(`${hex('#000000')} rg`);
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (qr.modules.get(r, c)) ops.push(`${num(qx + c * cell)} ${Y(qy + (r + 1) * cell)} ${num(cell + 0.15)} ${num(cell + 0.15)} re f`);
    }
  }
  y += FR + 40;
  mid('Scan to mark your attendance', y, 21, INK, true);
  y += 62;

  // passcode, very large
  const raw = String(passcode || '');
  const code = raw.length > 4 && !raw.includes('-') ? `${raw.slice(0, 4)}-${raw.slice(4)}` : raw;
  const cs = Math.min(58, (W - 80) / (0.6 * Math.max(code.length, 1)));
  ops.push(`BT /F3 ${num(cs)} Tf ${hex(GREEN)} rg ${num((W - 0.6 * cs * code.length) / 2)} ${Y(y)} Td (${clean(code)}) Tj ET`);
  y += 34;
  mid('Or type this code on the portal: Placement \xBB Mark attendance', y, 11.5, MUTED, false);

  // ---- assemble the PDF ----
  const enc = new TextEncoder();
  const latin1 = (s) => Uint8Array.from(s, (ch) => ch.charCodeAt(0) & 0xff);
  const content = latin1(ops.join('\n'));
  const parts = []; const off = []; let len = 0;
  const push = (b) => { const u = typeof b === 'string' ? enc.encode(b) : b; parts.push(u); len += u.length; };
  const obj = (i, body) => { off[i] = len; push(`${i} 0 obj\n`); push(body); push('\nendobj\n'); };
  push('%PDF-1.4\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 6 0 R /F2 7 0 R /F3 8 0 R >> /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
  off[4] = len;
  push(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${logo.w} /Height ${logo.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${logo.bytes.length} >>\nstream\n`);
  push(logo.bytes); push('\nendstream\nendobj\n');
  off[5] = len;
  push(`5 0 obj\n<< /Length ${content.length} >>\nstream\n`); push(content); push('\nendstream\nendobj\n');
  obj(6, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  obj(7, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  obj(8, '<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold /Encoding /WinAnsiEncoding >>');
  const xref = len;
  push(`xref\n0 9\n0000000000 65535 f \n${[1, 2, 3, 4, 5, 6, 7, 8].map((i) => `${String(off[i]).padStart(10, '0')} 00000 n \n`).join('')}`);
  push(`trailer\n<< /Size 9 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}
