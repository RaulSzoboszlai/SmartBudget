/*
 * npm run db:init
 * Creează baza (dacă nu există), reface toate tabelele din schema.sql și le populează cu date demo.
 * Idempotent: poate fi rulat de oricâte ori, reface baza de la zero.
 */
import { readFile } from 'node:fs/promises';
import mysql from 'mysql2/promise';
import { env } from '../config/env.js';
import { connectionOptions } from './pool.js';
import { seed } from './seed.js';

const CONNECTION_HINTS = {
  ECONNREFUSED: `MySQL nu răspunde la ${env.db.host}:${env.db.port}. Pornește MySQL (sau XAMPP) și verifică DB_HOST/DB_PORT din server/.env.`,
  ETIMEDOUT: `Conexiunea la ${env.db.host}:${env.db.port} a expirat. Verifică DB_HOST/DB_PORT din server/.env.`,
  ENOTFOUND: `Hostul "${env.db.host}" nu există. Verifică DB_HOST din server/.env.`,
  ER_ACCESS_DENIED_ERROR: `Acces refuzat pentru userul "${env.db.user}". Verifică DB_USER/DB_PASSWORD din server/.env.`,
};

async function main() {
  let conn;
  try {
    conn = await mysql.createConnection({ ...connectionOptions, multipleStatements: true });
  } catch (err) {
    console.error(`[DB] ${CONNECTION_HINTS[err.code] || `Nu mă pot conecta la MySQL: ${err.message}`}`);
    process.exit(1);
  }

  try {
    await conn.query(
      'CREATE DATABASE IF NOT EXISTS ?? CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci',
      [env.db.name]
    );
    await conn.query('USE ??', [env.db.name]);

    const schema = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
    await conn.query(schema);
    console.log(`[DB] Schema creată în baza "${env.db.name}".`);

    await conn.beginTransaction();
    const { users } = await seed(conn);
    await conn.commit();

    console.log('[DB] Date demo inserate. Conturi:');
    for (const u of users) {
      console.log(`     ${u.email} / ${u.password} (${u.role})`);
    }
  } catch (err) {
    await conn.rollback().catch(() => {});
    console.error('[DB] Inițializarea a eșuat:', err.message);
    process.exitCode = 1;
  } finally {
    await conn.end();
  }
}

main();
