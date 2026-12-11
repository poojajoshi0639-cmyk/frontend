import { request } from './client';

export function getEmployees(token, locationId) {
  return request('/employees', { token, params: { locationId } });
}

export function createEmployee(token, employeeData) {
  return request('/employees', { method: 'POST', token, body: employeeData });
}

export function updateEmployee(token, employeeId, employeeData) {
  return request(`/employees/${employeeId}`, { method: 'PUT', token, body: employeeData });
}

export function deleteEmployee(token, employeeId) {
  return request(`/employees/${employeeId}`, { method: 'DELETE', token });
}

export function getDeletedUsers(token) {
  return request('/users/deleted', { token });
}

export function restoreUser(token, userId) {
  return request(`/users/${userId}/restore`, { method: 'PATCH', token });
}

export function createAdmin(token, adminData) {
  return request('/admins', { method: 'POST', token, body: adminData });
}

export function updateAdmin(token, adminId, adminData) {
  return request(`/admins/${adminId}`, { method: 'PUT', token, body: adminData });
}

export function deleteAdmin(token, adminId) {
  return request(`/admins/${adminId}`, { method: 'DELETE', token });
}
 
export function addProfileDocument(token, document) {
  return request('/profile/documents', { method: 'POST', token, body: document });
}

export function getProfileDocuments(token, userId) {
  return request(`/users/${userId}/documents`, { token });
}

export function getProfileDocument(token, userId, documentId) {
  return request(`/users/${userId}/documents/${documentId}`, { token });
}
