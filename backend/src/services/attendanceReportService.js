const { getDbPool } = require('../config/database');
const { getUsers, getUserById } = require('./userRepository');
const {
  getApprovedLeave,
  getPublicHoliday,
  applyCheckoutDeadline
} = require('./attendanceSessionService');
const { getAttendanceRows } = require('./attendanceDataService');
const { today, addDateDays, summarizeSessions } = require('../utils/time');

function requirePool() {
  const pool = getDbPool();
  if (!pool) throw new Error('Database is unavailable. Start MySQL and try again.');
  return pool;
}

async function getAttendanceRecords(date, userId, actor, requestedLocationId, requestedRole = 'employee') {
  const selectedDate = date || today();
  const targetRole = actor?.role === 'superadmin' && requestedRole === 'admin' ? 'admin' : 'employee';
  const employees = (await getUsers(actor, requestedLocationId)).filter((entry) => entry.role === targetRole);
  const rows = await getAttendanceRows(userId, selectedDate, actor);
  const byUser = new Map();
  rows.forEach((row) => {
    const key = String(row.userId);
    if (!byUser.has(key)) byUser.set(key, []);
    byUser.get(key).push(row);
  });

  const targets = userId
    ? employees.filter((employee) => Number(employee.id) === Number(userId))
    : employees;

  return Promise.all(targets.map(async (employee) => {
    const sessions = byUser.get(String(employee.id)) || [];
    const leaveType = await getApprovedLeave(employee.id, selectedDate);
    const holidayName = await getPublicHoliday(selectedDate);
    const summary = applyCheckoutDeadline(summarizeSessions(sessions), sessions, new Date(), selectedDate, leaveType, holidayName);
    const recordedSessions = sessions.filter((session) => session.rawCheckIn || session.checkIn || session.checkOut);
    return {
      id: sessions[0]?.id || employee.id,
      userId: employee.id,
      role: employee.role,
      name: employee.name,
      position: employee.position,
      locationId: employee.locationId,
      locationName: employee.locationName,
      shiftName: employee.shiftName,
      shiftStartTime: sessions[0]?.shiftStartTime || employee.shiftStartTime,
      shiftEndTime: sessions[0]?.shiftEndTime || employee.shiftEndTime,
      date: selectedDate,
      checkIn: summary.checkIn,
      checkOut: summary.checkOut,
      arrivalStatus: summary.arrivalStatus,
      attendanceStatus: summary.attendanceStatus,
      checkInCount: recordedSessions.filter((session) => session.rawCheckIn || session.checkIn).length,
      checkOutCount: recordedSessions.filter((session) => session.rawCheckOut || session.checkOut).length,
      sessions: recordedSessions.map((session) => ({
        id: session.id,
        checkIn: session.checkIn,
        checkOut: session.checkOut,
        shiftStartTime: session.shiftStartTime,
        shiftEndTime: session.shiftEndTime,
        workingHours: session.workingHours,
        arrivalStatus: session.status === 'Late' ? 'Late' : 'On time'
      })),
      workingHours: summary.workingHours,
      workingSeconds: summary.workingSeconds,
      status: summary.status || 'Absent',
      sessionCount: summary.sessionCount,
      activeSessionStartedAt: summary.activeSessionStartedAt
    };
  }));
}

async function getAttendanceHistory(userId, actor) {
  const rows = await getAttendanceRows(userId, null, actor);
  const byDate = new Map();
  rows.forEach((row) => {
    if (!byDate.has(row.date)) byDate.set(row.date, []);
    byDate.get(row.date).push(row);
  });

  const pool = requirePool();
  const employee = await getUserById(userId);
  const [approvedLeaves] = await pool.query(
    `SELECT DATE_FORMAT(start_date, '%Y-%m-%d') AS startDate,
      DATE_FORMAT(end_date, '%Y-%m-%d') AS endDate, leave_type AS leaveType
     FROM leave_requests WHERE requester_id = ? AND status = 'approved' ORDER BY start_date`,
    [userId]
  );
  approvedLeaves.forEach((leave) => {
    for (let key = leave.startDate; key <= leave.endDate; key = addDateDays(key, 1)) {
      if (!byDate.has(key)) byDate.set(key, []);
    }
  });

  const entries = Array.from(byDate.entries()).sort((left, right) => right[0].localeCompare(left[0]));
  return Promise.all(entries.map(async ([date, sessions]) => {
    const firstSession = sessions[0];
    const leaveType = await getApprovedLeave(userId, date);
    const holidayName = await getPublicHoliday(date);
    const summary = applyCheckoutDeadline(summarizeSessions(sessions), sessions, new Date(), date, leaveType, holidayName);
    const recordedSessions = sessions.filter((session) => session.rawCheckIn || session.checkIn || session.checkOut);
    return {
      id: firstSession?.id || `leave-${userId}-${date}`,
      userId,
      name: firstSession?.name || employee?.name,
      position: firstSession?.position || employee?.position,
      shiftName: firstSession?.shiftName || employee?.shiftName,
      shiftStartTime: firstSession?.shiftStartTime || employee?.shiftStartTime || '10:00:00',
      shiftEndTime: firstSession?.shiftEndTime || employee?.shiftEndTime || '18:00:00',
      date,
      checkIn: summary.checkIn,
      checkOut: summary.checkOut,
      arrivalStatus: summary.arrivalStatus,
      attendanceStatus: summary.attendanceStatus,
      checkInCount: recordedSessions.filter((session) => session.rawCheckIn || session.checkIn).length,
      checkOutCount: recordedSessions.filter((session) => session.rawCheckOut || session.checkOut).length,
      sessions: recordedSessions.map((session) => ({
        id: session.id,
        checkIn: session.checkIn,
        checkOut: session.checkOut,
        shiftStartTime: session.shiftStartTime,
        shiftEndTime: session.shiftEndTime,
        workingHours: session.workingHours,
        arrivalStatus: session.status === 'Late' ? 'Late' : 'On time'
      })),
      workingHours: summary.workingHours,
      workingSeconds: summary.workingSeconds,
      status: summary.status,
      sessionCount: summary.sessionCount
    };
  }));
}

async function getEmployeeReport(employeeId, startDate, endDate, actor, targetRole = 'employee') {
  const employees = await getUsers(actor, undefined, true);
  const allowedRole = actor?.role === 'superadmin' && targetRole === 'admin' ? 'admin' : 'employee';
  const employee = employees.find((entry) => Number(entry.id) === Number(employeeId) && entry.role === allowedRole);
  if (!employee) return null;

  const logs = [];
  if (startDate || endDate) {
    const from = startDate || endDate;
    const to = endDate || startDate;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || from > to) {
      throw new Error('Invalid report date range');
    }
    for (let dateKey = from; dateKey <= to; dateKey = addDateDays(dateKey, 1)) {
      logs.push(...await getAttendanceRecords(dateKey, employeeId, actor, undefined, allowedRole));
    }
  } else {
    logs.push(...await getAttendanceHistory(employeeId, actor));
  }

  const presentCount = logs.filter((log) => (log.attendanceStatus || log.status) === 'Present').length;
  const lateCount = logs.filter((log) => log.arrivalStatus === 'Late').length;
  const absentCount = logs.filter((log) => (log.attendanceStatus || log.status) === 'Absent').length;
  const totalHours = logs.reduce((sum, item) => sum + (Number(item.workingSeconds) || 0) / 3600, 0);
  const totalCheckIns = logs.reduce((sum, log) => sum + (Number(log.checkInCount) || 0), 0);
  const totalCheckOuts = logs.reduce((sum, log) => sum + (Number(log.checkOutCount) || 0), 0);

  return {
    employee,
    totalLogs: logs.length,
    presentCount,
    lateCount,
    absentCount,
    totalCheckIns,
    totalCheckOuts,
    totalHours: Number(totalHours.toFixed(2)),
    logs
  };
}

module.exports = {
  getAttendanceRecords,
  getAttendanceHistory,
  getEmployeeReport
};