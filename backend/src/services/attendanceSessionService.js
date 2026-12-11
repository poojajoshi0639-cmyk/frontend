const { getDbPool } = require('../config/database');
const { getUserById } = require('./userRepository');
const { getAttendanceRows } = require('./attendanceDataService');
const {
  today,
  localDateKey,
  addDateDays,
  isSundayDate,
  timeString,
  zonedDateTime,
  checkoutDeadline,
  elapsedSeconds,
  formatWorkingHours,
  summarizeSessions
} = require('../utils/time');

function requirePool() {
  const pool = getDbPool();
  if (!pool) throw new Error('Database is unavailable. Start MySQL and try again.');
  return pool;
}

async function getApprovedLeave(userId, dateKey) {
  if (!userId || !dateKey) return null;
  const pool = requirePool();
  const [rows] = await pool.query(
    `SELECT leave_type AS leaveType FROM leave_requests
     WHERE requester_id = ? AND status = 'approved' AND start_date <= ? AND end_date >= ? LIMIT 1`,
    [userId, dateKey, dateKey]
  );
  return rows[0]?.leaveType || null;
}

async function getPublicHoliday(dateKey) {
  if (!dateKey) return null;
  const pool = requirePool();
  const [rows] = await pool.query(
    'SELECT name FROM public_holidays WHERE holiday_date = ? ORDER BY name LIMIT 1',
    [dateKey]
  );
  return rows[0]?.name || null;
}

function applyCheckoutDeadline(summary, rows, now = new Date(), attendanceDate = rows[0]?.date, leaveType = null, holidayName = null) {
  const active = rows.find((row) => row.rawCheckIn && !row.checkOut);
  const deadline = active && checkoutDeadline(active.date, active.shiftStartTime, active.shiftEndTime, active.locationTimeZone);
  const checkoutMissed = Boolean(deadline && now > deadline);
  const currentSummary = checkoutMissed
    ? {
      ...summary,
      activeSessionStartedAt: null,
      workingSeconds: elapsedSeconds(active.rawCheckIn, deadline),
      workingHours: formatWorkingHours(elapsedSeconds(active.rawCheckIn, deadline))
    }
    : summary;
  const hasCheckIn = rows.some((row) => row.rawCheckIn || row.checkIn);
  const arrivalStatus = hasCheckIn
    ? rows.some((row) => row.status === 'Late') ? 'Late' : 'On time'
    : null;
  const override = [...rows].reverse().find((row) => ['Present', 'Late', 'Absent'].includes(row.statusOverride))?.statusOverride;
  const leaveLabels = { paid: 'Paid leave', unpaid: 'Unpaid leave', birthday: 'Birthday leave', paternity: 'Paternity leave' };
  const attendanceStatus = holidayName
    ? holidayName
    : isSundayDate(attendanceDate)
      ? 'Weekly off'
      : hasCheckIn
        ? (override || (checkoutMissed ? 'Absent' : 'Present'))
        : (leaveType ? leaveLabels[leaveType] || 'Leave' : (override || 'Absent'));
  return {
    ...currentSummary,
    arrivalStatus,
    attendanceStatus,
    status: attendanceStatus
  };
}

async function getCurrentSession(userId, selectedDate) {
  if (selectedDate) {
    const rows = await getAttendanceRows(userId, selectedDate);
    const leaveType = await getApprovedLeave(userId, selectedDate);
    const holidayName = await getPublicHoliday(selectedDate);
    return { ...applyCheckoutDeadline(summarizeSessions(rows), rows, new Date(), selectedDate, leaveType, holidayName), date: selectedDate };
  }

  const user = await getUserById(userId);
  const timeZone = user?.locationTimeZone;
  const currentDate = today(timeZone);
  let rows = await getAttendanceRows(userId, currentDate);
  if (!rows.some((row) => row.rawCheckIn && !row.checkOut)) {
    const previousDate = addDateDays(currentDate, -1);
    const previousRows = await getAttendanceRows(userId, previousDate);
    const previousActive = previousRows.find((row) => row.rawCheckIn && !row.checkOut);
    const deadline = previousActive && checkoutDeadline(previousActive.date, previousActive.shiftStartTime, previousActive.shiftEndTime, previousActive.locationTimeZone || timeZone);
    if (deadline && new Date() <= deadline) {
      rows = previousRows;
      return { ...applyCheckoutDeadline(summarizeSessions(rows), rows, new Date(), previousDate), date: previousDate };
    }
  }
  const leaveType = await getApprovedLeave(userId, currentDate);
  const holidayName = await getPublicHoliday(currentDate);
  return { ...applyCheckoutDeadline(summarizeSessions(rows), rows, new Date(), currentDate, leaveType, holidayName), date: currentDate };
}

async function createSession(userId, now = new Date()) {
  const pool = requirePool();
  const user = await getUserById(userId);
  if (!user) throw new Error('User not found.');

  const timeZone = user.locationTimeZone;
  const currentDate = today(timeZone);
  const shiftStartTime = user.shiftStartTime || '10:00:00';
  const shiftEndTime = user.shiftEndTime || '18:00:00';
  const overnightShift = String(shiftEndTime).slice(0, 8) <= String(shiftStartTime).slice(0, 8);
  let attendanceDate = currentDate;
  if (overnightShift && timeString(now, timeZone) < String(shiftEndTime).slice(0, 8)) {
    attendanceDate = addDateDays(currentDate, -1);
  }
  if (isSundayDate(attendanceDate)) {
    throw new Error('Sunday is a weekly off. Check-in is not allowed on this day.');
  }
  const holidayName = await getPublicHoliday(attendanceDate);
  if (holidayName) {
    throw new Error(`${holidayName} is a public holiday. Check-in is not allowed on this day.`);
  }

  const existing = await getCurrentSession(userId, attendanceDate);
  const [openSessions] = await pool.query(
    'SELECT id FROM attendance WHERE user_id = ? AND date = ? AND raw_check_in IS NOT NULL AND check_out IS NULL LIMIT 1',
    [userId, attendanceDate]
  );
  if (openSessions.length) return existing;

  const checkInDeadline = checkoutDeadline(attendanceDate, shiftStartTime, shiftEndTime, timeZone);
  if (checkInDeadline && now > checkInDeadline) throw new Error('The check-in window has closed. Your attendance is marked absent.');

  const checkIn = timeString(now, timeZone);
  const shiftStart = zonedDateTime(attendanceDate, String(shiftStartTime).slice(0, 8), timeZone || 'UTC');
  const status = now > shiftStart ? 'Late' : 'Present';

  await pool.query(
    `INSERT INTO attendance
      (id, user_id, location_id, date, check_in, status, raw_check_in, shift_start_time, shift_end_time, working_seconds)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
    [Date.now(), userId, user.locationId, attendanceDate, checkIn, status, now, shiftStartTime, shiftEndTime]
  );
  return getCurrentSession(userId, attendanceDate);
}

async function completeSession(userId, now = new Date()) {
  const pool = requirePool();
  const [rows] = await pool.query(
    `SELECT a.id, a.raw_check_in AS rawCheckIn, DATE_FORMAT(a.date, '%Y-%m-%d') AS date,
      COALESCE(a.shift_start_time, s.start_time, '10:00:00') AS shiftStartTime,
      COALESCE(a.shift_end_time, s.end_time, '18:00:00') AS shiftEndTime,
      COALESCE(l.time_zone, (SELECT time_zone FROM organization_settings WHERE id = 1), 'UTC') AS locationTimeZone
      FROM attendance a LEFT JOIN users u ON u.id = a.user_id
      LEFT JOIN locations l ON l.id = COALESCE(a.location_id, u.location_id)
      LEFT JOIN shifts s ON s.id = u.shift_id
      WHERE a.user_id = ? AND a.raw_check_in IS NOT NULL AND a.check_out IS NULL ORDER BY a.date DESC, a.id DESC LIMIT 1`,
    [userId]
  );
  const activeRow = rows[0];
  if (!activeRow) return null;
  const deadline = checkoutDeadline(activeRow.date, activeRow.shiftStartTime, activeRow.shiftEndTime, activeRow.locationTimeZone);
  if (deadline && now > deadline) throw new Error('The checkout window has closed. Your attendance is marked absent.');
  const workingSeconds = elapsedSeconds(activeRow.rawCheckIn, now);
  const workingHours = formatWorkingHours(workingSeconds);

  await pool.query(
    `UPDATE attendance SET check_out = ?, raw_check_out = ?, working_hours = ?, working_seconds = ?
      WHERE id = ?`,
    [timeString(now, activeRow.locationTimeZone), now, workingHours, workingSeconds, activeRow.id]
  );
  return getCurrentSession(userId, activeRow.date);
}

module.exports = {
  getApprovedLeave,
  getPublicHoliday,
  applyCheckoutDeadline,
  getCurrentSession,
  createSession,
  completeSession
};