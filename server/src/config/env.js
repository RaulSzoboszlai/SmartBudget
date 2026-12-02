import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';

// .env stă în server/, indiferent din ce folder pornim procesul.
dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)), quiet: true });

function required(name) {
  const value = process.env[name];
  if (value === undefined || value === '') {
    console.error(`[CONFIG] Lipsește variabila ${name} din server/.env (vezi .env.example).`);
    process.exit(1);
  }
  return value;
}

function toInt(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n) || n <= 0) {
    console.error(`[CONFIG] ${name} trebuie să fie un număr întreg pozitiv (primit: "${raw}").`);
    process.exit(1);
  }
  return n;
}

export const env = {
  port: toInt('PORT', 5000),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  db: {
    host: required('DB_HOST'),
    port: toInt('DB_PORT', 3306),
    user: required('DB_USER'),
    password: process.env.DB_PASSWORD ?? '',
    name: required('DB_NAME'),
  },
  jwt: {
    secret: required('JWT_SECRET'),
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: toInt('SMTP_PORT', 587),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.MAIL_FROM || 'SmartBudget <no-reply@smartbudget.ro>',
  },
};

if (env.jwt.secret === 'schimba-ma') {
  console.warn('[CONFIG] JWT_SECRET are valoarea implicită. Schimb-o înainte de orice deploy.');
}
