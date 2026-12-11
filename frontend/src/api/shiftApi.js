import { request } from './client';

export function getShifts(token) {
  return request('/shifts', { token });
}

export function createShift(token, shiftData) {
  return request('/shifts', { method: 'POST', token, body: shiftData });
}

export function deleteShift(token, shiftId) {
  return request(`/shifts/${shiftId}`, { method: 'DELETE', token });
}

export function assignUser(token, userId, assignment) {
  return request(`/users/${userId}/assignment`, { method: 'PUT', token, body: assignment });
}