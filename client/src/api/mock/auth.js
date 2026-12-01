import { ApiError } from '../client';
import { delay, loadDb, saveDb } from './db';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function register({ email, password }) {
  await delay();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const fields = {};

  if (!EMAIL_RE.test(cleanEmail)) {
    fields.email = 'Adresa de email nu este validă.';
  }
  if (!password || password.length < 8) {
    fields.password = 'Parola trebuie să aibă minim 8 caractere.';
  }
  if (Object.keys(fields).length > 0) {
    throw new ApiError(400, 'Date invalide.', fields);
  }

  const db = loadDb();
  if (db.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
    throw new ApiError(409, 'Emailul este deja folosit.');
  }

  const newUser = {
    id: db.nextIds.user++,
    email: cleanEmail,
    password,
    role: 'user',
    isVerified: false,
    isBlocked: false,
  };
  db.users.push(newUser);
  saveDb(db);

  console.info(`[SmartBudget Mock] Cod de verificare pentru ${cleanEmail}: 123456`);
  return { message: 'Codul a fost trimis pe email.', email: cleanEmail };
}

export async function verify({ email, code }) {
  await delay();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const db = loadDb();
  const user = db.users.find((u) => u.email.toLowerCase() === cleanEmail);

  if (!user || String(code || '').trim() !== '123456') {
    throw new ApiError(400, 'Cod greșit sau expirat.');
  }

  user.isVerified = true;
  saveDb(db);

  return {
    token: `mock_token_${user.id}`,
    user: { id: user.id, email: user.email, role: user.role },
  };
}

export async function resendCode({ email }) {
  await delay();
  const cleanEmail = String(email || '').trim().toLowerCase();
  console.info(`[SmartBudget Mock] Cod retrimis pentru ${cleanEmail}: 123456`);
  return { message: 'Cod retrimis' };
}

export async function login({ email, password }) {
  await delay();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const db = loadDb();
  const user = db.users.find((u) => u.email.toLowerCase() === cleanEmail);

  if (!user || user.password !== password) {
    throw new ApiError(401, 'Email sau parolă greșită.');
  }
  if (!user.isVerified) {
    throw new ApiError(403, 'Contul nu este verificat.');
  }
  if (user.isBlocked) {
    throw new ApiError(403, 'Contul este blocat.');
  }

  return {
    token: `mock_token_${user.id}`,
    user: { id: user.id, email: user.email, role: user.role },
  };
}
