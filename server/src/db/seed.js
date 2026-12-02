import bcrypt from 'bcrypt';
import { getCurrentMonthRange, makeDateInMonth } from '../utils/dates.js';

/*
 * Date demo, copiate din mock-ul frontend-ului (client/src/api/mock/db.js),
 * ca UI-ul să arate la fel în ambele moduri. Datele sunt relative la luna curentă,
 * deci dashboard-ul are date indiferent de ziua în care rulezi `npm run db:init`.
 */

const USERS = [
  { id: 1, email: 'demo@smartbudget.ro', password: 'parola123', role: 'user' },
  { id: 2, email: 'admin@smartbudget.ro', password: 'admin1234', role: 'admin' },
];

// Aceleași id-uri ca în mock (1-11).
const PREDEFINED_CATEGORIES = [
  [1, 'Mâncare', 'expense'],
  [2, 'Transport', 'expense'],
  [3, 'Distracție', 'expense'],
  [4, 'Utilități', 'expense'],
  [5, 'Internet', 'expense'],
  [6, 'Facturi', 'expense'],
  [7, 'Sănătate', 'expense'],
  [8, 'Haine', 'expense'],
  [9, 'Locuință', 'expense'],
  [10, 'Salariu', 'income'],
  [11, 'Bursă', 'income'],
];

/**
 * Tranzacțiile din mock. `cats` folosește id-uri de categorii; 'CURSURI' e categoria custom a userului.
 * `rec` leagă tranzacția de una dintre plățile recurente ('internet' sau 'bus'): cea din luna trecută
 * e originalul, cea din luna curentă e ocurența „generată”, deci ambele au același recurring_id.
 */
function buildTransactions(now) {
  const curY = now.getFullYear();
  const curM = now.getMonth();
  const prev = new Date(curY, curM - 1, 1);
  const P = (day) => makeDateInMonth(prev.getFullYear(), prev.getMonth(), day);
  const C = (day) => makeDateInMonth(curY, curM, day);

  return [
    // Luna trecută: 3 venituri = 5300, 10 cheltuieli = 2160
    { type: 'income', amount: 2300, date: P(1), description: 'Salariu part-time', cats: [10] },
    { type: 'expense', amount: 50, date: P(3), description: 'Internet', cats: [5, 6], rec: 'internet' },
    { type: 'expense', amount: 210, date: P(4), description: 'Factură curent + gaz', cats: [4, 6] },
    { type: 'income', amount: 1200, date: P(5), description: 'Bursă', cats: [11] },
    { type: 'expense', amount: 80, date: P(7), description: 'Abonament autobuz', cats: [2], rec: 'bus' },
    { type: 'expense', amount: 900, date: P(10), description: 'Chirie', cats: [9] },
    { type: 'expense', amount: 220, date: P(12), description: 'Cumpărături Kaufland', cats: [1] },
    { type: 'expense', amount: 120, date: P(15), description: 'Benzină', cats: [2] },
    { type: 'income', amount: 1800, date: P(17), description: 'Proiect freelance', cats: [10] },
    { type: 'expense', amount: 190, date: P(19), description: 'Supermarket Lidl', cats: [1] },
    { type: 'expense', amount: 90, date: P(21), description: 'Consultație și farmacie', cats: [7] },
    { type: 'expense', amount: 150, date: P(24), description: 'Încălțăminte sport', cats: [8] },
    { type: 'expense', amount: 150, date: P(27), description: 'Cumpărături săptămânale', cats: [1] },

    // Luna curentă: 2 venituri = 3500, 17 cheltuieli = 2360
    { type: 'income', amount: 2300, date: C(1), description: 'Salariu part-time', cats: [10] },
    { type: 'expense', amount: 50, date: C(3), description: 'Internet', cats: [5, 6], rec: 'internet' },
    { type: 'expense', amount: 270, date: C(4), description: 'Factură curent + gaz', cats: [4, 6] },
    { type: 'income', amount: 1200, date: C(5), description: 'Bursă', cats: [11] },
    { type: 'expense', amount: 80, date: C(7), description: 'Abonament autobuz', cats: [2], rec: 'bus' },
    { type: 'expense', amount: 35, date: C(8), description: 'Taxi', cats: [2] },
    { type: 'expense', amount: 95, date: C(9), description: 'Cinema + pizza', cats: [3, 1] },
    { type: 'expense', amount: 230, date: C(10), description: 'Cumpărături Kaufland', cats: [1] },
    { type: 'expense', amount: 100, date: C(11), description: 'Apă și salubritate', cats: [4] },
    { type: 'expense', amount: 310, date: C(12), description: 'Cumpărături Lidl', cats: [1] },
    { type: 'expense', amount: 110, date: C(13), description: 'Farmacie', cats: [7] },
    { type: 'expense', amount: 150, date: C(14), description: 'Benzină', cats: [2] },
    { type: 'expense', amount: 185, date: C(15), description: 'Mega Image', cats: [1] },
    { type: 'expense', amount: 85, date: C(16), description: 'Bilete concert', cats: [3] },
    { type: 'expense', amount: 190, date: C(17), description: 'Haine sezon', cats: [8] },
    { type: 'expense', amount: 160, date: C(18), description: 'Piață legume și fructe', cats: [1] },
    { type: 'expense', amount: 95, date: C(19), description: 'Curs online', cats: ['CURSURI'] },
    { type: 'expense', amount: 75, date: C(20), description: 'Uber', cats: [2] },
    { type: 'expense', amount: 140, date: C(22), description: 'Prânz și cină', cats: [1] },
  ];
}

function buildRecurring(now) {
  const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const N = (day) => makeDateInMonth(next.getFullYear(), next.getMonth(), day);
  return {
    internet: { description: 'Internet', amount: 50, frequency: 'monthly', nextDueDate: N(3) },
    bus: { description: 'Abonament autobuz', amount: 80, frequency: 'monthly', nextDueDate: N(7) },
  };
}

// Pe luna curentă: Mâncare depășit (112%), Transport la 85%, Distracție 36%, Facturi 70%.
const BUDGETS = [
  { name: 'Mâncare', limitAmount: 1000, cats: [1] },
  { name: 'Transport', limitAmount: 400, cats: [2] },
  { name: 'Distracție', limitAmount: 500, cats: [3] },
  { name: 'Facturi', limitAmount: 600, cats: [4, 5] },
];

async function seedUserData(conn, userId, now) {
  const [catRes] = await conn.query(
    "INSERT INTO categories (user_id, name, type) VALUES (?, 'Cursuri', 'expense')",
    [userId]
  );
  const cursuriId = catRes.insertId;

  const recurringIds = {};
  for (const [key, r] of Object.entries(buildRecurring(now))) {
    const [res] = await conn.query(
      `INSERT INTO recurring_payments (user_id, description, amount, frequency, next_due_date, is_active)
       VALUES (?, ?, ?, ?, ?, 1)`,
      [userId, r.description, r.amount, r.frequency, r.nextDueDate]
    );
    recurringIds[key] = res.insertId;
  }

  for (const tx of buildTransactions(now)) {
    const [res] = await conn.query(
      `INSERT INTO transactions (user_id, recurring_id, type, amount, date, description)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, tx.rec ? recurringIds[tx.rec] : null, tx.type, tx.amount, tx.date, tx.description]
    );
    const links = tx.cats.map((c) => [res.insertId, c === 'CURSURI' ? cursuriId : c]);
    await conn.query('INSERT INTO transaction_categories (transaction_id, category_id) VALUES ?', [links]);
  }

  const { from, to } = getCurrentMonthRange(now);
  for (const b of BUDGETS) {
    const [res] = await conn.query(
      'INSERT INTO budgets (user_id, name, limit_amount, start_date, end_date) VALUES (?, ?, ?, ?, ?)',
      [userId, b.name, b.limitAmount, from, to]
    );
    const links = b.cats.map((c) => [res.insertId, c]);
    await conn.query('INSERT INTO budget_categories (budget_id, category_id) VALUES ?', [links]);
  }
}

/** Populează baza (presupune tabele goale). Rulează pe conexiunea primită, în tranzacția apelantului. */
export async function seed(conn, now = new Date()) {
  for (const u of USERS) {
    const hash = await bcrypt.hash(u.password, 10);
    await conn.query(
      `INSERT INTO users (id, email, password_hash, role, is_verified, is_blocked)
       VALUES (?, ?, ?, ?, 1, 0)`,
      [u.id, u.email, hash, u.role]
    );
  }

  await conn.query('INSERT INTO categories (id, user_id, name, type) VALUES ?', [
    PREDEFINED_CATEGORIES.map(([id, name, type]) => [id, null, name, type]),
  ]);

  for (const u of USERS) {
    await seedUserData(conn, u.id, now);
  }

  return { users: USERS.map(({ email, password, role }) => ({ email, password, role })) };
}
