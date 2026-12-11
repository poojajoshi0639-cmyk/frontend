import { Plus, RotateCcw, Search, Shield, UserMinus, UserPlus, UserRoundCog, Users } from 'lucide-react';
import { formatTime12Hour } from '../../utils/date';

const LEAVE_TYPES = [
  ['paid', 'Paid leave'],
  ['unpaid', 'Unpaid leave'],
  ['birthday', 'Birthday leave'],
  ['paternity', 'Paternity leave']
];

function UserManagementSection({
  user,
  managementAction,
  setManagementAction,
  setMessage,
  setDeleteSearch,
  submitEmployee,
  form,
  setForm,
  locations,
  shifts,
  deleteSearch,
  managementEmployees,
  removeAdmin,
  removeEmployee,
  restoreEmployee,
  message
}) {
  const selectedShiftLocationId = user.role === 'superadmin' ? form.locationId : user.locationId;
  const availableShifts = shifts.filter((shift) => !shift.locationId || String(shift.locationId) === String(selectedShiftLocationId));

  return (
    <section className="user-management">
      <div className="panel-header"><div><p className="eyebrow">Admin only</p></div><Users size={24} /></div>
      <div className="management-actions">
        {[
          ['add-employee', 'Add Employee', 'Create an employee account', UserPlus],
          ['delete-employee', 'Delete Employee', 'Remove an employee account', UserMinus],
          ['restore-user', 'Restore Account', 'Restore deleted employee or admin data', RotateCcw],
          ...(user.role === 'superadmin' ? [
            ['add-admin', 'Add Admin', 'Give admin dashboard access', UserRoundCog],
            ['delete-admin', 'Delete Admin', 'Remove another admin account', Shield]
          ] : [])
        ].map(([action, title, description, Icon]) => (
          <button
            type="button"
            key={action}
            className={`management-card ${managementAction === action ? 'selected' : ''}`}
            onClick={() => { setManagementAction(action); setMessage(''); setDeleteSearch(''); }}
          >
            <Icon size={22} />
            <strong>{title}</strong>
            <span>{description}</span>
          </button>
        ))}
      </div>
      {(managementAction === 'add-employee' || managementAction === 'add-admin') && (
        <form onSubmit={submitEmployee} className="panel employee-form management-form">
          <h3>{managementAction === 'add-admin' ? 'Add Admin' : 'Add Employee'}</h3>
          <input type="text" placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <input type="text" placeholder="Position" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} required />
          {managementAction === 'add-employee' && (
            <>
              <input type="number" min="1" max="120" placeholder="Age" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} required />
              <input type="text" placeholder="Employee ID code" value={form.employeeCode} onChange={(e) => setForm({ ...form, employeeCode: e.target.value.trim() })} required />
            </>
          )}
          <input type="text" placeholder="Username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required />
          <input type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          {user.role === 'superadmin' ? (
            <label>Location
              <select value={form.locationId} onChange={(e) => setForm({ ...form, locationId: e.target.value, shiftId: '' })} required>
                <option value="">Select location</option>
                {locations.map((location) => <option key={location.id} value={location.id}>{location.name}{location.city ? ` - ${location.city}` : ''}</option>)}
              </select>
            </label>
          ) : (
            <label>Location
              <select value={String(user.locationId || '')} disabled>
                <option value={String(user.locationId || '')}>
                  {locations.find((location) => String(location.id) === String(user.locationId))?.name || user.locationName || 'Assigned location'}
                </option>
              </select>
            </label>
          )}
          <label>Shift
            <select value={form.shiftId || ''} onChange={(e) => setForm({ ...form, shiftId: e.target.value })}>
              <option value="">No shift</option>
              {availableShifts.map((shift) => <option key={shift.id} value={shift.id}>{shift.name} ({formatTime12Hour(shift.startTime)} - {formatTime12Hour(shift.endTime)})</option>)}
            </select>
          </label>
          {managementAction === 'add-employee' && (
            <fieldset className="leave-entitlement-fields">
              <legend>Leave allocation for {new Date().getFullYear()}</legend>
              {LEAVE_TYPES.map(([type, label]) => (
                <label key={type}>{label} <span>days</span>
                  <input type="number" min="0" max="365" step="1" value={form.leaveEntitlements[type]} onChange={(e) => setForm({ ...form, leaveEntitlements: { ...form.leaveEntitlements, [type]: e.target.value } })} required />
                </label>
              ))}
            </fieldset>
          )}
          <button type="submit" className="primary-btn"><Plus size={16} /> {managementAction === 'add-admin' ? 'Add Admin' : 'Add Employee'}</button>
        </form>
      )}
      {(managementAction === 'delete-employee' || managementAction === 'delete-admin' || managementAction === 'restore-user') && (
        <div className="panel management-list">
          <h3>{managementAction === 'delete-admin' ? 'Delete Admin' : managementAction === 'restore-user' ? 'Restore Deleted Account' : 'Delete Employee'}</h3>
          <label className="search-field">
            <Search size={16} />
            <input type="search" placeholder="Search by name, username or position" value={deleteSearch} onChange={(e) => setDeleteSearch(e.target.value)} />
          </label>
          {managementEmployees.map((employee) => (
            <div className="management-row" key={employee.id}>
              <div><strong>{employee.name}</strong><span>{employee.role === 'admin' ? 'Admin' : 'Employee'} · {employee.username} · {employee.position}</span></div>
              <button type="button" className="remove-btn" onClick={() => managementAction === 'delete-admin' ? removeAdmin(employee.id) : managementAction === 'restore-user' ? restoreEmployee(employee.id) : removeEmployee(employee.id)} disabled={managementAction === 'delete-admin' && employee.username === user.username}>
                {managementAction === 'restore-user' ? <RotateCcw size={14} /> : <UserMinus size={14} />}
                {employee.username === user.username ? 'Current admin' : managementAction === 'restore-user' ? 'Restore' : 'Delete'}
              </button>
            </div>
          ))}
          {managementEmployees.length === 0 && <p className="empty-state">No matching {managementAction === 'delete-admin' ? 'admins' : managementAction === 'restore-user' ? 'deleted accounts' : 'employees'} found.</p>}
        </div>
      )}
      {message && <p className="notice">{message}</p>}
    </section>
  );
}

export default UserManagementSection;
