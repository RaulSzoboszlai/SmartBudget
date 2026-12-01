const roNumberFormatter = new Intl.NumberFormat('ro-RO', {
  maximumFractionDigits: 2,
});

const MONTHS_RO = [
  'Ianuarie',
  'Februarie',
  'Martie',
  'Aprilie',
  'Mai',
  'Iunie',
  'Iulie',
  'August',
  'Septembrie',
  'Octombrie',
  'Noiembrie',
  'Decembrie',
];

export function formatNumber(value) {
  return roNumberFormatter.format(Number(value) || 0);
}

export function formatLei(value) {
  return `${formatNumber(value)} lei`;
}

export function formatSignedLei(value, type) {
  const num = Number(value) || 0;
  const isIncome = type ? type === 'income' : num >= 0;
  const prefix = isIncome ? '+ ' : '- ';
  return `${prefix}${formatLei(Math.abs(num))}`;
}

export function formatDate(isoDate) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return '-';
  }
  const [y, m, d] = isoDate.split('-');
  return `${d}.${m}.${y}`;
}

export function formatDateShort(isoDate) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return '';
  }
  const [, m, d] = isoDate.split('-');
  return `${d}.${m}`;
}

export function formatDateRange(startDate, endDate) {
  if (!startDate || !endDate) return '-';
  const [sy, sm, sd] = startDate.split('-');
  const [ey, em, ed] = endDate.split('-');
  if (sy === ey && sm === em) {
    return `${sd}-${ed}.${sm}.${sy}`;
  }
  return `${formatDate(startDate)} - ${formatDate(endDate)}`;
}

export function formatMonthYear(date = new Date()) {
  return `${MONTHS_RO[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatFrequency(freq) {
  const map = {
    daily: 'zilnic',
    weekly: 'săptămânal',
    monthly: 'lunar',
    yearly: 'anual',
  };
  return map[freq] || freq || '';
}

export function formatFrequencyCapitalized(freq) {
  const map = {
    daily: 'Zilnic',
    weekly: 'Săptămânal',
    monthly: 'Lunar',
    yearly: 'Anual',
  };
  return map[freq] || freq || '';
}
