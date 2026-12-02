import { pool, withTransaction } from '../db/pool.js';
import { ApiError } from '../utils/ApiError.js';
import { assertUsableCategories } from './categories.js';

const NOT_FOUND = 'Bugetul nu a fost găsit.';

/*
 * spent = suma cheltuielilor (fără profiluri) din [start_date, end_date] care au CEL PUȚIN o
 * categorie din buget. EXISTS garantează că o tranzacție cu mai multe categorii potrivite
 * e numărată o singură dată per buget.
 */
const BUDGET_SELECT = `
  SELECT b.id, b.name, b.limit_amount, b.start_date, b.end_date,
         COALESCE((
           SELECT SUM(t.amount)
           FROM transactions t
           WHERE t.user_id = b.user_id
             AND t.type = 'expense'
             AND t.profile_id IS NULL
             AND t.date BETWEEN b.start_date AND b.end_date
             AND EXISTS (
               SELECT 1
               FROM transaction_categories tc
               JOIN budget_categories bc ON bc.category_id = tc.category_id
               WHERE tc.transaction_id = t.id AND bc.budget_id = b.id
             )
         ), 0) AS spent
  FROM budgets b`;

/** Aceleași reguli ca computeBudget din mock. */
export function budgetStatus(spent, limitAmount) {
  if (spent >= limitAmount) return 'exceeded';
  if (spent / limitAmount >= 0.8) return 'warning';
  return 'ok';
}

async function toBudgets(rows, conn = pool) {
  if (rows.length === 0) return [];
  const [cats] = await conn.query(
    `SELECT bc.budget_id, c.id, c.name
     FROM budget_categories bc
     JOIN categories c ON c.id = bc.category_id
     WHERE bc.budget_id IN (?)
     ORDER BY c.name`,
    [rows.map((r) => r.id)]
  );
  const byBudget = new Map();
  for (const c of cats) {
    if (!byBudget.has(c.budget_id)) byBudget.set(c.budget_id, []);
    byBudget.get(c.budget_id).push({ id: c.id, name: c.name });
  }

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    limitAmount: r.limit_amount,
    startDate: r.start_date,
    endDate: r.end_date,
    categories: byBudget.get(r.id) || [],
    spent: r.spent,
    percent: r.limit_amount > 0 ? Math.round((r.spent / r.limit_amount) * 100) : 0,
    status: budgetStatus(r.spent, r.limit_amount),
  }));
}

export async function list(userId) {
  const [rows] = await pool.query(`${BUDGET_SELECT} WHERE b.user_id = ? ORDER BY b.id`, [userId]);
  return toBudgets(rows);
}

export async function getById(userId, id, conn = pool) {
  const [rows] = await conn.query(`${BUDGET_SELECT} WHERE b.id = ? AND b.user_id = ?`, [id, userId]);
  if (rows.length === 0) throw new ApiError(404, NOT_FOUND);
  const [budget] = await toBudgets(rows, conn);
  return budget;
}

function assertCategories(conn, userId, categoryIds) {
  return assertUsableCategories(conn, userId, categoryIds, {
    type: 'expense',
    typeMessage: 'Bugetele se pot seta doar pe categorii de cheltuieli.',
  });
}

async function insertCategoryLinks(conn, budgetId, categoryIds) {
  await conn.query('INSERT INTO budget_categories (budget_id, category_id) VALUES ?', [
    categoryIds.map((cid) => [budgetId, cid]),
  ]);
}

export async function create(userId, data) {
  return withTransaction(async (conn) => {
    await assertCategories(conn, userId, data.categoryIds);
    const [res] = await conn.query(
      'INSERT INTO budgets (user_id, name, limit_amount, start_date, end_date) VALUES (?, ?, ?, ?, ?)',
      [userId, data.name, data.limitAmount, data.startDate, data.endDate]
    );
    await insertCategoryLinks(conn, res.insertId, data.categoryIds);
    return getById(userId, res.insertId, conn);
  });
}

export async function update(userId, id, data) {
  return withTransaction(async (conn) => {
    const [rows] = await conn.query('SELECT id FROM budgets WHERE id = ? AND user_id = ? FOR UPDATE', [
      id,
      userId,
    ]);
    if (rows.length === 0) throw new ApiError(404, NOT_FOUND);

    await assertCategories(conn, userId, data.categoryIds);
    await conn.query(
      `UPDATE budgets SET name = ?, limit_amount = ?, start_date = ?, end_date = ?
       WHERE id = ? AND user_id = ?`,
      [data.name, data.limitAmount, data.startDate, data.endDate, id, userId]
    );
    await conn.query('DELETE FROM budget_categories WHERE budget_id = ?', [id]);
    await insertCategoryLinks(conn, id, data.categoryIds);
    return getById(userId, id, conn);
  });
}

export async function remove(userId, id) {
  // budget_categories se șterge prin ON DELETE CASCADE.
  const [res] = await pool.query('DELETE FROM budgets WHERE id = ? AND user_id = ?', [id, userId]);
  if (res.affectedRows === 0) throw new ApiError(404, NOT_FOUND);
}
