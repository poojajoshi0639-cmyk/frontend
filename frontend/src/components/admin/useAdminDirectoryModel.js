import { localDateKey } from '../../utils/date';

export default function useAdminDirectoryModel({
  adminLogs, employees, locations, selectedLocationId, attendanceFilter,
  directoryRole, employeeLocationSearch, managementAction, deleteSearch,
  adminAttendance, selectedDate
}) {
  const reportCount = adminLogs.filter((log) => log.arrivalStatus === 'Late').length;
  const checkedInEmployees = Array.from(new Map(adminLogs.filter((log) => log.attendanceStatus === 'Present').map((log) => [log.userId || log.name, log])).values());
  const activeCount = checkedInEmployees.length;
  const absentCount = adminLogs.filter((log) => log.attendanceStatus === 'Absent').length;
  const locationEmployeeDirectory = employees.filter((employee) => employee.role === 'employee' && (!selectedLocationId || String(employee.locationId) === String(selectedLocationId)));
  const presentLocationEmployees = adminLogs.filter((log) => log.attendanceStatus === 'Present');
  const locationsById = new Map(locations.map((location) => [String(location.id), location]));
  const locationAttendanceGroups = Array.from(presentLocationEmployees.reduce((groups, employee) => {
    const locationKey = employee.locationId != null ? String(employee.locationId) : `name:${employee.locationName || 'unassigned'}`;
    if (!groups.has(locationKey)) {
      groups.set(locationKey, {
        location: locationsById.get(locationKey) || { id: locationKey, name: employee.locationName || 'Unassigned location' },
        presentEmployees: []
      });
    }
    groups.get(locationKey).presentEmployees.push(employee);
    return groups;
  }, new Map()).values());
  const presentEmployeeIds = new Set(presentLocationEmployees.map((employee) => String(employee.userId)));
  const absentLocationEmployees = locationEmployeeDirectory.filter((employee) => !presentEmployeeIds.has(String(employee.id)));
  const visibleLogs = attendanceFilter === 'all'
    ? adminLogs
    : attendanceFilter === 'Present'
      ? adminLogs.filter((log) => log.attendanceStatus === 'Present')
      : attendanceFilter === 'Late'
        ? adminLogs.filter((log) => log.arrivalStatus === 'Late')
        : adminLogs.filter((log) => log.attendanceStatus === 'Absent');
  const directoryEmployees = employees.filter((employee) => {
    if (employee.role !== directoryRole) return false;
    if (directoryRole !== 'employee' || !employeeLocationSearch.trim()) return true;
    return String(employee.locationName || '').toLowerCase().includes(employeeLocationSearch.trim().toLowerCase());
  });
  const locationAdmins = employees.filter((employee) => employee.role === 'admin' && (!selectedLocationId || String(employee.locationId) === String(selectedLocationId)));
  const managementEmployees = employees.filter((employee) => {
    const selectedRole = managementAction === 'delete-admin' ? 'admin' : 'employee';
    const searchValue = deleteSearch.toLowerCase();
    return employee.role === selectedRole && [employee.name, employee.username, employee.position].some((value) => String(value || '').toLowerCase().includes(searchValue));
  });
  const isTodaySelected = selectedDate === localDateKey();
  const adminStatusLabel = adminAttendance.activeSessionStartedAt ? 'Currently working' : adminAttendance.sessionCount ? 'Shift completed' : 'Not checked in';

  return {
    reportCount,
    checkedInEmployees,
    activeCount,
    absentCount,
    locationEmployeeDirectory,
    locationLogs: adminLogs,
    presentLocationEmployees,
    absentLocationEmployees,
    locationAttendanceGroups,
    visibleLogs,
    directoryEmployees,
    locationAdmins,
    managementEmployees,
    isTodaySelected,
    adminStatusLabel
  };
}