import { getCurrentMonthRange, toISODate } from '../../utils/dates';
import { ApiError, getToken } from '../client';

export const MOCK_DB_KEY = 'sb_mock_db';

export function delay(ms = 200) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function makeDateInMonth(year, monthIndex, day) {
  const maxDay = new Date(year, monthIndex + 1, 0).getDate();
  const clampedDay = Math.min(day, maxDay);
  return toISODate(new Date(year, monthIndex, clampedDay));
}

function buildSeedTransactionsForUser(userId, now = new Date()) {
  const curY = now.getFullYear();
  const curM = now.getMonth();
  const prevDate = new Date(curY, curM - 1, 1);
  const prevY = prevDate.getFullYear();
  const prevM = prevDate.getMonth();

  const nextMonthDate = new Date(curY, curM + 1, 1);
  const nextY = nextMonthDate.getFullYear();
  const nextM = nextMonthDate.getMonth();

  const customCourseId = 100 + userId;
  const rows = [
    // Previous month (14 transactions: 3 income = 5300, 11 expense = 2160 -> net +3140)
    { type: 'income', amount: 2300, date: makeDateInMonth(prevY, prevM, 1), description: 'Salariu part-time', categoryIds: [10], recurring: null },
    { type: 'expense', amount: 50, date: makeDateInMonth(prevY, prevM, 3), description: 'Internet', categoryIds: [5, 6], recurring: { frequency: 'monthly', nextDueDate: makeDateInMonth(curY, curM, 3) } },
    { type: 'expense', amount: 210, date: makeDateInMonth(prevY, prevM, 4), description: 'Factură curent + gaz', categoryIds: [4, 6], recurring: null },
    { type: 'income', amount: 1200, date: makeDateInMonth(prevY, prevM, 5), description: 'Bursă', categoryIds: [11], recurring: null },
    { type: 'expense', amount: 80, date: makeDateInMonth(prevY, prevM, 7), description: 'Abonament autobuz', categoryIds: [2], recurring: { frequency: 'monthly', nextDueDate: makeDateInMonth(curY, curM, 7) } },
    { type: 'expense', amount: 900, date: makeDateInMonth(prevY, prevM, 10), description: 'Chirie', categoryIds: [9], recurring: null },
    { type: 'expense', amount: 220, date: makeDateInMonth(prevY, prevM, 12), description: 'Cumpărături Kaufland', categoryIds: [1], recurring: null },
    { type: 'expense', amount: 120, date: makeDateInMonth(prevY, prevM, 15), description: 'Benzină', categoryIds: [2], recurring: null },
    { type: 'income', amount: 1800, date: makeDateInMonth(prevY, prevM, 17), description: 'Proiect freelance', categoryIds: [10], recurring: null },
    { type: 'expense', amount: 190, date: makeDateInMonth(prevY, prevM, 19), description: 'Supermarket Lidl', categoryIds: [1], recurring: null },
    { type: 'expense', amount: 90, date: makeDateInMonth(prevY, prevM, 21), description: 'Consultație și farmacie', categoryIds: [7], recurring: null },
    { type: 'expense', amount: 150, date: makeDateInMonth(prevY, prevM, 24), description: 'Încălțăminte sport', categoryIds: [8], recurring: null },
    { type: 'expense', amount: 150, date: makeDateInMonth(prevY, prevM, 27), description: 'Cumpărături săptămânale', categoryIds: [1], recurring: null },
    { type: 'expense', amount: 0, skip: true },

    // Current month (18 transactions: 2 income = 3500, 16 expense = 2360 -> net +1140)
    { type: 'income', amount: 2300, date: makeDateInMonth(curY, curM, 1), description: 'Salariu part-time', categoryIds: [10], recurring: null },
    { type: 'expense', amount: 50, date: makeDateInMonth(curY, curM, 3), description: 'Internet', categoryIds: [5, 6], recurring: { frequency: 'monthly', nextDueDate: makeDateInMonth(nextY, nextM, 3) } },
    { type: 'expense', amount: 270, date: makeDateInMonth(curY, curM, 4), description: 'Factură curent + gaz', categoryIds: [4, 6], recurring: null },
    { type: 'income', amount: 1200, date: makeDateInMonth(curY, curM, 5), description: 'Bursă', categoryIds: [11], recurring: null },
    { type: 'expense', amount: 80, date: makeDateInMonth(curY, curM, 7), description: 'Abonament autobuz', categoryIds: [2], recurring: { frequency: 'monthly', nextDueDate: makeDateInMonth(nextY, nextM, 7) } },
    { type: 'expense', amount: 35, date: makeDateInMonth(curY, curM, 8), description: 'Taxi', categoryIds: [2], recurring: null },
    { type: 'expense', amount: 95, date: makeDateInMonth(curY, curM, 9), description: 'Cinema + pizza', categoryIds: [3, 1], recurring: null },
    { type: 'expense', amount: 230, date: makeDateInMonth(curY, curM, 10), description: 'Cumpărături Kaufland', categoryIds: [1], recurring: null },
    { type: 'expense', amount: 100, date: makeDateInMonth(curY, curM, 11), description: 'Apă și salubritate', categoryIds: [4], recurring: null },
    { type: 'expense', amount: 310, date: makeDateInMonth(curY, curM, 12), description: 'Cumpărături Lidl', categoryIds: [1], recurring: null },
    { type: 'expense', amount: 110, date: makeDateInMonth(curY, curM, 13), description: 'Farmacie', categoryIds: [7], recurring: null },
    { type: 'expense', amount: 150, date: makeDateInMonth(curY, curM, 14), description: 'Benzină', categoryIds: [2], recurring: null },
    { type: 'expense', amount: 185, date: makeDateInMonth(curY, curM, 15), description: 'Mega Image', categoryIds: [1], recurring: null },
    { type: 'expense', amount: 85, date: makeDateInMonth(curY, curM, 16), description: 'Bilete concert', categoryIds: [3], recurring: null },
    { type: 'expense', amount: 190, date: makeDateInMonth(curY, curM, 17), description: 'Haine sezon', categoryIds: [8], recurring: null },
    { type: 'expense', amount: 160, date: makeDateInMonth(curY, curM, 18), description: 'Piață legume și fructe', categoryIds: [1], recurring: null },
    { type: 'expense', amount: 95, date: makeDateInMonth(curY, curM, 19), description: 'Curs online', categoryIds: [customCourseId], recurring: null },
    { type: 'expense', amount: 75, date: makeDateInMonth(curY, curM, 20), description: 'Uber', categoryIds: [2], recurring: null },
    { type: 'expense', amount: 140, date: makeDateInMonth(curY, curM, 22), description: 'Prânz și cină', categoryIds: [1], recurring: null },
  ].filter((r) => !r.skip);

  return rows.map((row, idx) => ({
    id: userId * 1000 + idx + 1,
    userId,
    type: row.type,
    amount: row.amount,
    date: row.date,
    description: row.description,
    categoryIds: row.categoryIds,
    recurring: row.recurring,
    profileId: null,
  }));
}

function buildSeedBudgetsForUser(userId, now = new Date()) {
  const { from, to } = getCurrentMonthRange(now);
  return [
    { id: userId * 100 + 1, userId, name: 'Mâncare', limitAmount: 1000, startDate: from, endDate: to, categoryIds: [1] },
    { id: userId * 100 + 2, userId, name: 'Transport', limitAmount: 400, startDate: from, endDate: to, categoryIds: [2] },
    { id: userId * 100 + 3, userId, name: 'Distracție', limitAmount: 500, startDate: from, endDate: to, categoryIds: [3] },
    { id: userId * 100 + 4, userId, name: 'Facturi', limitAmount: 600, startDate: from, endDate: to, categoryIds: [4, 5] },
  ];
}

function createInitialDb() {
  const now = new Date();
  return {
    users: [
      { id: 1, email: 'demo@smartbudget.ro', password: 'parola123', role: 'user', isVerified: true, isBlocked: false },
      { id: 2, email: 'admin@smartbudget.ro', password: 'admin1234', role: 'admin', isVerified: true, isBlocked: false },
    ],
    categories: [
      { id: 1, userId: null, name: 'Mâncare', type: 'expense', isCustom: false },
      { id: 2, userId: null, name: 'Transport', type: 'expense', isCustom: false },
      { id: 3, userId: null, name: 'Distracție', type: 'expense', isCustom: false },
      { id: 4, userId: null, name: 'Utilități', type: 'expense', isCustom: false },
      { id: 5, userId: null, name: 'Internet', type: 'expense', isCustom: false },
      { id: 6, userId: null, name: 'Facturi', type: 'expense', isCustom: false },
      { id: 7, userId: null, name: 'Sănătate', type: 'expense', isCustom: false },
      { id: 8, userId: null, name: 'Haine', type: 'expense', isCustom: false },
      { id: 9, userId: null, name: 'Locuință', type: 'expense', isCustom: false },
      { id: 10, userId: null, name: 'Salariu', type: 'income', isCustom: false },
      { id: 11, userId: null, name: 'Bursă', type: 'income', isCustom: false },
      { id: 101, userId: 1, name: 'Cursuri', type: 'expense', isCustom: true },
      { id: 102, userId: 2, name: 'Cursuri', type: 'expense', isCustom: true },
    ],
    transactions: [
      ...buildSeedTransactionsForUser(1, now),
      ...buildSeedTransactionsForUser(2, now),
    ],
    budgets: [
      ...buildSeedBudgetsForUser(1, now),
      ...buildSeedBudgetsForUser(2, now),
    ],
    nextIds: {
      user: 3,
      category: 200,
      transaction: 3000,
      budget: 500,
    },
  };
}

export function loadDb() {
  const raw = localStorage.getItem(MOCK_DB_KEY);
  if (raw) {
    try {
      return JSON.parse(raw);
    } catch {
      // fall through to fresh seed
    }
  }
  const initial = createInitialDb();
  saveDb(initial);
  return initial;
}

export function saveDb(db) {
  localStorage.setItem(MOCK_DB_KEY, JSON.stringify(db));
}

export function resetMockDb() {
  const initial = createInitialDb();
  saveDb(initial);
  return initial;
}

if (typeof window !== 'undefined') {
  window.__resetSmartBudgetMock = resetMockDb;
}

export function getCurrentUserId(db) {
  const token = getToken();
  if (!token || !token.startsWith('mock_token_')) {
    throw new ApiError(401, 'Neautorizat');
  }
  const userId = Number(token.replace('mock_token_', ''));
  const user = db.users.find((u) => u.id === userId);
  if (!user) {
    throw new ApiError(401, 'Neautorizat');
  }
  return user.id;
}

export function hydrateTransaction(tx, db) {
  const categories = tx.categoryIds
    .map((cid) => db.categories.find((c) => c.id === cid))
    .filter(Boolean)
    .map((c) => ({ id: c.id, name: c.name }));

  return {
    id: tx.id,
    type: tx.type,
    amount: tx.amount,
    date: tx.date,
    description: tx.description,
    categories,
    recurring: tx.recurring ? { ...tx.recurring } : null,
    profileId: tx.profileId ?? null,
  };
}

export function computeBudget(budget, userTransactions, db) {
  const catSet = new Set(budget.categoryIds);
  const spent = userTransactions.reduce((sum, tx) => {
    if (tx.type !== 'expense' || tx.profileId != null) return sum;
    if (tx.date < budget.startDate || tx.date > budget.endDate) return sum;
    const matches = tx.categoryIds.some((cid) => catSet.has(cid));
    return matches ? sum + tx.amount : sum;
  }, 0);

  const percent = budget.limitAmount > 0 ? Math.round((spent / budget.limitAmount) * 100) : 0;
  let status = 'ok';
  if (spent >= budget.limitAmount) {
    status = 'exceeded';
  } else if (spent / budget.limitAmount >= 0.8) {
    status = 'warning';
  }

  const categories = budget.categoryIds
    .map((cid) => db.categories.find((c) => c.id === cid))
    .filter(Boolean)
    .map((c) => ({ id: c.id, name: c.name }));

  return {
    id: budget.id,
    name: budget.name,
    limitAmount: budget.limitAmount,
    startDate: budget.startDate,
    endDate: budget.endDate,
    categories,
    spent,
    percent,
    status,
  };
}
