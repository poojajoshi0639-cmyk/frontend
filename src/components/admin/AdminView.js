import useAdminViewModel from './useAdminViewModel';
import AdminSidebar from './AdminSidebar';
import AdminProfileSection from './AdminProfileSection';
import LocationsSection from './LocationsSection';
import UserManagementSection from './UserManagementSection';
import ReportsSection from './ReportsSection';
import EmployeeDirectorySection from './EmployeeDirectorySection';
import AdminOverviewPanel from './AdminOverviewPanel';
import ShiftSettingsSection from './ShiftSettingsSection';
import { AdminViewHeader, AdminViewOverlays } from './AdminViewChrome';

function AdminView(props) {
  const viewModel = { ...props, ...useAdminViewModel(props) };
  const {
    user, recordsLoading, regularizationNotifications, selectedDate, setSelectedDate,
    attendanceRole, setAttendanceRole, adminLogs, employees, organizationEmployees,
    organizationUsers, shifts, onCreateShift, onDeleteShift, onAssignUser, locations,
    selectedLocationId, setSelectedLocationId, employeeReport, employeeReportError,
    reportLoading, fetchEmployeeReport, reportStartDate, setReportStartDate,
    reportEndDate, setReportEndDate, handleAddEmployee, handleDeleteEmployee,
    handleUpdateEmployee, handleAddAdmin, handleUpdateAdmin, handleUpdateProfile,
    handleAddLocation, handleDeleteLocation, handleDeleteAdmin, regularizationSection,
    leaveSection, calendarSection, leaveNotifications, handleLogout, token
  } = viewModel;
  const {
    form, setForm, message, setMessage, profileForm, setProfileForm, profileMessage,
    setProfileMessage, activeSection, sectionHistory, navigateSection, goBack,
    reportEmployeeId, setReportEmployeeId, reportEmployeeSearch, setReportEmployeeSearch,
    reportTargetRole, setReportTargetRole, isReportOpen, setIsReportOpen,
    managementAction, setManagementAction, attendanceFilter, setAttendanceFilter,
    directoryRole, setDirectoryRole, editingEmployee, setEditingEmployee,
    editingAdmin, setEditingAdmin, editForm, setEditForm, adminAttendance,
    adminAttendanceHistory, adminAttendanceLoading, adminAttendanceMessage,
    isProfileEditing, setIsProfileEditing, deleteSearch, setDeleteSearch,
    locationName, setLocationName, locationSearch, setLocationSearch,
    employeeLocationSearch, setEmployeeLocationSearch, showOrganizationEmployees,
    setShowOrganizationEmployees, live, availableLocationSuggestions, adminStatusLabel,
    isTodaySelected, reportCount, checkedInEmployees, activeCount, absentCount,
    locationEmployeeDirectory, locationLogs, presentLocationEmployees,
    absentLocationEmployees, locationAttendanceGroups, visibleLogs, directoryEmployees,
    locationAdmins, managementEmployees, handleAdminCheckIn, handleAdminCheckOut,
    submitEmployee, removeEmployee, removeAdmin, saveOwnProfile, startEditingEmployee,
    startEditingAdmin, saveEmployee, saveAdmin
  } = viewModel;

  return (
    <div className="dashboard-shell">
      <AdminSidebar user={user} regularizationNotifications={regularizationNotifications} leaveNotifications={leaveNotifications} activeSection={activeSection} setActiveSection={navigateSection} handleLogout={handleLogout} companyBranding={viewModel.companyBranding} />
      <main className="dashboard-main">
        <AdminViewHeader
          activeSection={activeSection}
          sectionHistory={sectionHistory}
          goBack={goBack}
          navigateSection={navigateSection}
          regularizationNotifications={regularizationNotifications}
          selectedDate={selectedDate}
          setSelectedDate={setSelectedDate}
        />

        {activeSection === 'profile' && (
          <AdminProfileSection
            user={user}
            selectedDate={selectedDate}
            setSelectedDate={setSelectedDate}
            isTodaySelected={isTodaySelected}
            adminStatusLabel={adminStatusLabel}
            adminAttendance={adminAttendance}
            live={live}
            handleAdminCheckIn={handleAdminCheckIn}
            handleAdminCheckOut={handleAdminCheckOut}
            adminAttendanceMessage={adminAttendanceMessage}
            adminAttendanceHistory={adminAttendanceHistory}
            adminAttendanceLoading={adminAttendanceLoading}
            isProfileEditing={isProfileEditing}
            setIsProfileEditing={setIsProfileEditing}
            profileForm={profileForm}
            setProfileForm={setProfileForm}
            saveOwnProfile={saveOwnProfile}
            profileMessage={profileMessage}
            setProfileMessage={setProfileMessage}
          />
        )}
        {activeSection === 'locations' && (
          <LocationsSection
            locations={locations}
            locationSearch={locationSearch}
            setLocationSearch={setLocationSearch}
            selectedLocationId={selectedLocationId}
            setSelectedLocationId={setSelectedLocationId}
            shifts={shifts}
            handleAddLocation={handleAddLocation}
            handleDeleteLocation={handleDeleteLocation}
            locationName={locationName}
            setLocationName={setLocationName}
            availableLocationSuggestions={availableLocationSuggestions}
            form={form}
            setForm={setForm}
            handleAddAdmin={handleAddAdmin}
            setMessage={setMessage}
            message={message}
            locationAdmins={locationAdmins}
            presentLocationEmployees={presentLocationEmployees}
            absentLocationEmployees={absentLocationEmployees}
            locationEmployeeDirectory={locationEmployeeDirectory}
            locationLogs={locationLogs}
            token={token}
            organizationSettings={viewModel.organizationSettings}
            organizationSettingsLoading={viewModel.organizationSettingsLoading}
            organizationSettingsError={viewModel.organizationSettingsError}
            organizationTimeZones={viewModel.organizationTimeZones}
            organizationCountries={viewModel.organizationCountries}
            refreshLocations={viewModel.fetchLocations}
          />
        )}
        {activeSection === 'shifts' && (
          <ShiftSettingsSection
            userRole={user.role}
            employees={user.role === 'superadmin' ? organizationUsers : employees}
            shifts={shifts}
            onCreateShift={onCreateShift}
            onDeleteShift={onDeleteShift}
            onAssignUser={onAssignUser}
          />
        )}
        {activeSection === 'users' && (
          <UserManagementSection
            user={user}
            managementAction={managementAction}
            setManagementAction={setManagementAction}
            setMessage={setMessage}
            setDeleteSearch={setDeleteSearch}
            submitEmployee={submitEmployee}
            form={form}
            setForm={setForm}
            locations={locations}
            shifts={shifts}
            deleteSearch={deleteSearch}
            managementEmployees={managementEmployees}
            removeAdmin={removeAdmin}
            removeEmployee={removeEmployee}
            message={message}
          />
        )}
        {activeSection === 'reports' && (
          <ReportsSection
            employees={user.role === 'superadmin' ? organizationUsers : employees}
            userRole={user.role}
            reportTargetRole={reportTargetRole}
            setReportTargetRole={setReportTargetRole}
            reportEmployeeSearch={reportEmployeeSearch}
            setReportEmployeeSearch={setReportEmployeeSearch}
            setReportEmployeeId={setReportEmployeeId}
            reportEmployeeId={reportEmployeeId}
            reportStartDate={reportStartDate}
            setReportStartDate={setReportStartDate}
            reportEndDate={reportEndDate}
            setReportEndDate={setReportEndDate}
            fetchEmployeeReport={(employeeId, reportToken, startDate, endDate) => fetchEmployeeReport(employeeId, reportToken, startDate, endDate, reportTargetRole)}
            reportLoading={reportLoading}
            token={token}
            setIsReportOpen={setIsReportOpen}
          />
        )}
        {activeSection === 'regularization' && regularizationSection}
        {activeSection === 'calendar' && calendarSection}
        {activeSection === 'leave' && leaveSection}
        {activeSection === 'employees' && (
          <EmployeeDirectorySection
            directoryRole={directoryRole}
            setDirectoryRole={setDirectoryRole}
            directoryEmployees={directoryEmployees}
            employeeLocationSearch={employeeLocationSearch}
            setEmployeeLocationSearch={setEmployeeLocationSearch}
            user={user}
            startEditingAdmin={startEditingAdmin}
            startEditingEmployee={startEditingEmployee}
            editingEmployee={editingEmployee}
            editingAdmin={editingAdmin}
            editForm={editForm}
            setEditForm={setEditForm}
            setEditingEmployee={setEditingEmployee}
            setEditingAdmin={setEditingAdmin}
            saveEmployee={saveEmployee}
            saveAdmin={saveAdmin}
            locations={locations}
          />
        )}
        <AdminOverviewPanel activeSection={activeSection} model={viewModel} />

        <AdminViewOverlays
          isReportOpen={isReportOpen}
          setIsReportOpen={setIsReportOpen}
          employeeReport={employeeReport}
          employeeReportError={employeeReportError}
          recordsLoading={recordsLoading}
        />
      </main>
    </div>
  );
}

export default AdminView;
