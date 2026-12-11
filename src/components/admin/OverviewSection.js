import { useState } from 'react';
import { BarChart3, Calendar, FileText, MapPin, Search, UserRound, Users } from 'lucide-react';
import { formatTime12Hour } from '../../utils/date';

function OverviewSection({
  user,
  selectedDate,
  setSelectedDate,
  attendanceRole,
  setAttendanceRole,
  showOrganizationEmployees,
  setShowOrganizationEmployees,
  organizationEmployees = [],
  attendanceFilter,
  setAttendanceFilter,
  adminLogs = [],
  activeCount,
  absentCount,
  reportCount,
  checkedInEmployees = [],
  locationAttendanceGroups = [],
  visibleLogs = []
}) {
  const [employeeSearch, setEmployeeSearch] = useState('');
  const targetLabel = attendanceRole === 'admin' ? 'Admin' : 'Employee';
  const matchingEmployees = adminLogs.filter((person) =>
    String(person.name || '').toLowerCase().includes(employeeSearch.trim().toLowerCase())
  );

  return (
    <>
      <section className="stats-grid">
        {user.role === 'superadmin' && (
          <button type="button" className={`stat-card purple ${showOrganizationEmployees ? 'selected' : ''}`} onClick={() => setShowOrganizationEmployees((current) => !current)}>
            <Users size={18} />
            <div><span>Total Employees</span><strong>{organizationEmployees.length}</strong></div>
          </button>
        )}
        <button type="button" className={`stat-card blue ${attendanceFilter === 'all' ? 'selected' : ''}`} onClick={() => setAttendanceFilter('all')}>
          <BarChart3 size={18} />
          <div><span>Total Records</span><strong>{adminLogs.length}</strong></div>
        </button>
        <button type="button" className={`stat-card green ${attendanceFilter === 'Present' ? 'selected' : ''}`} onClick={() => setAttendanceFilter('Present')}>
          <FileText size={18} />
          <div><span>Present</span><strong>{activeCount}</strong></div>
        </button>
        <button type="button" className={`stat-card orange ${attendanceFilter === 'Absent' ? 'selected' : ''}`} onClick={() => setAttendanceFilter('Absent')}>
          <Calendar size={18} />
          <div><span>Absent</span><strong>{absentCount}</strong></div>
        </button>
        <button type="button" className={`stat-card orange ${attendanceFilter === 'Late' ? 'selected' : ''}`} onClick={() => setAttendanceFilter('Late')}>
          <Calendar size={18} />
          <div><span>Late Arrivals</span><strong>{reportCount}</strong></div>
        </button>
      </section>

      {user.role === 'superadmin' && (
        <section className="overview-employee-search">
          <div className="overview-attendance-controls">
            <div className="attendance-role-tabs" role="group" aria-label="Attendance group">
              <button type="button" className={attendanceRole === 'employee' ? 'active' : ''} onClick={() => { setAttendanceFilter('all'); setAttendanceRole('employee'); }}>Employees</button>
              <button type="button" className={attendanceRole === 'admin' ? 'active' : ''} onClick={() => { setAttendanceFilter('all'); setAttendanceRole('admin'); }}>Admins</button>
            </div>
            <label className="profile-date-picker overview-date-picker"><Calendar size={16} /><input aria-label="Attendance date" type="date" value={selectedDate} onChange={(event) => setSelectedDate(event.target.value)} /></label>
          </div>
          <label className="overview-search-field">
            <Search size={17} />
            <input
              type="search"
              value={employeeSearch}
              onChange={(event) => setEmployeeSearch(event.target.value)}
              placeholder={`Search ${targetLabel.toLowerCase()} by name`}
              aria-label={`Search ${targetLabel.toLowerCase()}s by name`}
            />
          </label>
          {employeeSearch.trim() && (
            <div className="overview-search-results" aria-live="polite">
              {matchingEmployees.length ? matchingEmployees.map((person) => (
                <div className="overview-search-row" key={person.userId}>
                  <div><strong>{person.name}</strong><span>{person.position || targetLabel} · {person.locationName || 'No location'}</span></div>
                  <span className={`badge ${person.arrivalStatus === 'Late' ? 'late' : 'present'}`}>{person.arrivalStatus || '--'}</span>
                  <span className={`badge ${(person.attendanceStatus || person.status) === 'Absent' ? 'absent' : 'present'}`}>{person.attendanceStatus || person.status || 'Absent'}</span>
                </div>
              )) : <p className="empty-state">No employees match that name.</p>}
            </div>
          )}
        </section>
      )}
      {user.role === 'superadmin' && showOrganizationEmployees && (
        <section className="organization-employee-panel panel">
          <div className="panel-header"><div><p className="eyebrow">All locations</p><h3>Company employees</h3></div><Users size={22} /></div>
          <div className="organization-employee-list">
            {organizationEmployees.length > 0
              ? organizationEmployees.map((employee) => (
                <div className="organization-employee-row" key={employee.id}>
                  <UserRound size={17} />
                  <div><strong>{employee.name}</strong><span>{employee.position} · {employee.username}</span></div>
                  <small>{employee.locationName || 'Location not assigned'}</small>
                </div>
              ))
              : <p className="empty-state">No employees found.</p>}
          </div>
        </section>
      )}

      {attendanceFilter === 'Present' && (
        <section className="present-employee-panel panel">
          <div className="panel-header">
            <div><p className="eyebrow">Checked in on selected date</p><h3>Present {targetLabel.toLowerCase()}s</h3></div>
            <Users size={22} />
          </div>
          {checkedInEmployees.length > 0 ? (
            <div className="present-employee-list">
              {checkedInEmployees.map((employee) => (
                <div className="present-employee-row" key={employee.userId || employee.name}>
                  <div className="present-employee-avatar"><UserRound size={17} /></div>
                  <div><strong>{employee.name}</strong><span>{employee.position || 'Employee'} · {employee.checkIn ? `Checked in at ${formatTime12Hour(employee.checkIn)}` : 'Manually marked present'}</span></div>
                  <span className={`badge ${employee.arrivalStatus === 'Late' ? 'late' : 'present'}`}>{employee.arrivalStatus || '--'}</span>
                </div>
              ))}
            </div>
          ) : <p className="empty-state">No {targetLabel.toLowerCase()}s have checked in on this date.</p>}
        </section>
      )}

      <div className="overview-attendance-layout">
        {attendanceRole === 'employee' && (
          <aside className="recent-presence-panel panel" aria-label="Recently checked in employees">
            <div className="panel-header">
              <div><p className="eyebrow">Live on {selectedDate}</p><h3>Recently Checked In</h3></div>
              <MapPin size={20} />
            </div>
            {locationAttendanceGroups.length > 0 ? (
              <div className="location-presence-grid">
                {locationAttendanceGroups.map(({ location, presentEmployees }) => (
                  <article className="location-presence-card" key={location.id}>
                    <div className="location-presence-card-header">
                      <div><MapPin size={14} /><strong>{location.name}</strong></div>
                      <span>{presentEmployees.length}</span>
                    </div>
                    <div className="location-presence-list">
                      {presentEmployees.map((employee) => (
                        <div className="location-presence-row" key={employee.userId || employee.name}>
                          <div className="present-employee-avatar"><UserRound size={16} /></div>
                          <div><strong>{employee.name}</strong><small>{employee.employeeCode || employee.position || 'Employee'}</small></div>
                          <span>{employee.checkIn ? formatTime12Hour(employee.checkIn) : 'Present'}</span>
                        </div>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            ) : <p className="empty-state">No employee is marked present on this date.</p>}
          </aside>
        )}

        <div className="overview-attendance-content">
          <section className="content-grid attendance-grid">
            <div className="panel large">
              <div className="panel-header">
                <h3>{attendanceFilter === 'all' ? 'Daily Attendance' : `${attendanceFilter} Employees`}</h3>
              </div>
              <div className="attendance-table-scroll">
                <table className="table">
                  <thead>
                    <tr>
                      <th>S.No.</th><th>{targetLabel}</th><th>Position</th><th>Check-In</th><th>Check-Out</th><th>Hours</th><th>Arrival</th><th>Attendance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleLogs.length > 0 ? visibleLogs.map((log, index) => (
                      <tr key={log.userId || index}>
                        <td>{index + 1}</td>
                        <td>{log.name}</td>
                        <td>{log.position}</td>
                        <td>{formatTime12Hour(log.checkIn)}</td>
                        <td>{formatTime12Hour(log.checkOut)}</td>
                        <td>{log.workingHours || '-'}</td>
                        <td><span className={`badge ${log.arrivalStatus === 'Late' ? 'late' : 'present'}`}>{log.arrivalStatus || '--'}</span></td>
                        <td><span className={`badge ${(log.attendanceStatus || log.status) === 'Absent' ? 'absent' : 'present'}`}>{log.attendanceStatus || log.status || 'Absent'}</span></td>
                      </tr>
                    )) : (
                      <tr><td colSpan="8" className="row-empty">No attendance records found for this date.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}

export default OverviewSection;
