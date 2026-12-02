import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { ApiError } from './ApiError.js';

// Fără SMTP_HOST nu trimitem emailuri reale: codul apare doar în consolă (mod dezvoltare).
const transporter = env.smtp.host
  ? nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
    })
  : null;

/**
 * Trimite codul de verificare. Aruncă ApiError 502 dacă SMTP-ul e configurat și trimiterea eșuează.
 */
export async function sendVerificationCode(email, code) {
  console.log(`[DEV] Cod verificare pentru ${email}: ${code}`);

  if (!transporter) return;

  try {
    await transporter.sendMail({
      from: env.smtp.from,
      to: email,
      subject: 'Codul tău de verificare SmartBudget',
      text: `Codul tău de verificare este ${code}. Este valabil 10 minute.`,
      html: `<p>Codul tău de verificare SmartBudget este:</p>
<p style="font-size:24px;font-weight:bold;letter-spacing:4px">${code}</p>
<p>Codul este valabil 10 minute.</p>`,
    });
  } catch (err) {
    console.error(`[MAIL] Trimiterea către ${email} a eșuat:`, err.message);
    throw new ApiError(502, 'Emailul cu codul nu a putut fi trimis. Încearcă «Trimite alt cod».');
  }
}
