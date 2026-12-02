import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { pool } from '../db/pool.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * Cere header-ul `Authorization: Bearer <token>`. Pune req.user = { id, email, role }.
 * Reverifică în DB că userul încă există și nu e blocat (un JWT vechi nu ocolește blocarea).
 */
export const auth = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw new ApiError(401, 'Autentificare necesară.');
  }

  let payload;
  try {
    payload = jwt.verify(token, env.jwt.secret);
  } catch {
    throw new ApiError(401, 'Sesiunea a expirat sau nu este validă. Autentifică-te din nou.');
  }

  const userId = Number(payload.sub);
  const [rows] = await pool.query(
    'SELECT id, email, role, is_verified, is_blocked FROM users WHERE id = ?',
    [userId]
  );
  const user = rows[0];
  if (!user || !user.is_verified) {
    throw new ApiError(401, 'Sesiunea a expirat sau nu este validă. Autentifică-te din nou.');
  }
  if (user.is_blocked) {
    throw new ApiError(403, 'Contul este blocat.');
  }

  req.user = { id: user.id, email: user.email, role: user.role };
  next();
});
