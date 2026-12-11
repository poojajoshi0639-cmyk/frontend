import { formatTime12Hour } from '../../utils/date';

function EmployeeAttendance({ attendanceHistory }) {
  return (
    <section className="detail-panel employee-panel">
      <div className="panel-title-row">
        <div><p className="eyebrow">Your records</p><h2>Attendance history</h2></div>
        <span className="record-count">{attendanceHistory.length} records</span>
      </div>
      {attendanceHistory.length > 0 ? (
        <div className="history-table-wrap">
          <table className="table history-table">
            <thead><tr><th>Date</th><th>Arrival</th><th>Attendance</th><th>Check in</th><th>Check out</th><th>Hours</th></tr></thead>
            <tbody>
              {attendanceHistory.map((entry) => (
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
      ) : <p className="empty-state">No previous attendance records yet.</p>}
    </section>
  );
}

export default EmployeeAttendance;
