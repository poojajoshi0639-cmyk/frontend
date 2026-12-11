import OverviewSection from './OverviewSection';
import OrganizationSection from './OrganizationSection';

function AdminOverviewPanel({ activeSection, model }) {
  if (activeSection === 'organization') {
    return <OrganizationSection settings={model.organizationSettings} loading={model.organizationSettingsLoading} error={model.organizationSettingsError} timeZones={model.organizationTimeZones} countries={model.organizationCountries} saveSettings={model.saveOrganizationSettings} />;
  }
  if (activeSection !== 'overview') return null;
  return (
    <OverviewSection
      user={model.user}
      selectedDate={model.selectedDate}
      setSelectedDate={model.setSelectedDate}
      attendanceRole={model.attendanceRole}
      setAttendanceRole={model.setAttendanceRole}
      showOrganizationEmployees={model.showOrganizationEmployees}
      setShowOrganizationEmployees={model.setShowOrganizationEmployees}
      organizationEmployees={model.organizationEmployees}
      attendanceFilter={model.attendanceFilter}
      setAttendanceFilter={model.setAttendanceFilter}
      adminLogs={model.adminLogs}
      activeCount={model.activeCount}
      absentCount={model.absentCount}
      reportCount={model.reportCount}
      checkedInEmployees={model.checkedInEmployees}
      locationAttendanceGroups={model.locationAttendanceGroups}
      visibleLogs={model.visibleLogs}
    />
  );
}

export default AdminOverviewPanel;