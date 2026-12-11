import * as attendanceApi from './api/attendanceApi';
import * as employeeApi from './api/employeeApi';
import * as locationApi from './api/locationApi';
import * as shiftApi from './api/shiftApi';

export function createWorkspaceLoaders(context) {
  const {
    user, runRecordLoad, selectedLocationId, attendanceRole,
    setAdminLogs, setEmployees, setDeletedUsers, setOrganizationUsers,
    setOrganizationEmployees, setShifts, setLocations, setSelectedLocationId
  } = context;

  const fetchAdminLogs = async (date, token, locationId = selectedLocationId, role = attendanceRole, silent = false) => runRecordLoad(async () => {
    const requestedLocationId = user?.role === 'superadmin' && role === 'admin' ? '' : locationId;
    setAdminLogs(await attendanceApi.getAdminLogs(token, date, requestedLocationId, role));
  }, !silent);

  const fetchEmployees = async (token, locationId = selectedLocationId) => runRecordLoad(async () => {
    setEmployees(await employeeApi.getEmployees(token, locationId));
  });

  const fetchDeletedUsers = async (token) => runRecordLoad(async () => {
    setDeletedUsers(await employeeApi.getDeletedUsers(token));
  });

  const fetchOrganizationEmployees = async (token) => runRecordLoad(async () => {
    const data = await employeeApi.getEmployees(token);
    setOrganizationUsers(data);
    setOrganizationEmployees(data.filter((entry) => entry.role === 'employee'));
  });

  const fetchShifts = async (token) => runRecordLoad(async () => {
    setShifts(await shiftApi.getShifts(token));
  });

  const fetchLocations = async (token) => runRecordLoad(async () => {
    const data = await locationApi.getLocations(token);
    setLocations(data);
    if (selectedLocationId && data.some((location) => String(location.id) === String(selectedLocationId))) return;
    if (user && user.role === 'admin' && user.locationId) {
      setSelectedLocationId(String(user.locationId));
      return;
    }
    if (user && user.role === 'superadmin') {
      setSelectedLocationId('');
      return;
    }
    if (data.length > 0) {
      const defaultLocation = data.find((location) => location.name.toLowerCase() === 'main office') || data[0];
      setSelectedLocationId(String(defaultLocation.id));
    }
  });

  return { fetchAdminLogs, fetchEmployees, fetchDeletedUsers, fetchOrganizationEmployees, fetchShifts, fetchLocations };
}