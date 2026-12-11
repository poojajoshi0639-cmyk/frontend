import { request } from './client';

export function getBranding() {
  return request('/organization/branding');
}

export function getTimeZones() {
  return request('/organization/time-zones');
}

export function getCountries() {
  return request('/organization/countries');
}

export function getOrganizationSettings(token) {
  return request('/organization/settings', { token });
}

export function updateOrganizationSettings(token, settings) {
  return request('/organization/settings', { method: 'PUT', token, body: settings });
}