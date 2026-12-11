import { request } from './client';

export function getLocations(token) {
  return request('/locations', { token });
}

export function createLocation(token, locationData) {
  return request('/locations', { method: 'POST', token, body: locationData });
}

export function updateLocationTimeZone(token, locationId, timeZoneData) {
  return request(`/locations/${locationId}/time-zone`, { method: 'PUT', token, body: timeZoneData });
}

export function deleteLocation(token, locationId, reassignToLocationId) {
  return request(`/locations/${locationId}`, {
    method: 'DELETE',
    token,
    body: { reassignToLocationId }
  });
}

export function searchLocations(token, query) {
  return request('/locations/search', { token, params: { q: query } });
}
