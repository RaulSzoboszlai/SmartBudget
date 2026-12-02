import { pool } from '../db/pool.js';
import { getCurrentMonthRange } from '../utils/dates.js';
import * as budgetsService from './budgets.js';
import * as transactionsService from './transactions.js';

const STATUS_ORDER = { exceeded: 0, warning: 1 };

/**
 * GET /dashboard. Exclude tranzacțiile din profiluri.
 * `budgets` = toate bugetele userului (aceeași regulă ca mock-ul din client).
 */
export async function get(userId) {
  const { from, to } = getCurrentMonthRange();

  const [[totals]] = await pool.query(
    `SELECT
       COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE -amount END), 0) AS balance,
       COALESCE(SUM(CASE WHEN type = 'income' AND date BETWEEN ? AND ? THEN amount END), 0) AS monthIncome,
       COALESCE(SUM(CASE WHEN type = 'expense' AND date BETWEEN ? AND ? THEN amount END), 0) AS monthExpense
     FROM transactions
     WHERE user_id = ? AND profile_id IS NULL`,
    [from, to, from, to, userId]
  );

  const budgets = await budgetsService.list(userId);

  const alerts = budgets
    .filter((b) => b.status === 'exceeded' || b.status === 'warning')
    .sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || b.percent - a.percent)
    .map((b) => ({
      budgetId: b.id,
      budgetName: b.name,
      spent: b.spent,
      limitAmount: b.limitAmount,
      percent: b.percent,
      status: b.status,
    }));

  const recentTransactions = await transactionsService.recent(userId, 5);

  return {
    balance: totals.balance,
    monthIncome: totals.monthIncome,
    monthExpense: totals.monthExpense,
    alerts,
    budgets,
    recentTransactions,
  };
}
