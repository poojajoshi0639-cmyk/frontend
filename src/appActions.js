import { login, updateProfile } from './api/authApi';
import * as attendanceApi from './api/attendanceApi';
import * as employeeApi from './api/employeeApi';
import * as locationApi from './api/locationApi';
import * as shiftApi from './api/shiftApi';
import { localDateKey } from './utils/date';

export function createAppActions(context) {
  const {
    user, username, password, setUser, setUsername, setPassword, setError,
    setRecordsLoading, recordLoadCount, runRecordLoad, setSelectedLocationId, setSelectedDate,
    selectedDate, selectedLocationId,
    loadEmployeeData, loadAdminWorkspace, fetchOrganizationEmployees,
    fetchEmployees, fetchDeletedUsers, fetchLocations, fetchShifts,
    setAttendance, setAttendanceHistory
  } = context;

  return {
    handleLogin: async (event) => {
      event.preventDefault();
      setError('');
      setRecordsLoading(true);
      try {
        const data = await login({ username, password });
        const sessionUser = { ...data.user, token: data.token };
        const defaultLocationId = sessionUser.role === 'admin' && sessionUser.locationId ? String(sessionUser.locationId) : '';
        const loginDate = localDateKey(new Date(), sessionUser.locationTimeZone);
        setUser(sessionUser);
        setSelectedLocationId(defaultLocationId);
        setSelectedDate(loginDate);
        if (data.user.role === 'employee') {
          await loadEmployeeData(data.user.id, data.token, sessionUser.locationTimeZone);
        } else {
          await loadAdminWorkspace(data.token, loginDate, defaultLocationId);
          if (data.user.role === 'superadmin') await fetchOrganizationEmployees(data.token);
        }
      } catch (error) {
        setError(error.message || 'Cannot connect to server. Ensure backend is running.');
        if (recordLoadCount.current === 0) setRecordsLoading(false);
      }
    },
    handleCheckIn: async () => {
      try {
        await runRecordLoad(async () => {
          const data = await attendanceApi.checkIn(user.token);
          setAttendance(data.data);
          setAttendanceHistory(await attendanceApi.getAttendanceHistory(user.token, user.id));
        });
      } catch (error) {
        setError(error.message || 'Check-in failed');
      }
    },
    handleCheckOut: async () => {
      try {
        await runRecordLoad(async () => {
          const data = await attendanceApi.checkOut(user.token);
          setAttendance(data.data);
          setAttendanceHistory(await attendanceApi.getAttendanceHistory(user.token, user.id));
        });
      } catch (error) {
        setError(error.message || 'Check-out failed');
      }
    },
    handleAddEmployee: async (employeeData) => {
      const data = await employeeApi.createEmployee(user.token, employeeData);
      await fetchEmployees(user.token);
      await fetchDeletedUsers(user.token);
      if (user.role === 'superadmin') await fetchOrganizationEmployees(user.token);
      return data;
    },
    handleDeleteEmployee: async (employeeId) => {
      const data = await employeeApi.deleteEmployee(user.token, employeeId);
      await fetchEmployees(user.token);
      await fetchDeletedUsers(user.token);
      if (user.role === 'superadmin') await fetchOrganizationEmployees(user.token);
      return data;
    },
    handleRestoreUser: async (userId) => {
      const data = await employeeApi.restoreUser(user.token, userId);
      await fetchEmployees(user.token);
      await fetchDeletedUsers(user.token);
      if (user.role === 'superadmin') await fetchOrganizationEmployees(user.token);
      return data;
    },
    handleUpdateEmployee: async (employeeId, employeeData) => {
      const data = await employeeApi.updateEmployee(user.token, employeeId, employeeData);
      await fetchEmployees(user.token);
      return data;
    },
    handleAddAdmin: async (adminData) => {
      const data = await employeeApi.createAdmin(user.token, adminData);
      await fetchEmployees(user.token);
      if (user.role === 'superadmin') await fetchOrganizationEmployees(user.token);
      return data;
    },
    handleUpdateAdmin: async (adminId, adminData) => {
      const data = await employeeApi.updateAdmin(user.token, adminId, adminData);
      await fetchEmployees(user.token);
      if (user.role === 'superadmin') await fetchOrganizationEmployees(user.token);
      return data;
    },
    handleUpdateProfile: async (profileData) => {
      const data = await updateProfile(user.token, profileData);
      setUser((currentUser) => ({ ...currentUser, ...data }));
      return data;
    },
    handleAddLocation: async (locationData) => {
      const data = await locationApi.createLocation(user.token, locationData);
      await fetchLocations(user.token);
      return data;
    },
    handleDeleteLocation: async (locationId, reassignToLocationId) => {
      const result = await locationApi.deleteLocation(user.token, locationId, reassignToLocationId);
      if (String(selectedLocationId) === String(locationId)) setSelectedLocationId('');
      await fetchLocations(user.token);
      return result;
    },
    handleDeleteAdmin: async (adminId) => {
      const data = await employeeApi.deleteAdmin(user.token, adminId);
      await fetchEmployees(user.token);
      if (user.role === 'superadmin') await fetchOrganizationEmployees(user.token);
      return data;
    },
    handleCreateShift: async (shiftData) => {
      const result = await shiftApi.createShift(user.token, shiftData);
      await fetchShifts(user.token);
      return result;
    },
    handleDeleteShift: async (shiftId) => {
      const result = await shiftApi.deleteShift(user.token, shiftId);
      await Promise.all([fetchShifts(user.token), fetchOrganizationEmployees(user.token), fetchEmployees(user.token)]);
      return result;
    },
    handleAssignUser: async (userId, assignment) => {
      const result = await shiftApi.assignUser(user.token, userId, assignment);
      await Promise.all([fetchOrganizationEmployees(user.token), fetchEmployees(user.token)]);
      return result;
    }
  };
}