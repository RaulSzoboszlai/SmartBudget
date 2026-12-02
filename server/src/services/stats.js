import { pool } from '../db/pool.js';
import { buildTransactionsCsv } from '../utils/csv.js';
import * as transactionsService from './transactions.js';

const round2 = (n) => Math.round(n * 100) / 100;

/** GET /stats?from&to. Exclude tranzacțiile din profiluri. */
export async function get(userId, { from, to }) {
  const params = [userId, from, to];
  const where = 't.user_id = ? AND t.profile_id IS NULL AND t.date BETWEEN ? AND ?';

  const [[summary]] = await pool.query(
    `SELECT COUNT(*) AS count,
            COALESCE(SUM(CASE WHEN t.type = 'income' THEN t.amount END), 0) AS income,
            COALESCE(SUM(CASE WHEN t.type = 'expense' THEN t.amount END), 0) AS expense
     FROM transactions t WHERE ${where}`,
    params
  );

  // O tranzacție cu mai multe categorii intră în fiecare categorie a ei.
  const [catRows] = await pool.query(
    `SELECT c.id AS categoryId, c.name, SUM(t.amount) AS total
     FROM transactions t
     JOIN transaction_categories tc ON tc.transaction_id = t.id
     JOIN categories c ON c.id = tc.category_id
     WHERE ${where} AND t.type = 'expense'
     GROUP BY c.id, c.name
     ORDER BY total DESC, c.name`,
    params
  );
  const sumTotals = catRows.reduce((s, r) => s + r.total, 0);
  const byCategory = catRows.map((r) => ({
    categoryId: r.categoryId,
    name: r.name,
    total: r.total,
    percent: sumTotals > 0 ? Math.round((r.total / sumTotals) * 100) : 0,
  }));

  const [byDay] = await pool.query(
    `SELECT t.date,
            COALESCE(SUM(CASE WHEN t.type = 'income' THEN t.amount END), 0) AS income,
            COALESCE(SUM(CASE WHEN t.type = 'expense' THEN t.amount END), 0) AS expense
     FROM transactions t WHERE ${where}
     GROUP BY t.date
     ORDER BY t.date`,
    params
  );

  return {
    summary: {
      income: summary.income,
      expense: summary.expense,
      difference: round2(summary.income - summary.expense),
      count: summary.count,
    },
    byCategory,
    byDay,
  };
}

/** Conținutul CSV pentru /export/csv?from&to. */
export async function exportCsv(userId, { from, to }) {
  const transactions = await transactionsService.inRange(userId, from, to);
  return buildTransactionsCsv(transactions);
}
