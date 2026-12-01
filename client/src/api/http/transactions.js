import { request } from '../client';

export function getAll(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      qs.set(key, String(val));
    }
  });
  const query = qs.toString();
  return request(`/transactions${query ? `?${query}` : ''}`);
}

export function getById(id) {
  return request(`/transactions/${id}`);
}

export function create(payload) {
  return request('/transactions', {
    method: 'POST',
    body: payload,
  });
}

export function update(id, payload) {
  return request(`/transactions/${id}`, {
    method: 'PUT',
    body: payload,
  });
}

export function remove(id) {
  return request(`/transactions/${id}`, {
    method: 'DELETE',
  });
}
