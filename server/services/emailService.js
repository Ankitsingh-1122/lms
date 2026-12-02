import nodemailer from 'nodemailer';

let transporter = null;

async function getTransporter() {
  if (transporter) return transporter;
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    return transporter;
  }
  return null;
}

export async function sendEmail({ to, subject, html, text }) {
  try {
    const mailer = await getTransporter();
    if (!mailer) {
      console.log(`[Email Fallback] To: ${to} | Subject: ${subject}\n${text || ''}`);
      return { delivered: true, mode: 'console' };
    }
    const info = await mailer.sendMail({
      from: process.env.SMTP_FROM || 'SmartLMS <noreply@smartlms.io>',
      to,
      subject,
      html,
      text,
    });
    return { delivered: true, mode: 'smtp', messageId: info.messageId };
  } catch (err) {
    console.warn('[Email] Delivery error:', err.message);
    return { delivered: false, error: err.message };
  }
}
