import { CalendarDays, LogIn, LogOut, MapPin, UserRound } from 'lucide-react';
import { formatTime12Hour } from '../../utils/date';

function EmployeeOverview({ user, attendance, attendanceHistory, locationPresence, statusLabel, live, handleCheckIn, handleCheckOut }) {
  const safeUser = user || {};
  const safeAttendance = attendance || {};
  const safeHistory = Array.isArray(attendanceHistory) ? attendanceHistory : [];
  const presentEmployees = (Array.isArray(locationPresence) ? locationPresence : [])
    .filter((entry) => entry.attendanceStatus === 'Present');
  const safeLive = live || { display: { clock: '--:--' } };
  const displayName = String(safeUser.name || 'Employee').trim();
  const firstName = displayName.includes(' ') ? displayName.split(' ')[0] : displayName || 'Employee';

  return (
    <>
      <div className="employee-welcome">
        <div>
          <h1>Good day, {firstName}</h1>
          <p>Keep your workday and attendance records in one place.</p>
        </div>
        <div className="employee-date">
          <MapPin size={16} /> {safeUser.locationName || 'Location not assigned'} <CalendarDays size={17} /> {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', timeZone: safeUser.locationTimeZone || undefined })}
        </div>
      </div>
      <section className="employee-overview-grid">
        <div className="employee-panel overview-intro">
          <p className="eyebrow">Employee overview</p>
          <h2>Your attendance workspace</h2>
          <p>Use Attendance for history, Reports for your totals and Profile to update your details.</p>
        </div>
        <div className="employee-panel overview-stat"><span>Recorded workdays</span><strong>{safeHistory.length}</strong></div>
        <div className="employee-panel overview-stat"><span>Current status</span><strong>{statusLabel || 'Not checked in'}</strong></div>
      </section>
      <section className="employee-location-presence employee-panel">
        <div className="panel-title-row">
          <div><p className="eyebrow">Your location</p><h2>Present today</h2></div>
          <strong className="employee-presence-count">{presentEmployees.length}</strong>
        </div>
        {presentEmployees.length > 0 ? (
          <div className="employee-presence-list">
            {presentEmployees.map((employee) => (
              <div className="employee-presence-row" key={employee.userId}>
                <span><UserRound size={16} /></span>
                <div><strong>{employee.name}</strong><small>{employee.employeeCode || employee.position || 'Employee'}</small></div>
                <time>{employee.checkIn ? formatTime12Hour(employee.checkIn) : 'Present'}</time>
              </div>
            ))}
          </div>
        ) : <p className="empty-state">No employee has checked in at this location today.</p>}
      </section>
      <section className="employee-dashboard-grid overview-attendance-card">
        <div className="today-card employee-panel">
          <div className="panel-title-row">
            <div><p className="eyebrow">Quick action</p><h2>Today's Attendance</h2></div>
            <span className={`badge ${safeAttendance.status === 'Absent' ? 'absent' : safeAttendance.checkIn ? 'present' : 'absent'}`}>{statusLabel || 'Not checked in'}</span>
          </div>
          <div className="today-time-grid">
            <div><span>Check in</span><strong>{safeAttendance.activeSessionStartedAt ? formatTime12Hour(safeAttendance.activeSessionStartedAt) : safeAttendance.checkIn ? formatTime12Hour(safeAttendance.checkIn) : '--:--'}</strong></div>
            <div><span>Last check out</span><strong>{safeAttendance.checkOut ? formatTime12Hour(safeAttendance.checkOut) : '--'}</strong></div>
            <div><span>Working hours</span><strong>{safeLive.display?.clock || '--:--'}</strong></div>
            <div><span>Shift</span><strong>{safeUser.shiftStartTime && safeUser.shiftEndTime ? `${formatTime12Hour(safeUser.shiftStartTime)} - ${formatTime12Hour(safeUser.shiftEndTime)}` : 'No shift assigned'}</strong></div>
          </div>
          {!safeAttendance.activeSessionStartedAt
            ? safeAttendance.status === 'Absent' && safeAttendance.sessionCount
              ? <button disabled className="primary-btn warning-btn">Checkout window closed</button>
              : <button onClick={handleCheckIn} className="primary-btn success-btn"><LogIn size={18} /> {safeAttendance.sessionCount ? 'Check in again' : 'Check in now'}</button>
            : <button onClick={handleCheckOut} className="primary-btn warning-btn"><LogOut size={18} /> Check out now</button>}
        </div>
      </section>
    </>
  );
}

export default EmployeeOverview;
