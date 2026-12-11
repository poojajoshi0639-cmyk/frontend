import { useEffect, useState } from 'react';
import { BriefcaseBusiness, CalendarDays, ClipboardList, Clock3, FileBarChart, FileClock, MapPin, UserRound } from 'lucide-react';
import { useLiveWorkingTime } from '../../utils/workingHours';
import EmployeeOverview from './EmployeeOverview';
import EmployeeAttendance from './EmployeeAttendance';
import EmployeeProfile from './EmployeeProfile';
import EmployeeReport from './EmployeeReport';
import LoadingState from '../LoadingState';

function EmployeeView({
  user,
  recordsLoading,
  attendance,
  attendanceHistory,
  locationPresence,
  regularizationNotifications,
  regularizationSection,
  leaveSection,
  calendarSection,
  leaveNotifications,
  handleUpdateProfile,
  handleCheckIn,
  handleCheckOut,
  handleLogout,
  companyBranding
}) {
  const safeUser = user || {};
  const safeAttendance = attendance || {};
  const safeAttendanceHistory = Array.isArray(attendanceHistory) ? attendanceHistory : [];
  const panelKey = `attendance-employee-panel-${safeUser.id}`;
  const [activePanel, setActivePanel] = useState(() => {
    const savedPanel = window.sessionStorage.getItem(panelKey);
    return ['overview', 'attendance', 'profile', 'report', 'regularization', 'leave'].includes(savedPanel) ? savedPanel : 'overview';
  });
  useEffect(() => window.sessionStorage.setItem(panelKey, activePanel), [activePanel, panelKey]);
  const live = useLiveWorkingTime(safeAttendance);
  const statusLabel = safeAttendance.activeSessionStartedAt
    ? 'Currently working'
    : safeAttendance.status === 'Absent' && safeAttendance.sessionCount
      ? 'Absent'
    : safeAttendance.sessionCount
      ? 'Shift completed'
      : 'Not checked in';
  const userName = String(safeUser.name || 'Employee').trim();
  const userInitial = userName ? userName.charAt(0).toUpperCase() : 'E';

  return (
    <div className="employee-portal">
      <aside className="employee-sidebar">
        <div className="employee-brand">
          <div className="brand-mark">{companyBranding?.logoDataUrl ? <img src={companyBranding.logoDataUrl} alt="" /> : <Clock3 size={20} />}</div>
          <div><strong>{companyBranding?.companyName || 'Attendance system'}</strong><span>Employee portal</span></div>
        </div>
        <nav className="employee-nav" aria-label="Employee navigation">
          <button type="button" className={activePanel === 'overview' ? 'active' : ''} onClick={() => setActivePanel('overview')}><BriefcaseBusiness size={17} /> Overview</button>
          <button type="button" className={activePanel === 'attendance' ? 'active' : ''} onClick={() => setActivePanel('attendance')}><CalendarDays size={17} /> Attendance</button>
          <button type="button" className={activePanel === 'calendar' ? 'active' : ''} onClick={() => setActivePanel('calendar')}><CalendarDays size={17} /> Calendar</button>
          <button type="button" className={activePanel === 'profile' ? 'active' : ''} onClick={() => setActivePanel('profile')}><UserRound size={17} /> Profile</button>
          <button type="button" className={activePanel === 'report' ? 'active' : ''} onClick={() => setActivePanel('report')}><FileBarChart size={17} /> Reports</button>
          <button type="button" className={activePanel === 'regularization' ? 'active' : ''} onClick={() => setActivePanel('regularization')}><FileClock size={17} /> Regularization{regularizationNotifications.requesterUnread > 0 && <span className="notification-indicator" aria-label="Unread regularization decision" />}</button>
          <button type="button" className={activePanel === 'leave' ? 'active' : ''} onClick={() => setActivePanel('leave')}><ClipboardList size={17} /> Leave{leaveNotifications.requesterUnread > 0 && <span className="notification-indicator" aria-label="Leave request decision" />}</button>
        </nav>
        <button type="button" onClick={handleLogout} className="employee-sidebar-logout">Log out</button>
      </aside>
      <div className="employee-workspace">
        <header className="employee-topbar">
          <div className="employee-topbar-meta">
            <span><MapPin size={15} /> {safeUser.locationName || 'Location not assigned'}</span>
            <span><CalendarDays size={15} /> {new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short', timeZone: safeUser.locationTimeZone || undefined })}</span>
            <button type="button" onClick={() => setActivePanel('profile')} className="employee-avatar" aria-label="Open profile">{userInitial}</button>
          </div>
        </header>
        <main className="employee-main">
          {activePanel === 'overview' && (
            <EmployeeOverview
              user={safeUser}
              attendance={safeAttendance}
              attendanceHistory={safeAttendanceHistory}
              locationPresence={locationPresence}
              statusLabel={statusLabel}
              live={live}
              handleCheckIn={handleCheckIn}
              handleCheckOut={handleCheckOut}
            />
          )}
          {activePanel === 'attendance' && <EmployeeAttendance attendanceHistory={safeAttendanceHistory} />}
          {activePanel === 'calendar' && calendarSection}
          {activePanel === 'profile' && <EmployeeProfile user={safeUser} handleUpdateProfile={handleUpdateProfile} />}
          {activePanel === 'report' && <EmployeeReport user={safeUser} attendanceHistory={safeAttendanceHistory} />}
          {activePanel === 'regularization' && regularizationSection}
          {activePanel === 'leave' && leaveSection}
        </main>
        {recordsLoading && <div className="records-loading-overlay"><LoadingState label="Loading records..." /></div>}
      </div>
      {safeAttendance.activeSessionStartedAt && (
        <aside className="live-work-timer">
          <span>Current work session</span>
          <strong>{live?.currentDisplay?.clock || '--:--'}</strong>
          <small>Live hours from database session</small>
        </aside>
      )}
    </div>
  );
}

export default EmployeeView;
