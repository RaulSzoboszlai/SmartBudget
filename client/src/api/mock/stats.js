import { formatDate } from '../../utils/format';
import { ApiError } from '../client';
import { delay, getCurrentUserId, hydrateTransaction, loadDb } from './db';

function filterRangeTransactions(db, userId, from, to) {
  if (!from || !to || from > to) {
    throw new ApiError(400, 'Data de început trebuie să fie înainte de data de sfârșit.');
  }
  return db.transactions
    .filter((t) => t.userId === userId && t.profileId == null && t.date >= from && t.date <= to)
    .sort((a, b) => (a.date === b.date ? a.id - b.id : a.date < b.date ? -1 : 1));
}

export async function get({ from, to }) {
  await delay();
  const db = loadDb();
  const userId = getCurrentUserId(db);
  const list = filterRangeTransactions(db, userId, from, to);

  const income = list
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const expense = list
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const catTotals = new Map();
  list
    .filter((t) => t.type === 'expense')
    .forEach((t) => {
      t.categoryIds.forEach((cid) => {
        const cat = db.categories.find((c) => c.id === cid);
        if (!cat) return;
        const prev = catTotals.get(cid) || { categoryId: cid, name: cat.name, total: 0 };
        prev.total += t.amount;
        catTotals.set(cid, prev);
      });
    });

  const categoryList = Array.from(catTotals.values()).sort((a, b) => b.total - a.total);
  const sumCategoryTotals = categoryList.reduce((sum, item) => sum + item.total, 0);
  const byCategory = categoryList.map((item) => ({
    ...item,
    percent: sumCategoryTotals > 0 ? Math.round((item.total / sumCategoryTotals) * 100) : 0,
  }));

  const dayMap = new Map();
  list.forEach((t) => {
    const entry = dayMap.get(t.date) || { date: t.date, income: 0, expense: 0 };
    if (t.type === 'income') {
      entry.income += t.amount;
    } else {
      entry.expense += t.amount;
    }
    dayMap.set(t.date, entry);
  });

  const byDay = Array.from(dayMap.values()).sort((a, b) => (a.date < b.date ? -1 : 1));

  return {
    summary: {
      income,
      expense,
      difference: income - expense,
      count: list.length,
    },
    byCategory,
    byDay,
  };
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function exportCsv({ from, to }) {
  await delay();
  const db = loadDb();
  const userId = getCurrentUserId(db);
  const list = filterRangeTransactions(db, userId, from, to);

  const lines = ['Data,Tip,Descriere,Categorii,Suma'];
  let income = 0;
  let expense = 0;

  list.forEach((rawTx) => {
    const tx = hydrateTransaction(rawTx, db);
    if (tx.type === 'income') income += tx.amount;
    else expense += tx.amount;

    const tip = tx.type === 'income' ? 'Venit' : 'Cheltuială';
    const cats = tx.categories.map((c) => c.name).join('; ');
    const signedAmount = tx.type === 'income' ? tx.amount : -tx.amount;

    lines.push(
      [
        escapeCsvCell(formatDate(tx.date)),
        escapeCsvCell(tip),
        escapeCsvCell(tx.description),
        escapeCsvCell(cats),
        escapeCsvCell(signedAmount),
      ].join(',')
    );
  });

  lines.push('');
  lines.push(`Venituri,,,,${income}`);
  lines.push(`Cheltuieli,,,,${expense}`);
  lines.push(`Diferență,,,,${income - expense}`);

  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `smartbudget_${from}_${to}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
