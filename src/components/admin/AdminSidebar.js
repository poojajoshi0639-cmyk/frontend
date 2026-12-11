import { Building2, CalendarDays, ClipboardList, FileBarChart, FileClock, Grid2X2, MapPin, Settings2, Shield, UserRoundCog, Users } from 'lucide-react';

function AdminSidebar({ user, regularizationNotifications, leaveNotifications, activeSection, setActiveSection, handleLogout, companyBranding }) {
  const notificationCount = regularizationNotifications.requesterUnread + regularizationNotifications.reviewPending;
  return (
    <aside className="sidebar">
      <button type="button" className="brand-box brand-profile-button" onClick={() => setActiveSection('profile')}>
        <span className="brand-box-icon">{companyBranding?.logoDataUrl ? <img src={companyBranding.logoDataUrl} alt="" /> : <Shield size={25} />}</span>
        <div>
          <h3>{companyBranding?.companyName || 'Attendance System'}</h3>
          <small>Admin Panel</small>
        </div>
      </button>
      <nav className="sidebar-nav">
        <button className={`nav-btn ${activeSection === 'overview' ? 'active' : ''}`} onClick={() => setActiveSection('overview')}><Grid2X2 size={25} /> Overview</button>
        <button className={`nav-btn ${activeSection === 'employees' ? 'active' : ''}`} onClick={() => setActiveSection('employees')}><Users size={25} /> Employees</button>
        <button className={`nav-btn ${activeSection === 'reports' ? 'active' : ''}`} onClick={() => setActiveSection('reports')}><FileBarChart size={25} /> Reports</button>
        <button className={`nav-btn ${activeSection === 'calendar' ? 'active' : ''}`} onClick={() => setActiveSection('calendar')}><CalendarDays size={25} /> Calendar</button>
        <button className={`nav-btn ${activeSection === 'regularization' ? 'active' : ''}`} onClick={() => setActiveSection('regularization')}><FileClock size={25} /> Regularization{notificationCount > 0 && <span className="notification-indicator" aria-label={`${notificationCount} regularization notifications`} />}</button>
        <button className={`nav-btn ${activeSection === 'leave' ? 'active' : ''}`} onClick={() => setActiveSection('leave')}><ClipboardList size={25} /> Leave{(leaveNotifications.requesterUnread + leaveNotifications.reviewPending) > 0 && <span className="notification-indicator" aria-label="Leave notifications" />}</button>
        <button className={`nav-btn ${activeSection === 'users' ? 'active' : ''}`} onClick={() => setActiveSection('users')}><UserRoundCog size={25} /> User Management</button>
        {user.role === 'superadmin' && (
          <button className={`nav-btn ${activeSection === 'locations' ? 'active' : ''}`} onClick={() => setActiveSection('locations')}><MapPin size={25} /> Locations</button>
        )}
        {user.role === 'superadmin' && (
          <button className={`nav-btn ${activeSection === 'organization' ? 'active' : ''}`} onClick={() => setActiveSection('organization')}><Building2 size={25} /> Organization</button>
        )}
        <button className={`nav-btn ${activeSection === 'shifts' ? 'active' : ''}`} onClick={() => setActiveSection('shifts')}><Settings2 size={25} /> Shift Settings</button>
      </nav>
      <button onClick={handleLogout} className="logout-btn">Logout</button>
    </aside>
  );
}

export default AdminSidebar;
