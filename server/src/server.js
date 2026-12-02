import { app } from './app.js';
import { env } from './config/env.js';
import { pool } from './db/pool.js';

async function start() {
  // Verificăm baza la pornire, ca o configurare greșită să se vadă imediat, nu la primul request.
  try {
    await pool.query('SELECT 1');
  } catch (err) {
    console.error(
      `[DB] Nu mă pot conecta la MySQL (${env.db.host}:${env.db.port}, baza "${env.db.name}"): ${err.code || err.message}`
    );
    console.error('[DB] Pornește MySQL, verifică server/.env și rulează: npm run db:init');
    process.exit(1);
  }

  app.listen(env.port, () => {
    console.log(`SmartBudget API pornit pe http://localhost:${env.port}/api`);
  });
}

start();
