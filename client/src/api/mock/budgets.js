import { ApiError } from '../client';
import { computeBudget, delay, getCurrentUserId, loadDb, saveDb } from './db';

function validateBudgetPayload(payload) {
  const fields = {};
  if (!String(payload.name || '').trim()) {
    fields.name = 'Numele bugetului este obligatoriu.';
  }
  const limitAmount = Number(payload.limitAmount);
  if (!Number.isFinite(limitAmount) || limitAmount <= 0) {
    fields.limitAmount = 'Limita trebuie să fie mai mare ca 0.';
  }
  if (!Array.isArray(payload.categoryIds) || payload.categoryIds.length === 0) {
    fields.categoryIds = 'Alege cel puțin o categorie.';
  }
  if (!payload.startDate || !payload.endDate) {
    fields.endDate = 'Perioada este obligatorie.';
  } else if (payload.startDate > payload.endDate) {
    fields.endDate = 'Data de început trebuie să fie înainte de data de sfârșit.';
  }

  if (Object.keys(fields).length > 0) {
    const firstMsg = Object.values(fields)[0];
    throw new ApiError(400, firstMsg, fields);
  }
}

export async function getAll() {
  await delay();
  const db = loadDb();
  const userId = getCurrentUserId(db);
  const userTx = db.transactions.filter((t) => t.userId === userId);
  return db.budgets
    .filter((b) => b.userId === userId)
    .map((b) => computeBudget(b, userTx, db));
}

export async function getById(id) {
  await delay();
  const db = loadDb();
  const userId = getCurrentUserId(db);
  const budget = db.budgets.find((b) => b.id === Number(id) && b.userId === userId);
  if (!budget) {
    throw new ApiError(404, 'Bugetul nu a fost găsit.');
  }
  const userTx = db.transactions.filter((t) => t.userId === userId);
  return computeBudget(budget, userTx, db);
}

export async function create(payload) {
  await delay();
  const db = loadDb();
  const userId = getCurrentUserId(db);
  validateBudgetPayload(payload);

  const budget = {
    id: db.nextIds.budget++,
    userId,
    name: String(payload.name).trim(),
    limitAmount: Number(payload.limitAmount),
    startDate: payload.startDate,
    endDate: payload.endDate,
    categoryIds: payload.categoryIds.map(Number),
  };
  db.budgets.push(budget);
  saveDb(db);

  const userTx = db.transactions.filter((t) => t.userId === userId);
  return computeBudget(budget, userTx, db);
}

export async function update(id, payload) {
  await delay();
  const db = loadDb();
  const userId = getCurrentUserId(db);
  const budget = db.budgets.find((b) => b.id === Number(id) && b.userId === userId);
  if (!budget) {
    throw new ApiError(404, 'Bugetul nu a fost găsit.');
  }
  validateBudgetPayload(payload);

  budget.name = String(payload.name).trim();
  budget.limitAmount = Number(payload.limitAmount);
  budget.startDate = payload.startDate;
  budget.endDate = payload.endDate;
  budget.categoryIds = payload.categoryIds.map(Number);

  saveDb(db);
  const userTx = db.transactions.filter((t) => t.userId === userId);
  return computeBudget(budget, userTx, db);
}

export async function remove(id) {
  await delay();
  const db = loadDb();
  const userId = getCurrentUserId(db);
  const idx = db.budgets.findIndex((b) => b.id === Number(id) && b.userId === userId);
  if (idx === -1) {
    throw new ApiError(404, 'Bugetul nu a fost găsit.');
  }
  db.budgets.splice(idx, 1);
  saveDb(db);
  return null;
}
