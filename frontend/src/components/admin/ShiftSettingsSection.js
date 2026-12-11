import { useEffect, useState } from 'react';
import { Clock3, Plus, Save, Trash2 } from 'lucide-react';
import { formatTime12Hour } from '../../utils/date';

const SHIFT_HOURS = Array.from({ length: 12 }, (_, index) => String(index + 1));
const SHIFT_MINUTES = Array.from({ length: 60 }, (_, index) => String(index).padStart(2, '0'));

function toShiftTime(hour, minute, period) {
  const hour24 = (Number(hour) % 12) + (period === 'PM' ? 12 : 0);
  return `${String(hour24).padStart(2, '0')}:${minute}`;
}

function ShiftTimeInput({ label, value, onChange }) {
  const [rawHour = '10', rawMinute = '00'] = String(value || '10:00').split(':');
  const hour24 = Number(rawHour);
  const hour = String((hour24 % 12) || 12);
  const minute = rawMinute.slice(0, 2);
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const update = (nextHour, nextMinute, nextPeriod) => onChange(toShiftTime(nextHour, nextMinute, nextPeriod));

  return (
    <label className="shift-time-input">
      {label}
      <span>
        <select aria-label={`${label} hour`} value={hour} onChange={(event) => update(event.target.value, minute, period)}>
          {SHIFT_HOURS.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
        <select aria-label={`${label} minute`} value={minute} onChange={(event) => update(hour, event.target.value, period)}>
          {SHIFT_MINUTES.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
        <select aria-label={`${label} AM or PM`} value={period} onChange={(event) => update(hour, minute, event.target.value)}>
          <option>AM</option><option>PM</option>
        </select>
      </span>
    </label>
  );
}

function ShiftSettingsSection({ userRole, employees, shifts, onCreateShift, onDeleteShift, onAssignUser }) {
  const [shiftForm, setShiftForm] = useState({ name: '', startTime: '10:00', endTime: '18:00' });
  const [assignmentDrafts, setAssignmentDrafts] = useState({});
  const [message, setMessage] = useState('');

  useEffect(() => {
    setAssignmentDrafts(Object.fromEntries(employees.map((employee) => [String(employee.id), {
      shiftId: employee.shiftId ? String(employee.shiftId) : '',
      adminId: employee.adminId ? String(employee.adminId) : ''
    }])));
  }, [employees]);

  const visibleUsers = employees.filter((employee) => userRole === 'superadmin' || employee.role === 'employee');

  const changeAssignment = (employeeId, field, value) => {
    setAssignmentDrafts((current) => ({
      ...current,
      [String(employeeId)]: { ...current[String(employeeId)], [field]: value }
    }));
  };

  const submitShift = async (event) => {
    event.preventDefault();
    setMessage('');
    try {
      await onCreateShift(shiftForm);
      setShiftForm({ name: '', startTime: '10:00', endTime: '18:00' });
      setMessage('Shift added.');
    } catch (error) {
      setMessage(error.message || 'Unable to add shift.');
    }
  };

  const saveAssignment = async (employee) => {
    setMessage('');
    try {
      await onAssignUser(employee.id, assignmentDrafts[String(employee.id)] || {});
      setMessage(`${employee.name} assignment updated.`);
    } catch (error) {
      setMessage(error.message || 'Unable to update assignment.');
    }
  };

  return (
    <section className="shift-settings-page">
      <div className="panel-header"><div><p className="eyebrow">{userRole === 'superadmin' ? 'Superadmin shift settings' : 'Branch employee shifts'}</p><h2>Shift Settings</h2></div><Clock3 size={24} /></div>
      <div className="panel shift-settings-panel">
        {userRole === 'superadmin' && (
          <form className="shift-create-form" onSubmit={submitShift}>
            <input aria-label="Shift name" placeholder="Shift name" value={shiftForm.name} onChange={(event) => setShiftForm({ ...shiftForm, name: event.target.value })} required />
            <ShiftTimeInput label="Starts" value={shiftForm.startTime} onChange={(startTime) => setShiftForm({ ...shiftForm, startTime })} />
            <ShiftTimeInput label="Ends" value={shiftForm.endTime} onChange={(endTime) => setShiftForm({ ...shiftForm, endTime })} />
            <button className="primary-btn" type="submit"><Plus size={16} /> Add shift</button>
          </form>
        )}
        <div className="shift-list">
          {shifts.map((shift) => (
            <div className="shift-list-row" key={shift.id}>
              <div><strong>{shift.name}</strong><span>{formatTime12Hour(shift.startTime)} to {formatTime12Hour(shift.endTime)} · {shift.locationName}</span></div>
              {userRole === 'superadmin' && <button className="remove-btn" type="button" aria-label={`Delete ${shift.name}`} title="Delete shift" onClick={async () => {
                try { await onDeleteShift(shift.id); setMessage('Shift deleted.'); }
                catch (error) { setMessage(error.message || 'Unable to delete shift.'); }
              }}><Trash2 size={16} /></button>}
            </div>
          ))}
          {shifts.length === 0 && <p className="empty-state">No shifts have been created.</p>}
        </div>
      </div>
      <div className="panel shift-assignment-panel">
        <div className="panel-header"><div><p className="eyebrow">People</p><h3>Employee shift assignments</h3></div></div>
        <div className="shift-assignment-list">
          {visibleUsers.map((employee) => {
            const draft = assignmentDrafts[String(employee.id)] || { shiftId: '', adminId: '' };
            const employeeShifts = shifts.filter((shift) => !shift.locationId || String(shift.locationId) === String(employee.locationId));
            const locationAdmins = employees.filter((person) => person.role === 'admin' && String(person.locationId) === String(employee.locationId));
            return (
              <form className="shift-assignment-row" key={employee.id} onSubmit={(event) => { event.preventDefault(); saveAssignment(employee); }}>
                <div className="shift-person"><strong>{employee.name}</strong><span>{employee.role === 'admin' ? 'Admin' : employee.position}</span></div>
                <label>Shift
                  <select value={draft.shiftId} onChange={(event) => changeAssignment(employee.id, 'shiftId', event.target.value)}>
                    <option value="">No shift</option>
                    {employeeShifts.map((shift) => <option key={shift.id} value={shift.id}>{shift.name} ({formatTime12Hour(shift.startTime)}-{formatTime12Hour(shift.endTime)})</option>)}
                  </select>
                </label>
                {userRole === 'superadmin' && employee.role === 'employee' && (
                  <label>Admin
                    <select value={draft.adminId} onChange={(event) => changeAssignment(employee.id, 'adminId', event.target.value)}>
                      <option value="">No admin</option>
                      {locationAdmins.map((admin) => <option key={admin.id} value={admin.id}>{admin.name}</option>)}
                    </select>
                  </label>
                )}
                <button className="secondary-btn" type="submit"><Save size={15} /> Save</button>
              </form>
            );
          })}
          {visibleUsers.length === 0 && <p className="empty-state">No employees available for shift assignment.</p>}
        </div>
      </div>
      {message && <p className="notice">{message}</p>}
    </section>
  );
}

export default ShiftSettingsSection;