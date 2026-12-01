import { request } from '../client';

export function get() {
  return request('/dashboard');
}
