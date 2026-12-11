import { request } from './client';

export function createLeaveRequest(token, leaveData) {
  return request('/leave', { method: 'POST', token, body: leaveData });
}

export function getMyLeaveRequests(token) {
  return request('/leave/mine', { token });
}

export function getLeaveInbox(token) {
  return request('/leave/inbox', { token });
}

export function getLeaveHistory(token) {
  return request('/leave/history', { token });
}

export function getLeaveNotifications(token) {
  return request('/leave/notifications', { token });
}

export function decideLeaveRequest(token, requestId, decision, reviewerReason) {
  return request(`/leave/${requestId}/decision`, {
    method: 'PATCH',
    token,
    body: { decision, reviewerReason }
  });
}