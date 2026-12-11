import { useEffect, useState } from 'react';
import { searchLocations } from '../../api/locationApi';
import useAdminAttendance from './useAdminAttendance';
import useAdminDirectoryModel from './useAdminDirectoryModel';
import useAdminEditor from './useAdminEditor';

const CITY_SUGGESTIONS = [
  'Raipur', 'Bhilai', 'Durg', 'Bilaspur', 'Delhi', 'New Delhi', 'Gurugram', 'Noida',
  'Mumbai', 'Pune', 'Bengaluru', 'Hyderabad', 'Chennai', 'Kolkata', 'Ahmedabad',
  'Jaipur', 'Lucknow', 'Indore', 'Bhopal', 'Nagpur', 'Chandigarh', 'Kochi', 'Surat'
];

export default function useAdminViewModel(props) {
  const {
    user, attendanceRole, setAttendanceRole, adminLogs, employees, locations,
    selectedLocationId, selectedDate, handleAddEmployee, handleDeleteEmployee,
    handleUpdateEmployee, handleAddAdmin, handleUpdateAdmin, handleUpdateProfile,
    handleAddLocation, handleDeleteAdmin, token
  } = props;
  const [form, setForm] = useState({ name: '', position: '', username: '', password: '', age: '', employeeCode: '', locationId: '', role: 'employee', leaveEntitlements: { paid: 12, unpaid: 0, birthday: 1, paternity: 15 } });
  const [message, setMessage] = useState('');
  const [profileForm, setProfileForm] = useState({ name: user.name || '', position: user.position || '', username: user.username || '', age: user.age || '', password: '' });
  const [profileMessage, setProfileMessage] = useState('');
  const sectionKey = `attendance-admin-section-${user.id}`;
  const sections = ['overview', 'profile', 'locations', 'shifts', 'users', 'reports', 'employees', 'regularization', 'calendar', 'leave'];
  if (user.role === 'superadmin') sections.push('organization');
  const [activeSection, setActiveSection] = useState(() => {
    const savedSection = window.sessionStorage.getItem(sectionKey);
    return sections.includes(savedSection) ? savedSection : 'overview';
  });
  const [sectionHistory, setSectionHistory] = useState([]);
  const [reportEmployeeId, setReportEmployeeId] = useState('');
  const [reportEmployeeSearch, setReportEmployeeSearch] = useState('');
  const [reportTargetRole, setReportTargetRole] = useState('employee');
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [managementAction, setManagementAction] = useState('add-employee');
  const [attendanceFilter, setAttendanceFilter] = useState('all');
  const [directoryRole, setDirectoryRole] = useState('employee');
  const [isProfileEditing, setIsProfileEditing] = useState(false);
  const [deleteSearch, setDeleteSearch] = useState('');
  const [locationName, setLocationName] = useState('');
  const [locationSearch, setLocationSearch] = useState('');
  const [employeeLocationSearch, setEmployeeLocationSearch] = useState('');
  const [showOrganizationEmployees, setShowOrganizationEmployees] = useState(false);
  const [worldLocationSuggestions, setWorldLocationSuggestions] = useState([]);
  const editor = useAdminEditor({ handleUpdateEmployee, handleUpdateAdmin, setMessage });
  const {
    editingEmployee, setEditingEmployee, editingAdmin, setEditingAdmin, editForm,
    setEditForm, startEditingEmployee, startEditingAdmin, saveEmployee, saveAdmin
  } = editor;
  const attendanceModel = useAdminAttendance({ user, token, selectedDate });
  const {
    adminAttendance, adminAttendanceHistory, adminAttendanceLoading,
    adminAttendanceMessage, live, handleAdminCheckIn, handleAdminCheckOut
  } = attendanceModel;
  const directoryModel = useAdminDirectoryModel({
    adminLogs, employees, locations, selectedLocationId, attendanceFilter,
    directoryRole, employeeLocationSearch, managementAction, deleteSearch,
    adminAttendance, selectedDate
  });

  useEffect(() => window.sessionStorage.setItem(sectionKey, activeSection), [activeSection, sectionKey]);

  const navigateSection = (section) => {
    if (section === activeSection) return;
    if (section !== 'overview' && attendanceRole === 'admin') setAttendanceRole('employee');
    setSectionHistory((history) => [...history, activeSection]);
    setActiveSection(section);
  };

  const goBack = () => {
    const previousSection = sectionHistory[sectionHistory.length - 1] || 'overview';
    setSectionHistory((history) => history.slice(0, -1));
    setActiveSection(previousSection);
  };

  const availableLocationSuggestions = Array.from(new Set([
    ...locations.map((location) => location.name),
    ...CITY_SUGGESTIONS,
    ...worldLocationSuggestions.map((location) => location.name)
  ])).filter((location) => location.toLowerCase().includes(locationName.toLowerCase()));

  useEffect(() => {
    if (user.role !== 'superadmin' || locationName.trim().length < 2) {
      setWorldLocationSuggestions([]);
      return undefined;
    }
    const timer = window.setTimeout(async () => {
      try {
        setWorldLocationSuggestions(await searchLocations(token, locationName));
      } catch (error) {
        setWorldLocationSuggestions([]);
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [locationName, token, user.role]);

  const submitEmployee = async (event) => {
    event.preventDefault();
    setMessage('');
    try {
      if (managementAction === 'add-location') {
        await handleAddLocation(locationName);
        setLocationName('');
      } else if (managementAction === 'add-admin') {
        await handleAddAdmin(form);
      } else {
        await handleAddEmployee(form);
      }
      setForm({ name: '', position: '', username: '', password: '', age: '', employeeCode: '', locationId: '', role: 'employee', leaveEntitlements: { paid: 12, unpaid: 0, birthday: 1, paternity: 15 } });
      setMessage(managementAction === 'add-location' ? 'Location added successfully.' : managementAction === 'add-admin' ? 'Admin added successfully.' : 'Employee added successfully.');
    } catch (error) {
      setMessage(error.message || 'Unable to add employee.');
    }
  };

  const removeEmployee = async (employeeId) => {
    try {
      await handleDeleteEmployee(employeeId);
      setMessage('Employee removed successfully.');
    } catch (error) {
      setMessage(error.message || 'Unable to remove employee.');
    }
  };

  const removeAdmin = async (adminId) => {
    try {
      await handleDeleteAdmin(adminId);
      setMessage('Admin removed successfully.');
    } catch (error) {
      setMessage(error.message || 'Unable to remove admin.');
    }
  };

  const saveOwnProfile = async (event) => {
    event.preventDefault();
    setProfileMessage('');
    try {
      await handleUpdateProfile(profileForm);
      setProfileForm((current) => ({ ...current, password: '' }));
      setProfileMessage('Profile updated successfully.');
      setIsProfileEditing(false);
    } catch (error) {
      setProfileMessage(error.message || 'Unable to update profile.');
    }
  };

  const {
    reportCount, checkedInEmployees, activeCount, absentCount, locationEmployeeDirectory,
    locationLogs, presentLocationEmployees, absentLocationEmployees,
    locationAttendanceGroups, visibleLogs, directoryEmployees, locationAdmins,
    managementEmployees, isTodaySelected, adminStatusLabel
  } = directoryModel;

  return {
    form, setForm, message, setMessage, profileForm, setProfileForm, profileMessage,
    setProfileMessage, activeSection, setActiveSection, sectionHistory, navigateSection,
    goBack, reportEmployeeId, setReportEmployeeId,
    reportEmployeeSearch, setReportEmployeeSearch, reportTargetRole, setReportTargetRole,
    isReportOpen, setIsReportOpen, managementAction, setManagementAction,
    attendanceFilter, setAttendanceFilter, directoryRole, setDirectoryRole,
    editingEmployee, setEditingEmployee, editingAdmin, setEditingAdmin, editForm,
    setEditForm, adminAttendance, adminAttendanceHistory, adminAttendanceLoading,
    adminAttendanceMessage, isProfileEditing, setIsProfileEditing, deleteSearch,
    setDeleteSearch, locationName, setLocationName, locationSearch, setLocationSearch,
    employeeLocationSearch, setEmployeeLocationSearch, showOrganizationEmployees,
    setShowOrganizationEmployees, live, availableLocationSuggestions, adminStatusLabel,
    isTodaySelected, reportCount, checkedInEmployees, activeCount, absentCount,
    locationEmployeeDirectory, locationLogs, presentLocationEmployees,
    absentLocationEmployees, locationAttendanceGroups, visibleLogs, directoryEmployees,
    locationAdmins, managementEmployees, handleAdminCheckIn, handleAdminCheckOut,
    submitEmployee, removeEmployee, removeAdmin, saveOwnProfile, startEditingEmployee,
    startEditingAdmin, saveEmployee, saveAdmin
  };
}