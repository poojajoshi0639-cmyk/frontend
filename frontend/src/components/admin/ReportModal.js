import { Download, FileDown } from 'lucide-react';
import { downloadEmployeeReportCsv, downloadEmployeeReportPdf } from './reportDownloads';
import { formatTime12Hour } from '../../utils/date';
import LoadingState from '../LoadingState';

function ReportModal({ employeeReport, employeeReportError, onClose }) {
  const reportSubject = employeeReport?.employee.role === 'admin' ? 'Admin' : 'Employee';
  return (
    <div className="report-modal" role="dialog" aria-modal="true" aria-label={`${reportSubject} report`}>
      <div className="report-modal-content">
        <div className="panel-header">
          <div>
            <p className="eyebrow">Generated Report</p>
            <h2>{reportSubject} Attendance Report</h2>
          </div>
          <div className="report-actions">
            <button type="button" className="secondary-btn" onClick={() => downloadEmployeeReportCsv(employeeReport)} disabled={!employeeReport}>
              <Download size={15} /> Download CSV
            </button>
            <button type="button" className="secondary-btn" onClick={() => downloadEmployeeReportPdf(employeeReport)} disabled={!employeeReport}>
              <FileDown size={15} /> Download PDF
            </button>
            <button type="button" className="secondary-btn" onClick={onClose}>Close</button>
          </div>
        </div>
        {employeeReport ? (
          <div className="report-box">
            <h3>{employeeReport.employee.name}</h3>
            <p><strong>Position:</strong> {employeeReport.employee.position}</p>
            <p className="report-shift-summary"><strong>Assigned shift:</strong> {employeeReport.employee.shiftName || 'No shift assigned'}{employeeReport.employee.shiftStartTime && employeeReport.employee.shiftEndTime ? ` · ${formatTime12Hour(employeeReport.employee.shiftStartTime)} - ${formatTime12Hour(employeeReport.employee.shiftEndTime)}` : ''}</p>
            <div className="report-summary-grid">
              <p><strong>Total Logs</strong><span>{employeeReport.totalLogs}</span></p>
              <p><strong>Present</strong><span>{employeeReport.presentCount}</span></p>
              <p><strong>Late</strong><span>{employeeReport.lateCount}</span></p>
              <p><strong>Absent</strong><span>{employeeReport.absentCount || 0}</span></p>
              <p><strong>Total check-ins</strong><span>{employeeReport.totalCheckIns || 0}</span></p>
              <p><strong>Total check-outs</strong><span>{employeeReport.totalCheckOuts || 0}</span></p>
              <p><strong>Total Hours</strong><span>{employeeReport.totalHours}h</span></p>
            </div>
            <div className="report-table-wrap">
              <table className="table">
                <thead>
                  <tr><th>Date</th><th>Shift</th><th>Arrival</th><th>Attendance</th><th>Check-ins</th><th>Check-outs</th><th>Session details</th><th>Working Hours</th></tr>
                </thead>
                <tbody>
                  {employeeReport.logs.map((entry, index) => (
                    <tr key={index}>
                      <td>{entry.date}</td>
                      <td>{entry.shiftStartTime && entry.shiftEndTime ? `${formatTime12Hour(entry.shiftStartTime)} - ${formatTime12Hour(entry.shiftEndTime)}` : '--'}</td>
                      <td>{entry.arrivalStatus || '--'}</td>
                      <td>{entry.attendanceStatus || entry.status}</td>
                      <td>{entry.checkInCount || 0}</td>
                      <td>{entry.checkOutCount || 0}</td>
                      <td>
                        {entry.sessions?.length ? entry.sessions.map((session, sessionIndex) => (
                          <div className="report-session-detail" key={session.id || sessionIndex}>
                            <strong>#{sessionIndex + 1}</strong>
                            <span>{formatTime12Hour(session.checkIn)} - {formatTime12Hour(session.checkOut)}</span>
                            <small>{session.arrivalStatus} · {session.workingHours || 'In progress'}</small>
                          </div>
                        )) : '--'}
                      </td>
                      <td>{entry.workingHours || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : employeeReportError ? (
          <p className="notice" role="alert">{employeeReportError}</p>
        ) : (
          <LoadingState label="Loading report..." />
        )}
      </div>
    </div>
  );
}

export default ReportModal;
