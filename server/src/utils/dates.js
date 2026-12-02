/**
 * Helpers pentru date în format "YYYY-MM-DD", calculate în ora locală a serverului
 * (aceleași reguli ca în client/src/utils/dates.js).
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

/** Ziua `day` din luna dată, limitată la ultima zi a lunii (ex. 31 -> 30 în noiembrie). */
export function makeDateInMonth(year, monthIndex, day) {
  const maxDay = new Date(year, monthIndex + 1, 0).getDate();
  return toISODate(new Date(year, monthIndex, Math.min(day, maxDay)));
}

/** true dacă stringul e o dată calendaristică reală în format YYYY-MM-DD (respinge 2026-02-30). */
export function isValidISODate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

/** "2026-11-09" -> "09.11.2026" (ca formatDate din client). */
export function formatDateRo(isoDate) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '-';
  const [y, m, d] = isoDate.split('-');
  return `${d}.${m}.${y}`;
}
