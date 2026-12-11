import { useEffect, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import * as holidayApi from '../api/holidayApi';
import * as leaveApi from '../api/leaveApi';
import { localDateKey } from '../utils/date';
import LoadingState from './LoadingState';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const LEAVE_LABELS = { paid: 'Paid leave', unpaid: 'Unpaid leave', birthday: 'Birthday leave', paternity: 'Paternity leave' };

function CalendarSection({ user, token }) {
  const canManageHolidays = ['admin', 'superadmin'].includes(user.role);
  const canReviewLeave = canManageHolidays;
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(() => localDateKey());
  const [holidays, setHolidays] = useState([]);
  const [leaveRequests, setLeaveRequests] = useState([]);
  const visibleLeaveRequests = leaveRequests;
  const [holidayForm, setHolidayForm] = useState({ name: '', date: '', description: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [removingId, setRemovingId] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.allSettled([
      holidayApi.getPublicHolidays(token, month.getFullYear()),
      leaveApi.getLeaveHistory(token)
    ]).then(([holidayResult, leaveResult]) => {
      if (!active) return;
      if (holidayResult.status === 'fulfilled') setHolidays(holidayResult.value);
      else setMessage(holidayResult.reason.message || 'Unable to load public holidays.');
      setLeaveRequests(
        leaveResult.status === 'fulfilled'
          ? leaveResult.value.filter((request) => request.status === 'approved')
          : []
      );
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token, user.id, month.getFullYear(), canReviewLeave]);

  const addHoliday = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      const holiday = await holidayApi.createPublicHoliday(token, holidayForm);
      setHolidays((current) => [...current, holiday].sort((left, right) => left.date.localeCompare(right.date)));
      setHolidayForm({ name: '', date: '', description: '' });
      setMessage(`${holiday.name} added to the calendar.`);
    } catch (error) {
      setMessage(error.message || 'Unable to add this holiday.');
    } finally {
      setSaving(false);
    }
  };

  const removeHoliday = async (holiday) => {
    setRemovingId(String(holiday.id));
    setMessage('');
    try {
      await holidayApi.deletePublicHoliday(token, holiday.id);
      setHolidays((current) => current.filter((entry) => entry.id !== holiday.id));
      setMessage(`${holiday.name} removed from the calendar.`);
    } catch (error) {
      setMessage(error.message || 'Unable to remove this holiday.');
    } finally {
      setRemovingId('');
    }
  };

  const calendarStart = new Date(month.getFullYear(), month.getMonth(), 1 - new Date(month.getFullYear(), month.getMonth(), 1).getDay());
  const days = Array.from({ length: 42 }, (_, index) => {
    const date = new Date(calendarStart.getFullYear(), calendarStart.getMonth(), calendarStart.getDate() + index);
    const dateKey = localDateKey(date);
    return {
      date,
      dateKey,
      inMonth: date.getMonth() === month.getMonth(),
      holidays: holidays.filter((holiday) => holiday.date === dateKey),
      leaves: visibleLeaveRequests.filter((request) => request.startDate <= dateKey && request.endDate >= dateKey)
    };
  });
  const tableRows = [
    ...holidays.map((holiday) => ({
      id: `holiday-${holiday.id}`,
      date: holiday.date,
      name: holiday.name,
      type: 'Public holiday',
      status: 'Scheduled',
      details: holiday.description || 'All employees',
      holiday
    })),
    ...visibleLeaveRequests.filter((request) => request.startDate.slice(0, 7) <= `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}` && request.endDate.slice(0, 7) >= `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`).map((request) => ({
      id: `leave-${request.id}`,
      date: request.startDate,
      name: request.requesterName || 'Your leave',
      type: LEAVE_LABELS[request.leaveType] || request.leaveType,
      status: request.status,
      details: `${request.startDate} to ${request.endDate} · ${request.days} ${request.days === 1 ? 'day' : 'days'}`
    }))
  ].sort((left, right) => left.date.localeCompare(right.date) || left.name.localeCompare(right.name));
  const selectedDayRows = [
    ...holidays.filter((holiday) => holiday.date === selectedDate).map((holiday) => ({ id: `holiday-${holiday.id}`, name: holiday.name, type: 'Public holiday' })),
    ...visibleLeaveRequests.filter((request) => request.startDate <= selectedDate && request.endDate >= selectedDate).map((request) => ({
      id: `leave-${request.id}`,
      name: request.requesterName || 'Your leave',
      type: LEAVE_LABELS[request.leaveType] || request.leaveType
    }))
  ];

  return (
    <section className="calendar-page">
      <header className="calendar-page-header">
        <div><p className="eyebrow">Annual calendar</p><h2>Holidays &amp; leave dates</h2><span>Public holidays and visible leave requests for your team.</span></div>
        <CalendarDays size={25} />
      </header>

      <section className="calendar-month-panel" aria-label="Calendar">
        <div className="calendar-month-heading">
          <h3>{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h3>
          <div className="calendar-month-controls">
            <button type="button" onClick={() => { const previous = new Date(month.getFullYear(), month.getMonth() - 1, 1); setMonth(previous); setSelectedDate(localDateKey(previous)); }} aria-label="Previous month" title="Previous month"><ChevronLeft size={18} /></button>
            <button type="button" className="calendar-today-button" onClick={() => { const today = new Date(); setMonth(new Date(today.getFullYear(), today.getMonth(), 1)); setSelectedDate(localDateKey(today)); }}>Today</button>
            <button type="button" onClick={() => { const next = new Date(month.getFullYear(), month.getMonth() + 1, 1); setMonth(next); setSelectedDate(localDateKey(next)); }} aria-label="Next month" title="Next month"><ChevronRight size={18} /></button>
          </div>
        </div>
        <div className="calendar-weekdays" aria-hidden="true">{WEEKDAYS.map((day) => <span key={day}>{day}</span>)}</div>
        <div className="calendar-month-grid">
          {days.map(({ date, dateKey, inMonth, holidays: dayHolidays, leaves }) => (
            <button
              type="button"
              key={dateKey}
              className={`calendar-day${inMonth ? '' : ' outside-month'}${date.getDay() === 0 ? ' weekly-off' : ''}${dateKey === selectedDate ? ' selected' : ''}${dateKey === localDateKey() ? ' today' : ''}`}
              onClick={() => setSelectedDate(dateKey)}
              aria-pressed={dateKey === selectedDate}
              aria-label={`${date.toLocaleDateString()}, ${date.getDay() === 0 ? 'Weekly off, ' : ''}${dayHolidays.length} holidays, ${leaves.length} leave requests`}
            >
              <span className="calendar-day-number">{date.getDate()}</span>
              <span className="calendar-day-events">
                {date.getDay() === 0 && <span className="calendar-event weekly-off">Weekly off</span>}
                {dayHolidays.slice(0, 1).map((holiday) => <span className="calendar-event holiday" key={holiday.id}>{holiday.name}</span>)}
                {leaves.slice(0, 1).map((request) => <span className="calendar-event leave" key={request.id}>{LEAVE_LABELS[request.leaveType] || 'Leave'}</span>)}
                {dayHolidays.length + leaves.length > 2 && <small>+{dayHolidays.length + leaves.length - 2}</small>}
              </span>
            </button>
          ))}
        </div>
        <div className="calendar-selected-day">
          <strong>{new Date(`${selectedDate}T00:00:00`).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</strong>
          {new Date(`${selectedDate}T00:00:00`).getDay() === 0 && <span>Weekly off</span>}
          {selectedDayRows.length ? selectedDayRows.map((row) => <span key={row.id}>{row.name} · {row.type}</span>) : new Date(`${selectedDate}T00:00:00`).getDay() !== 0 && <span>No holidays or leave requests on this date.</span>}
        </div>
        <div className="calendar-legend"><span><i className="weekly-off" /> Weekly off</span><span><i className="holiday" /> Public holiday</span><span><i className="leave" /> Leave request</span></div>
      </section>

      <section className="calendar-table-panel" aria-label="Holiday and leave dates table">
        <div className="calendar-table-heading"><div><p className="eyebrow">Date-wise list</p><h3>Holidays &amp; leave requests</h3></div><span>{tableRows.length} entries</span></div>
        {message && <p className="leave-management-message" role="status">{message}</p>}
        <div className="calendar-table-scroll">
          <table className="calendar-entry-table">
            <thead><tr><th>Date</th><th>Name</th><th>Type</th><th>Status</th><th>Details</th>{canManageHolidays && <th aria-label="Actions" />}</tr></thead>
            <tbody>
              {loading ? <tr><td colSpan={canManageHolidays ? 6 : 5}><LoadingState label="Loading calendar entries..." compact /></td></tr> : tableRows.length ? tableRows.map((row) => (
                <tr key={row.id}>
                  <td>{new Date(`${row.date}T00:00:00`).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                  <td><strong>{row.name}</strong></td>
                  <td>{row.type}</td>
                  <td><span className={`calendar-entry-status ${row.status.toLowerCase()}`}>{row.status}</span></td>
                  <td>{row.details}</td>
                  {canManageHolidays && <td>{row.holiday && <button type="button" className="calendar-remove-button" onClick={() => removeHoliday(row.holiday)} disabled={removingId === String(row.holiday.id)} aria-label={`Remove ${row.holiday.name}`} title="Remove holiday"><Trash2 size={15} /></button>}</td>}
                </tr>
              )) : <tr><td colSpan={canManageHolidays ? 6 : 5}>No entries for this year yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      {canManageHolidays && (
        <details className="calendar-holiday-editor">
          <summary><Plus size={16} /> Add public holiday</summary>
          <form onSubmit={addHoliday}>
            <label>Holiday name<input value={holidayForm.name} onChange={(event) => setHolidayForm({ ...holidayForm, name: event.target.value })} maxLength="120" placeholder="Diwali" required /></label>
            <label>Date<input type="date" value={holidayForm.date} min={`${month.getFullYear()}-01-01`} max={`${month.getFullYear()}-12-31`} onChange={(event) => setHolidayForm({ ...holidayForm, date: event.target.value })} required /></label>
            <label>Description (optional)<input value={holidayForm.description} onChange={(event) => setHolidayForm({ ...holidayForm, description: event.target.value })} maxLength="500" placeholder="Festival of lights" /></label>
            <button type="submit" className="primary-btn" disabled={saving}>{saving ? 'Adding...' : 'Add holiday'}</button>
          </form>
        </details>
      )}
    </section>
  );
}

export default CalendarSection;