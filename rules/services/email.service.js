import nodemailer from "nodemailer";

const smtpConfigured =
  process.env.SMTP_HOST &&
  process.env.SMTP_PORT &&
  process.env.SMTP_USER &&
  process.env.SMTP_PASSWORD &&
  process.env.MAIL_FROM;

const transporter = smtpConfigured
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT),
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
      },
    })
  : null;

export const sendStudentInvitation = async (email, name, temporaryPassword) => {
  if (!transporter) {
    console.warn(
      `Student invitation email not sent to ${email}: SMTP settings are not configured`
    );
    return false;
  }

  const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
  await transporter.sendMail({
    from: process.env.MAIL_FROM,
    to: email,
    subject: "Activate your Training & Placement @ IIITD student account",
    text: `Hello ${name},\n\nYour Training & Placement @ IIITD account was created.\n\nLogin email: ${email}\nTemporary password: ${temporaryPassword}\n\nSign in at ${clientUrl}/login and change this temporary password to activate your account.\n\nThis email was sent by Training & Placement @ IIITD.`,
  });
  return true;
};
