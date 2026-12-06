import { request } from './client';

// All options are optional: from / to are 'YYYY-MM-DD' strings,
// page starts at 1 and limit is the page size (the API defaults to 10).
// Returns { readings, pagination: { page, limit, total, totalPages } }.
export function getReadings({ from, to, page, limit } = {}) {
  return request('/readings', { query: { from, to, page, limit } });
}

export function createReading(reading) {
  return request('/readings', { method: 'POST', body: reading });
}

export function updateReading(id, reading) {
  return request(`/readings/${id}`, { method: 'PUT', body: reading });
}

export function deleteReading(id) {
  return request(`/readings/${id}`, { method: 'DELETE' });
}
