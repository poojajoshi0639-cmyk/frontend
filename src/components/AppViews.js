import AuthView from './AuthView';
import EmployeeView from './EmployeeView';
import AdminView from './AdminView';
import RegularizationSection from './RegularizationSection';
import LeaveManagementSection from './LeaveManagementSection';
import CalendarSection from './CalendarSection';

function AppViews(props) {
  const {
    user, username, password, setUsername, setPassword, error, recordsLoading,
    attendance, attendanceHistory, locationPresence, regularizationNotifications,
    leaveNotifications, selectedDate, setSelectedDate, attendanceRole,
    setAttendanceRole, adminLogs, employees, organizationEmployees,
    organizationUsers, shifts, locations, selectedLocationId, setSelectedLocationId,
    employeeReport, employeeReportError, reportLoading, fetchEmployeeReport,
    reportStartDate, setReportStartDate, reportEndDate, setReportEndDate,
    deletedUsers, actions, handleLogout, companyBranding, organizationSettings,
    organizationSettingsLoading, organizationSettingsError,
    organizationTimeZones, organizationCountries, saveOrganizationSettings, fetchLocations
  } = props;
  const {
    handleLogin, handleUpdateProfile, handleCheckIn, handleCheckOut,
    handleCreateShift, handleDeleteShift, handleAssignUser, handleAddEmployee,
    handleDeleteEmployee, handleRestoreUser, handleUpdateEmployee, handleAddAdmin,
    handleUpdateAdmin, handleAddLocation, handleDeleteLocation, handleDeleteAdmin
  } = actions;

  if (!user) {
    return (
      <AuthView
        username={username}
        password={password}
        setUsername={setUsername}
        setPassword={setPassword}
        error={error}
        handleLogin={handleLogin}
        companyBranding={companyBranding}
      />
    );
  }

  const calendarSection = <CalendarSection user={user} token={user.token} />;
  const regularizationSection = <RegularizationSection user={user} token={user.token} regularizationNotifications={regularizationNotifications} />;
  const leaveSection = <LeaveManagementSection user={user} token={user.token} leaveNotifications={leaveNotifications} />;

  if (user.role === 'employee') {
    return (
      <EmployeeView
        user={user}
        recordsLoading={recordsLoading}
        attendance={attendance}
        attendanceHistory={attendanceHistory}
        locationPresence={locationPresence}
        regularizationNotifications={regularizationNotifications}
        leaveNotifications={leaveNotifications}
        calendarSection={calendarSection}
        regularizationSection={regularizationSection}
        leaveSection={leaveSection}
        handleUpdateProfile={handleUpdateProfile}
        handleCheckIn={handleCheckIn}
        handleCheckOut={handleCheckOut}
        handleLogout={handleLogout}
        companyBranding={companyBranding}
      />
    );
  }

  return (
    <AdminView
      user={user}
      recordsLoading={recordsLoading}
      regularizationNotifications={regularizationNotifications}
      leaveNotifications={leaveNotifications}
      calendarSection={calendarSection}
      selectedDate={selectedDate}
      setSelectedDate={setSelectedDate}
      attendanceRole={attendanceRole}
      setAttendanceRole={setAttendanceRole}
      adminLogs={adminLogs}
      employees={employees}
      organizationEmployees={organizationEmployees}
      organizationUsers={organizationUsers}
      shifts={shifts}
      onCreateShift={handleCreateShift}
      onDeleteShift={handleDeleteShift}
      onAssignUser={handleAssignUser}
      locations={locations}
      selectedLocationId={selectedLocationId}
      setSelectedLocationId={setSelectedLocationId}
      employeeReport={employeeReport}
      employeeReportError={employeeReportError}
      reportLoading={reportLoading}
      fetchEmployeeReport={fetchEmployeeReport}
      reportStartDate={reportStartDate}
      setReportStartDate={setReportStartDate}
      reportEndDate={reportEndDate}
      setReportEndDate={setReportEndDate}
      handleAddEmployee={handleAddEmployee}
      handleDeleteEmployee={handleDeleteEmployee}
      handleRestoreUser={handleRestoreUser}
      handleUpdateEmployee={handleUpdateEmployee}
      deletedUsers={deletedUsers}
      handleAddAdmin={handleAddAdmin}
      handleUpdateAdmin={handleUpdateAdmin}
      handleUpdateProfile={handleUpdateProfile}
      handleAddLocation={handleAddLocation}
      handleDeleteLocation={handleDeleteLocation}
      handleDeleteAdmin={handleDeleteAdmin}
      refreshAdminLogs={props.fetchAdminLogs}
      regularizationSection={regularizationSection}
      leaveSection={leaveSection}
      handleLogout={handleLogout}
      token={user.token}
      companyBranding={companyBranding}
      organizationSettings={organizationSettings}
      organizationSettingsLoading={organizationSettingsLoading}
      organizationSettingsError={organizationSettingsError}
      organizationTimeZones={organizationTimeZones}
      organizationCountries={organizationCountries}
      saveOrganizationSettings={saveOrganizationSettings}
      fetchLocations={fetchLocations}
    />
  );
}

export default AppViews;