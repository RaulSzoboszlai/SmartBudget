import { pool } from '../db/pool.js';
import { ApiError } from '../utils/ApiError.js';

const NOT_FOUND = 'Categoria nu a fost găsită.';

function toCategory(row) {
  return { id: row.id, name: row.name, type: row.type, isCustom: row.user_id !== null };
}

const normalize = (name) => name.toLocaleLowerCase('ro-RO');

/** Categoriile vizibile userului: predefinite + custom ale lui. */
export async function list(userId) {
  const [rows] = await pool.query(
    `SELECT id, user_id, name, type FROM categories
     WHERE user_id IS NULL OR user_id = ?
     ORDER BY type, name`,
    [userId]
  );
  return rows.map(toCategory);
}

/** 409 dacă userul vede deja o categorie cu același nume (fără să conteze literele mari/mici). */
async function assertUniqueName(userId, name, exceptId = null) {
  const [rows] = await pool.query(
    'SELECT id, name FROM categories WHERE (user_id IS NULL OR user_id = ?) AND id <> ?',
    [userId, exceptId ?? 0]
  );
  if (rows.some((r) => normalize(r.name) === normalize(name))) {
    const msg = 'Există deja o categorie cu acest nume.';
    throw new ApiError(409, msg, { name: msg });
  }
}

/** Categoria custom a userului, pentru modificare/ștergere. */
async function findOwnCustom(userId, id) {
  const [rows] = await pool.query('SELECT id, user_id, name, type FROM categories WHERE id = ?', [id]);
  const cat = rows[0];
  if (!cat) throw new ApiError(404, NOT_FOUND);
  if (cat.user_id === null) throw new ApiError(403, 'Categoriile predefinite nu pot fi modificate.');
  if (cat.user_id !== userId) throw new ApiError(404, NOT_FOUND); // nu dezvăluim categoriile altora
  return cat;
}

async function isInUse(id) {
  const [rows] = await pool.query(
    `SELECT EXISTS(SELECT 1 FROM transaction_categories WHERE category_id = ?)
         OR EXISTS(SELECT 1 FROM budget_categories WHERE category_id = ?) AS used`,
    [id, id]
  );
  return Boolean(rows[0].used);
}

export async function create(userId, { name, type }) {
  await assertUniqueName(userId, name);
  const [res] = await pool.query('INSERT INTO categories (user_id, name, type) VALUES (?, ?, ?)', [
    userId,
    name,
    type,
  ]);
  return { id: res.insertId, name, type, isCustom: true };
}

export async function update(userId, id, { name, type }) {
  const cat = await findOwnCustom(userId, id);
  await assertUniqueName(userId, name, id);

  // Schimbarea tipului ar lăsa tranzacțiile/bugetele existente cu o categorie de alt tip.
  if (type !== cat.type && (await isInUse(id))) {
    throw new ApiError(409, 'Tipul nu poate fi schimbat: categoria este folosită în tranzacții sau bugete.');
  }

  await pool.query('UPDATE categories SET name = ?, type = ? WHERE id = ? AND user_id = ?', [
    name,
    type,
    id,
    userId,
  ]);
  return { id, name, type, isCustom: true };
}

export async function remove(userId, id) {
  await findOwnCustom(userId, id);
  if (await isInUse(id)) {
    throw new ApiError(409, 'Categoria este folosită în tranzacții sau bugete.');
  }
  await pool.query('DELETE FROM categories WHERE id = ? AND user_id = ?', [id, userId]);
}

/**
 * Verifică (în conexiunea tranzacției) că toate id-urile sunt categorii predefinite sau ale userului
 * și, opțional, că au tipul cerut. Altfel 400 pe `categoryIds`.
 */
export async function assertUsableCategories(conn, userId, ids, { type, typeMessage } = {}) {
  const [rows] = await conn.query(
    'SELECT id, type FROM categories WHERE id IN (?) AND (user_id IS NULL OR user_id = ?)',
    [ids, userId]
  );
  if (rows.length !== ids.length) {
    const msg = 'Una sau mai multe categorii nu există.';
    throw new ApiError(400, msg, { categoryIds: msg });
  }
  if (type && rows.some((r) => r.type !== type)) {
    throw new ApiError(400, typeMessage, { categoryIds: typeMessage });
  }
}
