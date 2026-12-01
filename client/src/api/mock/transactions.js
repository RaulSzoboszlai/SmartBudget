import { ApiError } from '../client';
import { delay, getCurrentUserId, hydrateTransaction, loadDb, saveDb } from './db';

function validateTransactionPayload(payload) {
  const fields = {};
  const amount = Number(payload.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    fields.amount = 'Suma trebuie să fie mai mare ca 0.';
  }
  if (!payload.date || !/^\d{4}-\d{2}-\d{2}$/.test(payload.date)) {
    fields.date = 'Data este obligatorie.';
  }
  if (!Array.isArray(payload.categoryIds) || payload.categoryIds.length === 0) {
    fields.categoryIds = 'Alege cel puțin o categorie.';
  }
  if (Object.keys(fields).length > 0) {
    throw new ApiError(400, 'Verifică câmpurile formularului.', fields);
  }
}

export async function getAll(params = {}) {
  await delay();
  const db = loadDb();
  const userId = getCurrentUserId(db);

  let list = db.transactions.filter((t) => t.userId === userId);

  if (params.search) {
    const q = String(params.search).trim().toLowerCase();
    list = list.filter((t) => (t.description || '').toLowerCase().includes(q));
  }
  if (params.from) {
    list = list.filter((t) => t.date >= params.from);
  }
  if (params.to) {
    list = list.filter((t) => t.date <= params.to);
  }
  if (params.type === 'income' || params.type === 'expense') {
    list = list.filter((t) => t.type === params.type);
  }
  if (params.categoryId) {
    const cid = Number(params.categoryId);
    list = list.filter((t) => t.categoryIds.includes(cid));
  }
  if (params.minAmount !== undefined && params.minAmount !== '') {
    const min = Number(params.minAmount);
    if (Number.isFinite(min)) list = list.filter((t) => t.amount >= min);
  }
  if (params.maxAmount !== undefined && params.maxAmount !== '') {
    const max = Number(params.maxAmount);
    if (Number.isFinite(max)) list = list.filter((t) => t.amount <= max);
  }

  list.sort((a, b) => (a.date === b.date ? b.id - a.id : a.date < b.date ? 1 : -1));

  const totalIncome = list
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = list
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  return {
    items: list.map((t) => hydrateTransaction(t, db)),
    summary: {
      count: list.length,
      totalIncome,
      totalExpense,
    },
  };
}

export async function getById(id) {
  await delay();
  const db = loadDb();
  const userId = getCurrentUserId(db);
  const tx = db.transactions.find((t) => t.id === Number(id) && t.userId === userId);
  if (!tx) {
    throw new ApiError(404, 'Tranzacția nu a fost găsită.');
  }
  return hydrateTransaction(tx, db);
}

export async function create(payload) {
  await delay();
  const db = loadDb();
  const userId = getCurrentUserId(db);
  validateTransactionPayload(payload);

  const tx = {
    id: db.nextIds.transaction++,
    userId,
    type: payload.type === 'income' ? 'income' : 'expense',
    amount: Number(payload.amount),
    date: payload.date,
    description: String(payload.description || '').trim(),
    categoryIds: payload.categoryIds.map(Number),
    recurring: payload.recurring
      ? {
          frequency: payload.recurring.frequency,
          nextDueDate: payload.recurring.nextDueDate,
        }
      : null,
    profileId: payload.profileId ?? null,
  };

  db.transactions.push(tx);
  saveDb(db);
  return hydrateTransaction(tx, db);
}

export async function update(id, payload) {
  await delay();
  const db = loadDb();
  const userId = getCurrentUserId(db);
  const tx = db.transactions.find((t) => t.id === Number(id) && t.userId === userId);
  if (!tx) {
    throw new ApiError(404, 'Tranzacția nu a fost găsită.');
  }
  validateTransactionPayload(payload);

  tx.type = payload.type === 'income' ? 'income' : 'expense';
  tx.amount = Number(payload.amount);
  tx.date = payload.date;
  tx.description = String(payload.description || '').trim();
  tx.categoryIds = payload.categoryIds.map(Number);
  tx.recurring = payload.recurring
    ? {
        frequency: payload.recurring.frequency,
        nextDueDate: payload.recurring.nextDueDate,
      }
    : null;
  tx.profileId = payload.profileId ?? null;

  saveDb(db);
  return hydrateTransaction(tx, db);
}

export async function remove(id) {
  await delay();
  const db = loadDb();
  const userId = getCurrentUserId(db);
  const idx = db.transactions.findIndex((t) => t.id === Number(id) && t.userId === userId);
  if (idx === -1) {
    throw new ApiError(404, 'Tranzacția nu a fost găsită.');
  }
  db.transactions.splice(idx, 1);
  saveDb(db);
  return null;
}
