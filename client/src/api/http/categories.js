import { request } from '../client';

export function getAll() {
  return request('/categories');
}

export function create({ name, type }) {
  return request('/categories', {
    method: 'POST',
    body: { name, type },
  });
}

export function update(id, { name, type }) {
  return request(`/categories/${id}`, {
    method: 'PUT',
    body: { name, type },
  });
}

export function remove(id) {
  return request(`/categories/${id}`, {
    method: 'DELETE',
  });
}
