import { request } from './client';

export function getAttendanceStatus(token, userId, date) {
  return request(`/attendance/status/${userId}`, { token, params: { date } });
}

export function getAttendanceHistory(token, userId) {
  return request(`/attendance/history/${userId}`, { token });
}

export function getSelfReport(token, userId) {
  return request(`/attendance/report/${userId}`, { token });
}

export function checkIn(token) {
  return request('/attendance/checkin', { method: 'POST', token, body: {} });
}

export function checkOut(token) {
  return request('/attendance/checkout', { method: 'POST', token, body: {} });
}

export function getAdminLogs(token, date, locationId, role = 'employee') {
  return request('/admin/logs', { token, params: { date, locationId, role } });
}

export function getEmployeeReport(token, employeeId, startDate, endDate) {
  return request(`/employees/${employeeId}/report`, { token, params: { startDate, endDate } });
}

export function getAdminReport(token, adminId, startDate, endDate) {
  return request(`/admins/${adminId}/report`, { token, params: { startDate, endDate } });
}

export function createRegularizationRequest(token, requestData) {
  return request('/attendance/regularization', { method: 'POST', token, body: requestData });
}

export function getMyRegularizationRequests(token) {
  return request('/attendance/regularization/mine', { token });
}

export function getRegularizationInbox(token) {
  return request('/attendance/regularization/inbox', { token });
}

export function getRegularizationNotifications(token) {
  return request('/attendance/regularization/notifications', { token });
}

export function reviewRegularizationRequest(token, requestId, decisionData) {
  return request(`/attendance/regularization/${requestId}/decision`, {
    method: 'PATCH',
    token,
    body: decisionData
  });
}

export function getRegularizationAttachment(token, requestId) {
  return request(`/attendance/regularization/${requestId}/attachment`, { token });
}
