import React, { useEffect, useRef, useState } from 'react';
import './styles/theme.css';
import AppViews from './components/AppViews';
import { createAppActions } from './appActions';
import { emptyAttendance, getStoredUser } from './appState';
import useRecordLoading from './useRecordLoading';
import useAppNotifications from './useAppNotifications';
import useOrganizationSettings from './useOrganizationSettings';
import { createWorkspaceLoaders } from './workspaceLoaders';
import * as attendanceApi from './api/attendanceApi';
import { localDateKey } from './utils/date';

function App() {
  const [user, setUser] = useState(getStoredUser);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [attendance, setAttendance] = useState(emptyAttendance);
  const [attendanceHistory, setAttendanceHistory] = useState([]);
  const [locationPresence, setLocationPresence] = useState([]);
  const [adminLogs, setAdminLogs] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [deletedUsers, setDeletedUsers] = useState([]);
  const [organizationEmployees, setOrganizationEmployees] = useState([]);
  const [organizationUsers, setOrganizationUsers] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [locations, setLocations] = useState([]);
  const [selectedLocationId, setSelectedLocationId] = useState('');
  const [selectedDate, setSelectedDate] = useState(localDateKey());
  const [attendanceRole, setAttendanceRole] = useState('employee');
  const [employeeReport, setEmployeeReport] = useState(null);
  const [employeeReportError, setEmployeeReportError] = useState('');
  const [reportStartDate, setReportStartDate] = useState('');
  const [reportEndDate, setReportEndDate] = useState('');
  const { recordsLoading, setRecordsLoading, recordLoadCount, runRecordLoad } = useRecordLoading();
  const [reportLoading, setReportLoading] = useState(false);
  const employeeDataLoaded = useRef(false);
  const { regularizationNotifications, leaveNotifications } = useAppNotifications(user);
  const {
    branding: companyBranding,
    settings: organizationSettings,
    settingsLoading: organizationSettingsLoading,
    settingsError: organizationSettingsError,
    timeZones: organizationTimeZones,
    countries: organizationCountries,
    saveSettings: saveOrganizationSettings
  } = useOrganizationSettings(user);

  useEffect(() => {
    if (user) window.localStorage.setItem('attendance-user', JSON.stringify(user));
    else window.localStorage.removeItem('attendance-user');
  }, [user]);

  const loadEmployeeData = async (userId, token, timeZone) => {
    return runRecordLoad(async () => {
      const [status, history, presence] = await Promise.all([
        attendanceApi.getAttendanceStatus(token, userId),
        attendanceApi.getAttendanceHistory(token, userId),
        attendanceApi.getAdminLogs(token, localDateKey(new Date(), timeZone), null, 'employee')
      ]);
      setAttendance(status);
      setAttendanceHistory(history);
      setLocationPresence(presence);
      employeeDataLoaded.current = true;
    });
  };

  const {
    fetchAdminLogs, fetchEmployees, fetchDeletedUsers,
    fetchOrganizationEmployees, fetchShifts, fetchLocations
  } = createWorkspaceLoaders({
    user, runRecordLoad, selectedLocationId, attendanceRole,
    setAdminLogs, setEmployees, setDeletedUsers, setOrganizationUsers,
    setOrganizationEmployees, setShifts, setLocations, setSelectedLocationId
  });

  const fetchEmployeeReport = async (employeeId, token, startDate = reportStartDate, endDate = reportEndDate, role = 'employee') => {
    setEmployeeReport(null);
    setEmployeeReportError('');
    setReportLoading(true);
    try {
      return await runRecordLoad(async () => {
        const fetchReport = role === 'admin' ? attendanceApi.getAdminReport : attendanceApi.getEmployeeReport;
        setEmployeeReport(await fetchReport(token, employeeId, startDate, endDate));
        return true;
      });
    } catch (err) {
      setEmployeeReportError(err.message || 'Unable to load the attendance report.');
      return false;
    } finally {
      setReportLoading(false);
    }
  };

  const loadAdminWorkspace = async (token, date = selectedDate, locationId = '', role = attendanceRole) => {
    await Promise.all([
      fetchAdminLogs(date, token, locationId, role),
      fetchEmployees(token, locationId),
      fetchDeletedUsers(token),
      fetchLocations(token)
    ]);
  };

  const actions = createAppActions({
    user, username, password, setUser, setUsername, setPassword, setError,
    setRecordsLoading, recordLoadCount, runRecordLoad, setSelectedLocationId, setSelectedDate,
    selectedDate, selectedLocationId,
    loadEmployeeData, loadAdminWorkspace, fetchOrganizationEmployees,
    fetchEmployees, fetchDeletedUsers, fetchLocations, fetchShifts,
    setAttendance, setAttendanceHistory
  });

  useEffect(() => {
    if (user && ['admin', 'superadmin'].includes(user.role) && user.token) {
      loadAdminWorkspace(user.token, selectedDate, selectedLocationId, attendanceRole).catch((err) => setError(err.message));
      const refreshLogs = () => fetchAdminLogs(selectedDate, user.token, selectedLocationId, attendanceRole, true).catch((err) => setError(err.message));
      const timer = window.setInterval(refreshLogs, 60_000);
      fetchShifts(user.token).catch((err) => setError(err.message));
      if (user.role === 'superadmin') {
        fetchOrganizationEmployees(user.token).catch((err) => setError(err.message));
      }
      return () => window.clearInterval(timer);
    }
    return undefined;
  }, [selectedDate, user, selectedLocationId, attendanceRole]);

  useEffect(() => {
    if (!user || user.role !== 'employee' || !user.token) return undefined;
    const refreshAttendance = async () => {
      try {
        await runRecordLoad(async () => {
          const [status, history, presence] = await Promise.all([
            attendanceApi.getAttendanceStatus(user.token, user.id),
            attendanceApi.getAttendanceHistory(user.token, user.id),
            attendanceApi.getAdminLogs(user.token, localDateKey(new Date(), user.locationTimeZone), null, 'employee')
          ]);
          setAttendance(status);
          setAttendanceHistory(history);
          setLocationPresence(presence);
          employeeDataLoaded.current = true;
        }, !employeeDataLoaded.current);
      } catch (err) {
        setError(err.message || 'Unable to refresh attendance status.');
      }
    };
    refreshAttendance();
    const timer = window.setInterval(refreshAttendance, 60_000);
    return () => window.clearInterval(timer);
  }, [user]);

  const handleLogout = () => {
    setUser(null);
    setUsername('');
    setPassword('');
    setAttendance(emptyAttendance);
    setAttendanceHistory([]);
    setAdminLogs([]);
    setEmployees([]);
    setOrganizationEmployees([]);
    setOrganizationUsers([]);
    setShifts([]);
    setLocations([]);
    setSelectedLocationId('');
    setAttendanceRole('employee');
    setEmployeeReport(null);
    setEmployeeReportError('');
    setReportStartDate('');
    setReportEndDate('');
  };

  const viewProps = {
    user, username, password, setUsername, setPassword, error, recordsLoading,
    attendance, attendanceHistory, locationPresence, regularizationNotifications,
    leaveNotifications, selectedDate, setSelectedDate, attendanceRole,
    setAttendanceRole, adminLogs, employees, organizationEmployees,
    organizationUsers, shifts, locations, selectedLocationId, setSelectedLocationId,
    employeeReport, employeeReportError, reportLoading, fetchEmployeeReport,
    reportStartDate, setReportStartDate, reportEndDate, setReportEndDate,
    deletedUsers, fetchAdminLogs, fetchLocations, actions, handleLogout, companyBranding,
    organizationSettings, organizationSettingsLoading, organizationSettingsError,
    organizationTimeZones, organizationCountries, saveOrganizationSettings
  };

  return <AppViews {...viewProps} />;
}

export default App;
