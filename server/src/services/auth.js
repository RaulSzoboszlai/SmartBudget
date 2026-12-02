import bcrypt from 'bcrypt';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { pool, withTransaction } from '../db/pool.js';
import { ApiError } from '../utils/ApiError.js';
import { sendVerificationCode } from '../utils/mailer.js';

const BCRYPT_ROUNDS = 10;
const CODE_TTL_MINUTES = 10;
const RESEND_COOLDOWN_SECONDS = 60;

function generateCode() {
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
}

function signToken(user) {
  return jwt.sign({ sub: String(user.id), email: user.email, role: user.role }, env.jwt.secret, {
    expiresIn: env.jwt.expiresIn,
  });
}

function authResponse(user) {
  return {
    token: signToken(user),
    user: { id: user.id, email: user.email, role: user.role },
  };
}

async function findUserByEmail(email, conn = pool) {
  const [rows] = await conn.query(
    'SELECT id, email, password_hash, role, is_verified, is_blocked FROM users WHERE email = ?',
    [email]
  );
  return rows[0] || null;
}

/** Invalidează codurile vechi și salvează unul nou (expiră peste 10 minute, după ceasul MySQL). */
async function createCode(conn, userId) {
  const code = generateCode();
  await conn.query('UPDATE verification_codes SET used = 1 WHERE user_id = ? AND used = 0', [userId]);
  const [res] = await conn.query(
    `INSERT INTO verification_codes (user_id, code, expires_at)
     VALUES (?, ?, NOW() + INTERVAL ${CODE_TTL_MINUTES} MINUTE)`,
    [userId, code]
  );
  return { code, codeId: res.insertId };
}

/**
 * Trimite codul. Dacă emailul eșuează, șterge codul (ca „Trimite alt cod” să nu fie blocat
 * de limita de 60s) și propagă eroarea 502. Userul rămâne neverificat.
 */
async function deliverCode(email, code, codeId) {
  try {
    await sendVerificationCode(email, code);
  } catch (err) {
    await pool.query('DELETE FROM verification_codes WHERE id = ?', [codeId]);
    throw err;
  }
}

export async function register({ email, password }) {
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  const { code, codeId } = await withTransaction(async (conn) => {
    const existing = await findUserByEmail(email, conn);

    if (existing?.is_verified) {
      throw new ApiError(409, 'Emailul este deja folosit.', { email: 'Emailul este deja folosit.' });
    }

    let userId;
    if (existing) {
      // Cont început dar neverificat: actualizăm parola și trimitem cod nou.
      userId = existing.id;
      await conn.query('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, userId]);
    } else {
      const [res] = await conn.query('INSERT INTO users (email, password_hash) VALUES (?, ?)', [
        email,
        passwordHash,
      ]);
      userId = res.insertId;
    }

    return createCode(conn, userId);
  });

  await deliverCode(email, code, codeId);
  return { message: 'Codul de verificare a fost trimis pe email.', email };
}

export async function verify({ email, code }) {
  const wrongCode = () =>
    new ApiError(400, 'Cod greșit sau expirat.', { code: 'Cod greșit sau expirat.' });

  return withTransaction(async (conn) => {
    const user = await findUserByEmail(email, conn);
    if (!user) throw wrongCode();
    if (user.is_blocked) throw new ApiError(403, 'Contul este blocat.');

    const [rows] = await conn.query(
      `SELECT id, code FROM verification_codes
       WHERE user_id = ? AND used = 0 AND expires_at > NOW()
       ORDER BY id DESC LIMIT 1
       FOR UPDATE`,
      [user.id]
    );
    const active = rows[0];
    if (!active || active.code !== code) throw wrongCode();

    await conn.query('UPDATE verification_codes SET used = 1 WHERE id = ?', [active.id]);
    await conn.query('UPDATE users SET is_verified = 1 WHERE id = ?', [user.id]);

    return authResponse(user);
  });
}

export async function resendCode({ email }) {
  const generic = { message: 'Dacă există un cont neverificat cu acest email, am trimis un cod nou.' };

  const user = await findUserByEmail(email);
  if (!user || user.is_verified) return generic;

  const [rows] = await pool.query(
    `SELECT TIMESTAMPDIFF(SECOND, created_at, NOW()) AS age
     FROM verification_codes WHERE user_id = ? ORDER BY id DESC LIMIT 1`,
    [user.id]
  );
  if (rows[0] && rows[0].age < RESEND_COOLDOWN_SECONDS) {
    const wait = RESEND_COOLDOWN_SECONDS - rows[0].age;
    throw new ApiError(429, `Ai cerut deja un cod. Mai așteaptă ${wait} secunde.`);
  }

  const { code, codeId } = await withTransaction((conn) => createCode(conn, user.id));
  await deliverCode(email, code, codeId);
  return { message: 'Cod retrimis. Verifică emailul.' };
}

export async function login({ email, password }) {
  const user = await findUserByEmail(email);
  const ok = user && (await bcrypt.compare(password, user.password_hash));
  if (!ok) {
    throw new ApiError(401, 'Email sau parolă greșită.');
  }
  if (!user.is_verified) {
    throw new ApiError(403, 'Contul nu este verificat. Verifică emailul.');
  }
  if (user.is_blocked) {
    throw new ApiError(403, 'Contul este blocat.');
  }
  return authResponse(user);
}
