import { request } from '../client';

export function register({ email, password }) {
  return request('/auth/register', {
    method: 'POST',
    body: { email, password },
  });
}

export function verify({ email, code }) {
  return request('/auth/verify', {
    method: 'POST',
    body: { email, code },
  });
}

export function resendCode({ email }) {
  return request('/auth/resend-code', {
    method: 'POST',
    body: { email },
  });
}

export function login({ email, password }) {
  return request('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
}
