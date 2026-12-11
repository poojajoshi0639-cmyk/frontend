const { getDbPool } = require('../config/database');
const { elapsedSeconds, formatWorkingHours } = require('../utils/time');

function requirePool() {
  const pool = getDbPool();
  if (!pool) throw new Error('Database is unavailable. Start MySQL and try again.');
  return pool;
}

function mapAttendanceRow(row) {
  return {
    id: row.id,
    userId: row.userId,
    name: row.name,
    position: row.position,
    locationId: row.locationId,
    locationName: row.locationName,
    locationTimeZone: row.locationTimeZone,
    shiftStartTime: row.shiftStartTime,
    shiftEndTime: row.shiftEndTime,
    date: row.date,
    checkIn: row.checkIn,
    checkOut: row.checkOut,
    rawCheckIn: row.rawCheckIn,
    rawCheckOut: row.rawCheckOut,
    statusOverride: row.statusOverride,
    status: row.status,
    workingSeconds: row.rawCheckOut ? elapsedSeconds(row.rawCheckIn, row.rawCheckOut) : 0,
    workingHours: row.rawCheckOut
      ? formatWorkingHours(elapsedSeconds(row.rawCheckIn, row.rawCheckOut))
      : row.checkOut
        ? formatWorkingHours(Number(row.workingSeconds) || 0)
        : null
  };
}

async function getAttendanceRows(userId, selectedDate, actor) {
  const pool = requirePool();
  const values = [];
  let filters = 'WHERE 1 = 1';
  if (userId) {
    filters += ' AND a.user_id = ?';
    values.push(userId);
  }
  if (selectedDate) {
    filters += ' AND a.date = ?';
    values.push(selectedDate);
  }
  if (actor && actor.role !== 'superadmin' && actor.locationId) {
    filters += ' AND u.location_id = ?';
    values.push(actor.locationId);
  }

  const [rows] = await pool.query(
    `SELECT a.id, u.id AS userId, u.name, u.position, u.location_id AS locationId, l.name AS locationName,
      COALESCE(l.time_zone, (SELECT time_zone FROM organization_settings WHERE id = 1), 'UTC') AS locationTimeZone,
      COALESCE(a.shift_start_time, s.start_time, '10:00:00') AS shiftStartTime,
      COALESCE(a.shift_end_time, s.end_time, '18:00:00') AS shiftEndTime,
      DATE_FORMAT(a.date, '%Y-%m-%d') AS date,
      a.check_in AS checkIn, a.check_out AS checkOut,
      a.raw_check_in AS rawCheckIn, a.raw_check_out AS rawCheckOut,
      a.status_override AS statusOverride,
      a.working_seconds AS workingSeconds, a.working_hours AS workingHours,
      COALESCE(a.status, 'Absent') AS status
      FROM attendance a
      INNER JOIN users u ON u.id = a.user_id
      LEFT JOIN locations l ON l.id = COALESCE(a.location_id, u.location_id)
      LEFT JOIN shifts s ON s.id = u.shift_id
      ${filters}
      ORDER BY a.date DESC, a.id ASC`,
    values
  );
  return rows.map(mapAttendanceRow);
}

module.exports = { getAttendanceRows };