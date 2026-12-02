import { formatDateRo } from './dates.js';

/** Pune ghilimele în jurul valorilor cu virgulă, ghilimele sau newline; dublează ghilimelele. */
export function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

const round2 = (n) => Math.round(n * 100) / 100;

/**
 * Generează CSV-ul de export, identic cu cel din mock (client/src/api/mock/stats.js):
 * BOM, antet, rânduri (dată dd.mm.yyyy, Venit/Cheltuială, sumă cu semn), linie goală, sinteză.
 * @param {Array} transactions tranzacții în forma API, sortate crescător după dată
 */
export function buildTransactionsCsv(transactions) {
  const lines = ['Data,Tip,Descriere,Categorii,Suma'];
  let income = 0;
  let expense = 0;

  for (const tx of transactions) {
    if (tx.type === 'income') income += tx.amount;
    else expense += tx.amount;

    const tip = tx.type === 'income' ? 'Venit' : 'Cheltuială';
    const cats = tx.categories.map((c) => c.name).join('; ');
    const signedAmount = tx.type === 'income' ? tx.amount : -tx.amount;

    lines.push(
      [
        escapeCsvCell(formatDateRo(tx.date)),
        escapeCsvCell(tip),
        escapeCsvCell(tx.description),
        escapeCsvCell(cats),
        escapeCsvCell(signedAmount),
      ].join(',')
    );
  }

  income = round2(income);
  expense = round2(expense);

  lines.push('');
  lines.push(`Venituri,,,,${income}`);
  lines.push(`Cheltuieli,,,,${expense}`);
  lines.push(`Diferență,,,,${round2(income - expense)}`);

  return '﻿' + lines.join('\r\n');
}
