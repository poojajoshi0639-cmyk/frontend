import { jsPDF } from 'jspdf';
import { formatTime12Hour } from '../../utils/date';

function formatSessionDetails(entry) {
  return (entry.sessions || []).map((session, index) =>
    `#${index + 1} ${formatTime12Hour(session.checkIn)} - ${formatTime12Hour(session.checkOut)}`
  ).join('; ') || '--';
}

export function downloadEmployeeReportCsv(employeeReport) {
  if (!employeeReport) return;
  const reportSubject = employeeReport.employee.role === 'admin' ? 'Admin' : 'Employee';
  const rows = [
    [`${reportSubject} Attendance Report`],
    [reportSubject, employeeReport.employee.name],
    ['Position', employeeReport.employee.position],
    ['Assigned Shift', employeeReport.employee.shiftName || 'No shift assigned'],
    ['Shift Timing', employeeReport.employee.shiftStartTime && employeeReport.employee.shiftEndTime ? `${formatTime12Hour(employeeReport.employee.shiftStartTime)} - ${formatTime12Hour(employeeReport.employee.shiftEndTime)}` : '--'],
    [],
    ['Metric', 'Value'],
    ['Total Logs', employeeReport.totalLogs],
    ['Present', employeeReport.presentCount],
    ['Late', employeeReport.lateCount],
    ['Absent', employeeReport.absentCount || 0],
    ['Total Check-ins', employeeReport.totalCheckIns || 0],
    ['Total Check-outs', employeeReport.totalCheckOuts || 0],
    ['Total Hours', `${employeeReport.totalHours}h`],
    [],
    ['Date', 'Shift', 'Arrival', 'Attendance', 'Check-in Count', 'Check-out Count', 'Session Details', 'Working Hours'],
    ...employeeReport.logs.map((entry) => [
      entry.date,
      entry.shiftStartTime && entry.shiftEndTime ? `${formatTime12Hour(entry.shiftStartTime)} - ${formatTime12Hour(entry.shiftEndTime)}` : '--',
      entry.arrivalStatus || '--',
      entry.attendanceStatus || entry.status,
      entry.checkInCount || 0,
      entry.checkOutCount || 0,
      formatSessionDetails(entry),
      entry.workingHours || '-'
    ])
  ];
  const csv = rows.map((row) => row.map((value) => {
    const text = String(value ?? '');
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  }).join(',')).join('\n');
  const blob = new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${employeeReport.employee.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-${reportSubject.toLowerCase()}-attendance-report.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function downloadEmployeeReportPdf(employeeReport) {
  if (!employeeReport) return;
  const reportSubject = employeeReport.employee.role === 'admin' ? 'Admin' : 'Employee';
  const documentPdf = new jsPDF();
  const left = 14;
  let y = 18;
  const lineHeight = 7;
  const ensureSpace = (requiredHeight) => {
    if (y + requiredHeight > 282) {
      documentPdf.addPage();
      y = 18;
    }
  };

  documentPdf.setFontSize(18);
  documentPdf.setFont('helvetica', 'bold');
  documentPdf.text(`${reportSubject} Attendance Report`, left, y);
  y += 11;
  documentPdf.setFontSize(11);
  documentPdf.setFont('helvetica', 'normal');
  documentPdf.text(`${reportSubject}: ${employeeReport.employee.name}`, left, y);
  y += lineHeight;
  documentPdf.text(`Position: ${employeeReport.employee.position}`, left, y);
  y += lineHeight;
  documentPdf.text(`Assigned shift: ${employeeReport.employee.shiftName || 'No shift assigned'}`, left, y);
  y += lineHeight;
  if (employeeReport.employee.shiftStartTime && employeeReport.employee.shiftEndTime) {
    documentPdf.text(`Shift timing: ${formatTime12Hour(employeeReport.employee.shiftStartTime)} - ${formatTime12Hour(employeeReport.employee.shiftEndTime)}`, left, y);
    y += lineHeight;
  }
  y += 5;

  documentPdf.setFont('helvetica', 'bold');
  documentPdf.text('Summary', left, y);
  y += lineHeight;
  documentPdf.setFont('helvetica', 'normal');
  [
    ['Total Logs', employeeReport.totalLogs],
    ['Present', employeeReport.presentCount],
    ['Late', employeeReport.lateCount],
    ['Absent', employeeReport.absentCount || 0],
    ['Total Check-ins', employeeReport.totalCheckIns || 0],
    ['Total Check-outs', employeeReport.totalCheckOuts || 0],
    ['Total Hours', `${employeeReport.totalHours}h`]
  ].forEach(([label, value]) => {
    documentPdf.text(`${label}: ${value}`, left, y);
    y += lineHeight;
  });
  y += 5;

  const columns = [14, 35, 62, 81, 98, 115, 188];
  const headers = ['Date', 'Shift', 'Arrival', 'In #', 'Out #', 'Session details', 'Hours'];
  const drawTableHeader = () => {
    documentPdf.setFillColor(242, 235, 255);
    documentPdf.rect(left - 2, y - 5, 182, 8, 'F');
    documentPdf.setFont('helvetica', 'bold');
    headers.forEach((header, index) => documentPdf.text(header, columns[index], y));
    documentPdf.setFont('helvetica', 'normal');
    y += 9;
  };

  documentPdf.setFont('helvetica', 'bold');
  documentPdf.text('Attendance Details', left, y);
  y += 9;
  drawTableHeader();
  employeeReport.logs.forEach((entry) => {
    const sessionLines = documentPdf.splitTextToSize(formatSessionDetails(entry), 72);
    const rowHeight = Math.max(lineHeight, sessionLines.length * 5);
    ensureSpace(rowHeight + 2);
    if (y === 18) drawTableHeader();
    [
      entry.date,
      entry.shiftStartTime && entry.shiftEndTime ? `${formatTime12Hour(entry.shiftStartTime)}-${formatTime12Hour(entry.shiftEndTime)}` : '--',
      entry.arrivalStatus || '--',
      entry.checkInCount || 0,
      entry.checkOutCount || 0
    ]
      .forEach((value, index) => documentPdf.text(String(value), columns[index], y));
    documentPdf.text(sessionLines, columns[4], y);
    documentPdf.text(String(entry.workingHours || '-'), columns[5], y);
    y += rowHeight;
  });

  documentPdf.save(`${employeeReport.employee.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-${reportSubject.toLowerCase()}-attendance-report.pdf`);
}
