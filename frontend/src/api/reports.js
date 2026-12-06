import { request } from './client';

// Daily, month-to-date and previous-month reports for a 'YYYY-MM-DD' date
export function getReports(date) {
  return request('/reports', { query: { date } });
}
