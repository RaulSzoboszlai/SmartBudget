/**
 * Pure date helpers using local time to avoid UTC off-by-one shifts.
 */

export function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayISO() {
  return toISODate(new Date());
}

export function getCurrentMonthRange(refDate = new Date()) {
  const start = new Date(refDate.getFullYear(), refDate.getMonth(), 1);
  const end = new Date(refDate.getFullYear(), refDate.getMonth() + 1, 0);
  return { from: toISODate(start), to: toISODate(end) };
}

export function getCurrentWeekRange(refDate = new Date()) {
  const day = refDate.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const start = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate() + diffToMonday);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
  return { from: toISODate(start), to: toISODate(end) };
}

export function getLast3MonthsRange(refDate = new Date()) {
  const start = new Date(refDate.getFullYear(), refDate.getMonth() - 2, 1);
  const end = new Date(refDate.getFullYear(), refDate.getMonth() + 1, 0);
  return { from: toISODate(start), to: toISODate(end) };
}

export function getCurrentYearRange(refDate = new Date()) {
  const year = refDate.getFullYear();
  return { from: `${year}-01-01`, to: `${year}-12-31` };
}

export function addFrequencyToDate(isoDate, frequency) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return getTodayISO();
  }
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  if (frequency === 'daily') {
    date.setDate(date.getDate() + 1);
  } else if (frequency === 'weekly') {
    date.setDate(date.getDate() + 7);
  } else if (frequency === 'monthly') {
    date.setMonth(date.getMonth() + 1);
  } else if (frequency === 'yearly') {
    date.setFullYear(date.getFullYear() + 1);
  }
  return toISODate(date);
}
