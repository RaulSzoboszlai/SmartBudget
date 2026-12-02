import { pool, withTransaction } from '../db/pool.js';
import { ApiError } from '../utils/ApiError.js';
import { assertUsableCategories } from './categories.js';

const NOT_FOUND = 'Tranzacția nu a fost găsită.';

const BASE_SELECT = `
  SELECT t.id, t.type, t.amount, t.date, t.description, t.profile_id
  FROM transactions t`;

/** Al doilea query: categoriile tuturor tranzacțiilor, grupate în JS (fără funcții JSON în SQL). */
async function attachCategories(rows, conn = pool) {
  if (rows.length === 0) return [];
  const [cats] = await conn.query(
    `SELECT tc.transaction_id, c.id, c.name
     FROM transaction_categories tc
     JOIN categories c ON c.id = tc.category_id
     WHERE tc.transaction_id IN (?)
     ORDER BY c.name`,
    [rows.map((r) => r.id)]
  );
  const byTx = new Map();
  for (const c of cats) {
    if (!byTx.has(c.transaction_id)) byTx.set(c.transaction_id, []);
    byTx.get(c.transaction_id).push({ id: c.id, name: c.name });
  }
  return rows.map((r) => ({
    id: r.id,
    type: r.type,
    amount: r.amount,
    date: r.date,
    description: r.description ?? '',
    categories: byTx.get(r.id) || [],
    recurring: null,
    profileId: r.profile_id,
  }));
}

/** Escape pentru LIKE, ca % și _ introduse de user să fie căutate literal. */
const escapeLike = (s) => s.replace(/[\\%_]/g, '\\$&');

/** Construiește WHERE-ul comun pentru listă și sumar. */
function buildFilter(userId, f) {
  const where = ['t.user_id = ?'];
  const params = [userId];

  if (f.search) {
    where.push('t.description LIKE ?');
    params.push(`%${escapeLike(f.search)}%`);
  }
  if (f.from) {
    where.push('t.date >= ?');
    params.push(f.from);
  }
  if (f.to) {
    where.push('t.date <= ?');
    params.push(f.to);
  }
  if (f.type) {
    where.push('t.type = ?');
    params.push(f.type);
  }
  if (f.categoryId) {
    where.push(
      'EXISTS (SELECT 1 FROM transaction_categories tc WHERE tc.transaction_id = t.id AND tc.category_id = ?)'
    );
    params.push(f.categoryId);
  }
  if (f.minAmount !== undefined) {
    where.push('t.amount >= ?');
    params.push(f.minAmount);
  }
  if (f.maxAmount !== undefined) {
    where.push('t.amount <= ?');
    params.push(f.maxAmount);
  }
  return { sql: where.join(' AND '), params };
}

/** GET /transactions: lista filtrată + sumarul pe același filtru. */
export async function list(userId, filters = {}) {
  const { sql, params } = buildFilter(userId, filters);

  const [rows] = await pool.query(`${BASE_SELECT} WHERE ${sql} ORDER BY t.date DESC, t.id DESC`, params);
  const [[summary]] = await pool.query(
    `SELECT COUNT(*) AS count,
            COALESCE(SUM(CASE WHEN t.type = 'income' THEN t.amount END), 0) AS totalIncome,
            COALESCE(SUM(CASE WHEN t.type = 'expense' THEN t.amount END), 0) AS totalExpense
     FROM transactions t WHERE ${sql}`,
    params
  );

  return { items: await attachCategories(rows), summary };
}

export async function getById(userId, id, conn = pool) {
  const [rows] = await conn.query(`${BASE_SELECT} WHERE t.id = ? AND t.user_id = ?`, [id, userId]);
  if (rows.length === 0) throw new ApiError(404, NOT_FOUND);
  const [tx] = await attachCategories(rows, conn);
  return tx;
}

/** Validările care cer baza de date: categoriile și profilul aparțin userului. */
async function assertReferences(conn, userId, data) {
  await assertUsableCategories(conn, userId, data.categoryIds, {
    type: data.type,
    typeMessage:
      data.type === 'income'
        ? 'Pentru un venit alege doar categorii de venit.'
        : 'Pentru o cheltuială alege doar categorii de cheltuieli.',
  });

  if (data.profileId !== null) {
    const [rows] = await conn.query('SELECT id FROM profiles WHERE id = ? AND user_id = ?', [
      data.profileId,
      userId,
    ]);
    if (rows.length === 0) {
      throw new ApiError(400, 'Profilul nu există.', { profileId: 'Profilul nu există.' });
    }
  }
}

async function insertCategoryLinks(conn, transactionId, categoryIds) {
  await conn.query('INSERT INTO transaction_categories (transaction_id, category_id) VALUES ?', [
    categoryIds.map((cid) => [transactionId, cid]),
  ]);
}

/** POST: tranzacția și categoriile ei, într-o singură tranzacție SQL. */
export async function create(userId, data) {
  return withTransaction(async (conn) => {
    await assertReferences(conn, userId, data);

    const [res] = await conn.query(
      `INSERT INTO transactions (user_id, profile_id, type, amount, date, description)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, data.profileId, data.type, data.amount, data.date, data.description]
    );
    await insertCategoryLinks(conn, res.insertId, data.categoryIds);

    return getById(userId, res.insertId, conn);
  });
}

/** PUT: actualizează tranzacția și înlocuiește categoriile, într-o tranzacție SQL. */
export async function update(userId, id, data) {
  return withTransaction(async (conn) => {
    const [rows] = await conn.query('SELECT id FROM transactions WHERE id = ? AND user_id = ? FOR UPDATE', [
      id,
      userId,
    ]);
    if (rows.length === 0) throw new ApiError(404, NOT_FOUND);

    await assertReferences(conn, userId, data);

    await conn.query(
      `UPDATE transactions
       SET type = ?, amount = ?, date = ?, description = ?, profile_id = ?
       WHERE id = ? AND user_id = ?`,
      [data.type, data.amount, data.date, data.description, data.profileId, id, userId]
    );

    await conn.query('DELETE FROM transaction_categories WHERE transaction_id = ?', [id]);
    await insertCategoryLinks(conn, id, data.categoryIds);

    return getById(userId, id, conn);
  });
}

/** DELETE: categoriile tranzacției se șterg prin ON DELETE CASCADE. */
export async function remove(userId, id) {
  const [res] = await pool.query('DELETE FROM transactions WHERE id = ? AND user_id = ?', [id, userId]);
  if (res.affectedRows === 0) throw new ApiError(404, NOT_FOUND);
}
