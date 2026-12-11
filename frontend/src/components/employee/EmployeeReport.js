import { useState } from 'react';
import { FileBarChart } from 'lucide-react';
import { formatClock } from '../../utils/workingHours';
import { formatTime12Hour } from '../../utils/date';

function EmployeeReport({ user, attendanceHistory }) {
  const [reportPeriod, setReportPeriod] = useState('monthly');
  const periodStart = new Date();
  if (reportPeriod === 'daily') {
    periodStart.setHours(0, 0, 0, 0);
  } else if (reportPeriod === 'weekly') {
    const day = periodStart.getDay() || 7;
    periodStart.setDate(periodStart.getDate() - day + 1);
    periodStart.setHours(0, 0, 0, 0);
  } else if (reportPeriod === 'monthly') {
    periodStart.setDate(1);
    periodStart.setHours(0, 0, 0, 0);
  } else {
    periodStart.setMonth(0, 1);
    periodStart.setHours(0, 0, 0, 0);
  }
  const periodStartKey = `${periodStart.getFullYear()}-${String(periodStart.getMonth() + 1).padStart(2, '0')}-${String(periodStart.getDate()).padStart(2, '0')}`;
  const periodEntries = attendanceHistory.filter((entry) => entry.date >= periodStartKey);
  const periodSeconds = periodEntries.reduce((total, entry) => total + (Number(entry.workingSeconds) || 0), 0);
  const periodHours = formatClock(periodSeconds).label;
  const periodPresent = periodEntries.filter((entry) => (entry.attendanceStatus || entry.status) === 'Present').length;
  const periodCompleted = periodEntries.filter((entry) => entry.checkOut).length;
  const periodLate = periodEntries.filter((entry) => entry.arrivalStatus === 'Late').length;

  return (
    <section className="detail-panel employee-panel">
      <div className="panel-title-row">
        <div><p className="eyebrow">Personal summary</p><h2>My attendance report</h2></div>
        <FileBarChart size={22} className="panel-accent" />
      </div>
      <div className="report-period-toolbar">
        <label>View period
          <select value={reportPeriod} onChange={(event) => setReportPeriod(event.target.value)}>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="yearly">Yearly</option>
          </select>
        </label>
        <span>{periodEntries.length} attendance sessions</span>
      </div>
      <p className="report-shift-summary"><strong>Assigned shift:</strong> {user.shiftName || 'No shift assigned'}{user.shiftStartTime && user.shiftEndTime ? ` · ${formatTime12Hour(user.shiftStartTime)} - ${formatTime12Hour(user.shiftEndTime)}` : ''}</p>
      <div className="report-summary-grid employee-report-summary">
        <p><strong>Present days</strong><span>{periodPresent}</span></p>
        <p><strong>Completed sessions</strong><span>{periodCompleted}</span></p>
        <p><strong>Late arrivals</strong><span>{periodLate}</span></p>
        <p><strong>Total hours</strong><span>{periodHours}</span></p>
        <p><strong>All records</strong><span>{attendanceHistory.length}</span></p>
      </div>
    </section>
  );
}

export default EmployeeReport;
