import { getCurrentMonthRange } from '../../utils/dates';
import { computeBudget, delay, getCurrentUserId, hydrateTransaction, loadDb } from './db';

export async function get() {
  await delay();
  const db = loadDb();
  const userId = getCurrentUserId(db);
  const userTx = db.transactions.filter((t) => t.userId === userId && t.profileId == null);

  const balance = userTx.reduce(
    (sum, t) => (t.type === 'income' ? sum + t.amount : sum - t.amount),
    0
  );

  const { from, to } = getCurrentMonthRange();
  const monthTx = userTx.filter((t) => t.date >= from && t.date <= to);
  const monthIncome = monthTx
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const monthExpense = monthTx
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const budgets = db.budgets
    .filter((b) => b.userId === userId)
    .map((b) => computeBudget(b, userTx, db));

  const alerts = budgets
    .filter((b) => b.status === 'exceeded' || b.status === 'warning')
    .sort((a, b) => (a.status === b.status ? b.percent - a.percent : a.status === 'exceeded' ? -1 : 1))
    .map((b) => ({
      budgetId: b.id,
      budgetName: b.name,
      spent: b.spent,
      limitAmount: b.limitAmount,
      percent: b.percent,
      status: b.status,
    }));

  const recentTransactions = [...userTx]
    .sort((a, b) => (a.date === b.date ? b.id - a.id : a.date < b.date ? 1 : -1))
    .slice(0, 5)
    .map((t) => hydrateTransaction(t, db));

  return {
    balance,
    monthIncome,
    monthExpense,
    alerts,
    budgets,
    recentTransactions,
  };
}
