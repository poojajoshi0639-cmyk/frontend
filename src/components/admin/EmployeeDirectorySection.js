import { useState } from 'react';
import { Edit3, FileText, Search, Shield, Users, X } from 'lucide-react';
import ProfileDocuments from '../ProfileDocuments';

const LEAVE_TYPES = [
  ['paid', 'Paid leave'],
  ['unpaid', 'Unpaid leave'],
  ['birthday', 'Birthday leave'],
  ['paternity', 'Paternity leave']
];

function EmployeeDirectorySection({
  directoryRole,
  setDirectoryRole,
  directoryEmployees,
  employeeLocationSearch,
  setEmployeeLocationSearch,
  user,
  startEditingAdmin,
  startEditingEmployee,
  editingEmployee,
  editingAdmin,
  editForm,
  setEditForm,
  setEditingEmployee,
  setEditingAdmin,
  saveEmployee,
  saveAdmin,
  locations
}) {
  const [documentsProfile, setDocumentsProfile] = useState(null);

  return (
    <section className="content-grid directory-grid">
      <div className="panel large">
        <div className="panel-header">
          <div>
            <h3>{directoryRole === 'employee' ? 'Employee Directory' : 'Admin Directory'}</h3>
            <p className="panel-subtitle">{directoryEmployees.length} {directoryRole === 'employee' ? 'employees' : 'admins'}</p>
          </div>
          <div className="directory-toggle" role="group" aria-label="Directory type">
            <button type="button" className={directoryRole === 'employee' ? 'active' : ''} onClick={() => setDirectoryRole('employee')}><Users size={15} /> Employees</button>
            <button type="button" className={directoryRole === 'admin' ? 'active' : ''} onClick={() => setDirectoryRole('admin')}><Shield size={15} /> Admins</button>
          </div>
        </div>
        {directoryRole === 'employee' && (
          <label className="search-field" aria-label="Search employees by location">
            <Search size={16} />
            <input type="search" placeholder="Search employees by location" value={employeeLocationSearch} onChange={(e) => setEmployeeLocationSearch(e.target.value)} />
          </label>
        )}
        <table className="table">
          <thead>
            <tr>
              <th>S.No.</th><th>Name</th><th>Role</th><th>Position</th><th>Username</th><th>Location</th><th>Action</th>
            </tr>
          </thead>
          <tbody>
            {directoryEmployees.length > 0 ? directoryEmployees.map((employee, index) => (
              <tr key={employee.id}>
                <td>{index + 1}</td>
                <td>{employee.name}</td>
                <td>{employee.role}</td>
                <td>{employee.position}</td>
                <td>{employee.username}</td>
                <td>{employee.locationName || '-'}</td>
                <td>
                  {(directoryRole === 'employee' || (directoryRole === 'admin' && user.role === 'superadmin')) && (
                    <button type="button" className="table-action-btn" onClick={() => directoryRole === 'admin' ? startEditingAdmin(employee) : startEditingEmployee(employee)}>
                      <Edit3 size={14} /> Edit
                    </button>
                  )}
                  {(directoryRole === 'employee' || user.role === 'superadmin') && (
                    <button type="button" className="table-action-btn" onClick={() => setDocumentsProfile(employee)}>
                      <FileText size={14} /> Documents
                    </button>
                  )}
                </td>
              </tr>
            )) : (
              <tr><td colSpan="7" className="row-empty">No {directoryRole === 'employee' ? 'employees' : 'admins'} found.</td></tr>
            )}
          </tbody>
        </table>
        {editingEmployee && editForm && (
          <form className="employee-form edit-employee-form" onSubmit={saveEmployee}>
            <div className="panel-header">
              <h3>Edit {editingEmployee.name}</h3>
              <button type="button" className="icon-btn" aria-label="Close edit form" onClick={() => { setEditingEmployee(null); setEditForm(null); }}><X size={17} /></button>
            </div>
            <div className="edit-form-grid">
              <input type="text" placeholder="Full Name" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} required />
              <input type="text" placeholder="Position" value={editForm.position} onChange={(e) => setEditForm({ ...editForm, position: e.target.value })} required />
              <input type="number" min="1" max="120" placeholder="Age" value={editForm.age} onChange={(e) => setEditForm({ ...editForm, age: e.target.value })} required />
              <input type="text" placeholder="Employee ID code" value={editForm.employeeCode} onChange={(e) => setEditForm({ ...editForm, employeeCode: e.target.value.trim() })} required />
              <input type="text" placeholder="Username" value={editForm.username} onChange={(e) => setEditForm({ ...editForm, username: e.target.value })} required />
              <input type="password" placeholder="New password (optional)" value={editForm.password} onChange={(e) => setEditForm({ ...editForm, password: e.target.value })} />
            </div>
            <fieldset className="leave-entitlement-fields">
              <legend>Leave allocation for {new Date().getFullYear()}</legend>
              {LEAVE_TYPES.map(([type, label]) => (
                <label key={type}>{label} <span>days</span>
                  <input type="number" min="0" max="365" step="1" value={editForm.leaveEntitlements[type]} onChange={(e) => setEditForm({ ...editForm, leaveEntitlements: { ...editForm.leaveEntitlements, [type]: e.target.value } })} required />
                </label>
              ))}
            </fieldset>
            <button type="submit" className="primary-btn"><Edit3 size={16} /> Save profile</button>
          </form>
        )}
        {editingAdmin && editForm && (
          <form className="employee-form edit-employee-form" onSubmit={saveAdmin}>
            <div className="panel-header">
              <h3>Edit {editingAdmin.name}</h3>
              <button type="button" className="icon-btn" onClick={() => { setEditingAdmin(null); setEditForm(null); }}><X size={17} /></button>
            </div>
            <div className="edit-form-grid">
              <input type="text" placeholder="Full Name" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} required />
              <input type="text" placeholder="Position" value={editForm.position} onChange={(e) => setEditForm({ ...editForm, position: e.target.value })} required />
              <input type="number" placeholder="Age" value={editForm.age} onChange={(e) => setEditForm({ ...editForm, age: e.target.value })} />
              <input type="text" placeholder="Username" value={editForm.username} onChange={(e) => setEditForm({ ...editForm, username: e.target.value })} required />
              <input type="password" placeholder="New password (optional)" value={editForm.password} onChange={(e) => setEditForm({ ...editForm, password: e.target.value })} />
              <select value={editForm.locationId} onChange={(e) => setEditForm({ ...editForm, locationId: e.target.value })} required>
                {locations.map((location) => <option key={location.id} value={location.id}>{location.name}</option>)}
              </select>
            </div>
            <button type="submit" className="primary-btn"><Edit3 size={16} /> Save admin profile</button>
          </form>
        )}
        {documentsProfile && (
          <div className="directory-profile-documents">
            <div className="panel-header"><h3>{documentsProfile.name}</h3><button type="button" className="icon-btn" aria-label="Close documents" onClick={() => setDocumentsProfile(null)}><X size={17} /></button></div>
            <ProfileDocuments profileId={documentsProfile.id} token={user.token} title="Profile documents" />
          </div>
        )}
      </div>
    </section>
  );
}

export default EmployeeDirectorySection;
