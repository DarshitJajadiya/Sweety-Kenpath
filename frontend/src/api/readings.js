import { request } from './client';

// from / to are optional 'YYYY-MM-DD' strings
export function getReadings({ from, to } = {}) {
  return request('/readings', { query: { from, to } });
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
