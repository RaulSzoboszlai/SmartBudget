import { request } from '../client';

export function getAll() {
  return request('/budgets');
}

export function getById(id) {
  return request(`/budgets/${id}`);
}

export function create(payload) {
  return request('/budgets', {
    method: 'POST',
    body: payload,
  });
}

export function update(id, payload) {
  return request(`/budgets/${id}`, {
    method: 'PUT',
    body: payload,
  });
}

export function remove(id) {
  return request(`/budgets/${id}`, {
    method: 'DELETE',
  });
}
