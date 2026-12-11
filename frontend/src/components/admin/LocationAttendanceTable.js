import { formatTime12Hour } from '../../utils/date';

function LocationAttendanceTable({ logs }) {
  return (
    <div className="location-attendance-table-wrap">
      <table className="table">
        <thead><tr><th>Employee</th><th>Arrival</th><th>Attendance today</th><th>Check-in</th><th>Check-out</th><th>Working hours</th></tr></thead>
        <tbody>
          {logs.length > 0
            ? logs.map((log, index) => (
              <tr key={log.id || `${log.userId}-${index}`}>
                <td>{log.name}</td>
                <td>{log.arrivalStatus || '--'}</td>
                <td>{log.attendanceStatus || log.status || 'Absent'}</td>
                <td>{formatTime12Hour(log.checkIn)}</td>
                <td>{formatTime12Hour(log.checkOut)}</td>
                <td>{log.workingHours || '-'}</td>
              </tr>
            ))
            : <tr><td colSpan="6" className="row-empty">No employees found for this location.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

export default LocationAttendanceTable;