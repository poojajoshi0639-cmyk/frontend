import { Calendar, Edit3, LogIn, LogOut, UserRound } from 'lucide-react';
import { formatTime12Hour } from '../../utils/date';
import ProfileDocuments from '../ProfileDocuments';
import LoadingState from '../LoadingState';

function AdminProfileSection({
  user,
  selectedDate,
  setSelectedDate,
  isTodaySelected,
  adminStatusLabel,
  adminAttendance,
  live,
  handleAdminCheckIn,
  handleAdminCheckOut,
  adminAttendanceMessage,
  adminAttendanceHistory,
  adminAttendanceLoading,
  isProfileEditing,
  setIsProfileEditing,
  profileForm,
  setProfileForm,
  saveOwnProfile,
  profileMessage,
  setProfileMessage
}) {
  const shiftHours = user.shiftStartTime && user.shiftEndTime
    ? `${String(user.shiftStartTime).slice(0, 5)} - ${String(user.shiftEndTime).slice(0, 5)}`
    : 'Hours not assigned';
  return (
    <section className="admin-profile-page panel">
      <div className="panel-header"><div><p className="eyebrow">Admin profile</p><h2>{user.name}</h2></div><UserRound size={24} /></div>
      <div className="profile-attendance-header">
        <div><p className="eyebrow">Attendance</p><h3>{isTodaySelected ? "Today's attendance" : 'Attendance for selected date'}</h3></div>
        <label className="profile-date-picker"><Calendar size={16} /><input type="date" value={selectedDate} onChange={(event) => setSelectedDate(event.target.value)} /></label>
      </div>
      <div className="admin-profile-grid">
        <div><span>Location</span><strong>{user.locationName || 'All locations'}</strong></div>
        <div><span>Date</span><strong>{new Date(`${selectedDate}T00:00:00`).toLocaleDateString()}</strong></div>
        <div><span>Attendance status</span><strong>{adminStatusLabel}</strong></div>
        <div><span>Check-in</span><strong>{formatTime12Hour(adminAttendance.checkIn)}</strong></div>
        <div><span>Check-out</span><strong>{formatTime12Hour(adminAttendance.checkOut)}</strong></div>
        <div><span>Working hours</span><strong>{adminAttendance.checkIn ? live.display.label : adminAttendance.workingHours || '-'}</strong></div>
      </div>
      <div className="profile-attendance-actions">
        {isTodaySelected
          ? (!adminAttendance.activeSessionStartedAt
            ? <button type="button" onClick={handleAdminCheckIn} className="primary-btn success-btn"><LogIn size={17} /> {adminAttendance.sessionCount ? 'Check in again' : 'Check in now'}</button>
            : <button type="button" onClick={handleAdminCheckOut} className="primary-btn warning-btn"><LogOut size={17} /> Check out now</button>)
          : <p className="profile-date-note">You are viewing a previous date. Check-in and check-out are available for today only.</p>}
        {adminAttendanceMessage && <p className="notice">{adminAttendanceMessage}</p>}
      </div>
      <section className="profile-summary-section">
        <div className="panel-header">
          <div><p className="eyebrow">Personal information</p><h3>Profile details</h3></div>
          <button type="button" className="secondary-btn" onClick={() => { setIsProfileEditing((current) => !current); setProfileMessage(''); }}>
            <Edit3 size={15} /> {isProfileEditing ? 'Cancel edit' : 'Edit profile'}
          </button>
        </div>
        {!isProfileEditing ? (
          <div className="admin-profile-grid profile-summary-grid">
            <div><span>Full name</span><strong>{user.name}</strong></div>
            <div><span>Designation</span><strong>{user.position}</strong></div>
            <div><span>Username</span><strong>{user.username}</strong></div>
            <div><span>Age</span><strong>{user.age || '-'}</strong></div>
            <div><span>Location</span><strong>{user.locationName || 'Not assigned'}</strong></div>
            <div><span>Shift</span><strong>{user.shiftName || (shiftHours !== 'Hours not assigned' ? 'Assigned shift' : 'Not assigned')}</strong><small>{shiftHours}</small></div>
          </div>
        ) : (
          <form className="employee-form profile-edit-form" onSubmit={saveOwnProfile}>
            <div className="profile-readonly-grid">
              <div><span>Location</span><strong>{user.locationName || 'Not assigned'}</strong></div>
              <div><span>Shift</span><strong>{user.shiftName || (shiftHours !== 'Hours not assigned' ? 'Assigned shift' : 'Not assigned')}</strong><small>{shiftHours}</small></div>
            </div>
            <div className="edit-form-grid">
              <input type="text" placeholder="Full name" value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} required />
              <input type="text" placeholder="Designation" value={profileForm.position} onChange={(e) => setProfileForm({ ...profileForm, position: e.target.value })} required />
              <input type="text" placeholder="Username" value={profileForm.username} onChange={(e) => setProfileForm({ ...profileForm, username: e.target.value })} required />
              <input type="number" min="1" max="120" placeholder="Age" value={profileForm.age} onChange={(e) => setProfileForm({ ...profileForm, age: e.target.value })} />
              <input type="password" placeholder="New password (optional)" value={profileForm.password} onChange={(e) => setProfileForm({ ...profileForm, password: e.target.value })} />
            </div>
            <p className="profile-form-note">Location and assigned shift are read-only here and can only be changed by a superadmin.</p>
            <button type="submit" className="primary-btn"><Edit3 size={16} /> Save profile</button>
            {profileMessage && <p className="notice">{profileMessage}</p>}
          </form>
        )}
      </section>
      <ProfileDocuments profileId={user.id} token={user.token} canUpload={isProfileEditing} />
      <section className="profile-history-section">
        <div className="panel-header">
          <div><p className="eyebrow">Previous attendance</p><h3>All check-in and check-out sessions</h3></div>
          <span className="record-count">{adminAttendanceHistory.length} sessions</span>
        </div>
        {adminAttendanceLoading ? <LoadingState label="Loading attendance sessions..." /> : adminAttendanceHistory.length > 0 ? (
          <div className="history-table-wrap">
            <table className="table history-table">
              <thead><tr><th>Date</th><th>Arrival</th><th>Attendance</th><th>Check in</th><th>Check out</th><th>Hours</th></tr></thead>
              <tbody>
                {adminAttendanceHistory.map((entry) => (
                  <tr key={entry.id || `${entry.date}-${entry.checkIn}`}>
                    <td>{entry.date}</td>
                    <td>{entry.arrivalStatus || '--'}</td>
                    <td>{entry.attendanceStatus || entry.status}</td>
                    <td>{formatTime12Hour(entry.checkIn)}</td>
                    <td>{formatTime12Hour(entry.checkOut)}</td>
                    <td>{entry.workingHours || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="empty-state">No previous attendance sessions yet.</p>}
      </section>
    </section>
  );
}

export default AdminProfileSection;
