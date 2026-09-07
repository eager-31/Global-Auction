import { apiRequest } from './apiClient.js';

export function register({ username, email, password }) {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: { username, email, password },
  });
}

export function login({ email, password }) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
}
