import { request } from './client';

export function login(credentials) {
  return request('/login', { method: 'POST', body: credentials });
}

export function updateProfile(token, profileData) {
  return request('/profile', { method: 'PUT', token, body: profileData });
}
