import { pool, withTransaction } from '../db/pool.js';
import { ApiError } from '../utils/ApiError.js';
import { assertUsableCategories } from './categories.js';

const NOT_FOUND = 'Tranzacția nu a fost găsită.';

const BASE_SELECT = `
  SELECT t.id, t.type, t.amount, t.date, t.description, t.profile_id,
         rp.frequency, rp.next_due_date
  FROM transactions t
  LEFT JOIN recurring_payments rp ON rp.id = t.recurring_id`;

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
    recurring: r.frequency ? { frequency: r.frequency, nextDueDate: r.next_due_date } : null,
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

/** Ultimele `limit` tranzacții (fără cele din profiluri), pentru dashboard. */
export async function recent(userId, limit) {
  const [rows] = await pool.query(
    `${BASE_SELECT} WHERE t.user_id = ? AND t.profile_id IS NULL
     ORDER BY t.date DESC, t.id DESC LIMIT ?`,
    [userId, limit]
  );
  return attachCategories(rows);
}

/** Tranzacțiile din interval (fără profiluri), crescător, pentru exportul CSV. */
export async function inRange(userId, from, to) {
  const [rows] = await pool.query(
    `${BASE_SELECT} WHERE t.user_id = ? AND t.profile_id IS NULL AND t.date BETWEEN ? AND ?
     ORDER BY t.date ASC, t.id ASC`,
    [userId, from, to]
  );
  return attachCategories(rows);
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

async function insertRecurring(conn, userId, data) {
  const [res] = await conn.query(
    `INSERT INTO recurring_payments (user_id, description, amount, frequency, next_due_date, is_active)
     VALUES (?, ?, ?, ?, ?, 1)`,
    [userId, data.description, data.amount, data.recurring.frequency, data.recurring.nextDueDate]
  );
  return res.insertId;
}

/** POST: plata recurentă (opțional), tranzacția și categoriile, totul într-o tranzacție SQL. */
export async function create(userId, data) {
  return withTransaction(async (conn) => {
    await assertReferences(conn, userId, data);

    const recurringId = data.recurring ? await insertRecurring(conn, userId, data) : null;

    const [res] = await conn.query(
      `INSERT INTO transactions (user_id, profile_id, recurring_id, type, amount, date, description)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [userId, data.profileId, recurringId, data.type, data.amount, data.date, data.description]
    );
    await insertCategoryLinks(conn, res.insertId, data.categoryIds);

    return getById(userId, res.insertId, conn);
  });
}

/** PUT: actualizează tranzacția, înlocuiește categoriile și sincronizează recurența. */
export async function update(userId, id, data) {
  return withTransaction(async (conn) => {
    const [rows] = await conn.query(
      'SELECT id, recurring_id FROM transactions WHERE id = ? AND user_id = ? FOR UPDATE',
      [id, userId]
    );
    if (rows.length === 0) throw new ApiError(404, NOT_FOUND);
    let recurringId = rows[0].recurring_id;

    await assertReferences(conn, userId, data);

    if (data.recurring && recurringId) {
      await conn.query(
        `UPDATE recurring_payments
         SET description = ?, amount = ?, frequency = ?, next_due_date = ?
         WHERE id = ? AND user_id = ?`,
        [
          data.description,
          data.amount,
          data.recurring.frequency,
          data.recurring.nextDueDate,
          recurringId,
          userId,
        ]
      );
    } else if (data.recurring) {
      recurringId = await insertRecurring(conn, userId, data);
    } else if (recurringId) {
      // Recurența a fost scoasă: ștergem plata recurentă (FK-ul pune NULL în tranzacțiile legate).
      await conn.query('DELETE FROM recurring_payments WHERE id = ? AND user_id = ?', [recurringId, userId]);
      recurringId = null;
    }

    await conn.query(
      `UPDATE transactions
       SET type = ?, amount = ?, date = ?, description = ?, profile_id = ?, recurring_id = ?
       WHERE id = ? AND user_id = ?`,
      [data.type, data.amount, data.date, data.description, data.profileId, recurringId, id, userId]
    );

    await conn.query('DELETE FROM transaction_categories WHERE transaction_id = ?', [id]);
    await insertCategoryLinks(conn, id, data.categoryIds);

    return getById(userId, id, conn);
  });
}

/** DELETE: șterge tranzacția; plata recurentă rămâne doar dacă mai e folosită de alte tranzacții. */
export async function remove(userId, id) {
  await withTransaction(async (conn) => {
    const [rows] = await conn.query(
      'SELECT recurring_id FROM transactions WHERE id = ? AND user_id = ? FOR UPDATE',
      [id, userId]
    );
    if (rows.length === 0) throw new ApiError(404, NOT_FOUND);
    const recurringId = rows[0].recurring_id;

    await conn.query('DELETE FROM transactions WHERE id = ? AND user_id = ?', [id, userId]);

    if (recurringId) {
      const [[{ remaining }]] = await conn.query(
        'SELECT COUNT(*) AS remaining FROM transactions WHERE recurring_id = ?',
        [recurringId]
      );
      if (remaining === 0) {
        await conn.query('DELETE FROM recurring_payments WHERE id = ? AND user_id = ?', [
          recurringId,
          userId,
        ]);
      }
    }
  });
}
