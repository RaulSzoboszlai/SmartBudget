import { downloadCsv, request } from '../client';

export function get({ from, to }) {
  const qs = new URLSearchParams({ from, to });
  return request(`/stats?${qs.toString()}`);
}

export function exportCsv({ from, to }) {
  const qs = new URLSearchParams({ from, to });
  return downloadCsv(`/export/csv?${qs.toString()}`, `smartbudget_${from}_${to}.csv`);
}
