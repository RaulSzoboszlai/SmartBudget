import mysql from 'mysql2/promise';
import { env } from '../config/env.js';

// Opțiuni comune pentru pool și pentru scriptul de init.
export const connectionOptions = {
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  charset: 'utf8mb4_unicode_ci',
  dateStrings: true, // DATE vine ca "YYYY-MM-DD", nu ca obiect Date (fără decalaje de fus orar)
  decimalNumbers: true, // DECIMAL vine ca number, nu ca "230.00"
  allowPublicKeyRetrieval: true, // necesar pe MySQL 8 (caching_sha2_password) fără SSL, local
};

export const pool = mysql.createPool({
  ...connectionOptions,
  database: env.db.name,
  waitForConnections: true,
  connectionLimit: 10,
});

/**
 * Rulează fn(conn) într-o tranzacție SQL: COMMIT dacă totul merge, ROLLBACK la orice eroare.
 */
export async function withTransaction(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
