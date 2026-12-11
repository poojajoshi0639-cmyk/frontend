import { request } from './client';

export function getPublicHolidays(token, year) {
  return request('/public-holidays', { token, params: { year } });
}

export function createPublicHoliday(token, holiday) {
  return request('/public-holidays', { method: 'POST', token, body: holiday });
}

export function deletePublicHoliday(token, holidayId) {
  return request(`/public-holidays/${holidayId}`, { method: 'DELETE', token });
}