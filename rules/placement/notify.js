import nodemailer from "nodemailer";
import { uid, nowSql } from "./util.js";

// Outbox pattern: callers queue rows inside their transaction; Spring claims rows after commit.
// The `channel` column is the extension point for WhatsApp or SMS later.
export async function queueNotification(t, studentId, subject, body) {
  await t.run(
    `INSERT INTO placement_notifications (id, student_id, channel, subject, body, status, created_at)
     VALUES (?,?,'email',?,?,'queued',?)`,
    [uid(), studentId, subject.slice(0, 255), body, nowSql()]
  );
}

export function createMailer(db, smtp) {
  const transport = smtp ? nodemailer.createTransport(smtp) : null;
  // Sends one email straight away to a list of addresses (admins have no student row, so no outbox).
  // Best effort: a failure is logged and never breaks the request that triggered it.
  async function sendMail(to, subject, text, attachments) {
    if (!transport || !to?.length) return false;
    try {
      await transport.sendMail({ from: smtp.from, to: to.join(', '), subject: String(subject).slice(0, 255), text, ...(attachments?.length ? { attachments } : {}) });
      return true;
    } catch (e) {
      console.error('placement email failed:', e.message);
      return false;
    }
  }

  return { sendMail };
}
