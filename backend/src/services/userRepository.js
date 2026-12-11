const { getDbPool } = require('../config/database');

const DEFAULT_LEAVE_ENTITLEMENTS = { paid: 12, unpaid: 0, birthday: 1, paternity: 15 };
const LEAVE_ENTITLEMENT_LABELS = { paid: 'Paid leave', unpaid: 'Unpaid leave', birthday: 'Birthday leave', paternity: 'Paternity leave', short: 'short leave' };

function requirePool() {
  const pool = getDbPool();
  if (!pool) throw new Error('Database is unavailable. Start MySQL and try again.');
  return pool;
}

function mapUser(row) {
  return {
    id: row.id,
    username: row.username,
    password: row.password,
    role: row.role,
    name: row.name,
    position: row.position,
    age: row.age,
    employeeCode: row.employee_code || row.employeeCode,
    locationId: row.location_id || row.locationId || null,
    locationName: row.location_name || row.locationName || null,
    countryCode: row.country_code || row.countryCode || null,
    countryName: row.country_name || row.countryName || null,
    locationTimeZone: row.locationTimeZone || row.time_zone || null,
    shiftId: row.shift_id || row.shiftId || null,
    shiftName: row.shift_name || row.shiftName || null,
    shiftStartTime: row.shift_start_time || row.shiftStartTime || null,
    shiftEndTime: row.shift_end_time || row.shiftEndTime || null,
    adminId: row.manager_admin_id || row.adminId || null,
    adminName: row.admin_name || row.adminName || null,
    leaveYear: row.leave_year || null,
    leaveEntitlements: {
      paid: Number(row.leave_paid_days ?? DEFAULT_LEAVE_ENTITLEMENTS.paid),
      unpaid: Number(row.leave_unpaid_days ?? DEFAULT_LEAVE_ENTITLEMENTS.unpaid),
      birthday: Number(row.leave_birthday_days ?? DEFAULT_LEAVE_ENTITLEMENTS.birthday),
      paternity: Number(row.leave_paternity_days ?? DEFAULT_LEAVE_ENTITLEMENTS.paternity),
      short: Number(row.leave_short_days ?? DEFAULT_LEAVE_ENTITLEMENTS.short)
    }
  };
}

function normalizeLeaveEntitlements(value = {}) {
  const entitlements = {};
  for (const [type, defaultDays] of Object.entries(DEFAULT_LEAVE_ENTITLEMENTS)) {
    const days = value[type] === undefined || value[type] === '' ? defaultDays : Number(value[type]);
    if (!Number.isInteger(days) || days < 0 || days > 365) {
      throw new Error(`${LEAVE_ENTITLEMENT_LABELS[type]} must be a whole number from 0 to 365.`);
    }
    entitlements[type] = days;
  }
  return entitlements;
}

function resolveEffectiveLocationId(actor, requestedLocationId) {
  if (!actor) return requestedLocationId || null;
  if (actor.role === 'employee') return actor.locationId || requestedLocationId || null;
  if (actor.role === 'admin') return actor.locationId || null;
  return requestedLocationId || null;
}

async function getUsers(actor, requestedLocationId, includeInactive = false) {
  const pool = requirePool();
  const locationId = resolveEffectiveLocationId(actor, requestedLocationId);
  const [rows] = await pool.query(
    `SELECT u.id, u.username, u.password, u.role, u.name, u.position, u.age, u.employee_code,
      u.location_id, l.name AS location_name, l.country_code, l.country_name,
      COALESCE(l.time_zone, (SELECT time_zone FROM organization_settings WHERE id = 1), 'UTC') AS locationTimeZone,
      u.shift_id, s.name AS shift_name,
      s.start_time AS shift_start_time, s.end_time AS shift_end_time,
      u.manager_admin_id, manager.name AS admin_name,
      leave_entitlements.leave_year, leave_entitlements.paid_days AS leave_paid_days,
      leave_entitlements.unpaid_days AS leave_unpaid_days, leave_entitlements.birthday_days AS leave_birthday_days,
      leave_entitlements.paternity_days AS leave_paternity_days
      FROM users u LEFT JOIN locations l ON l.id = u.location_id
      LEFT JOIN shifts s ON s.id = u.shift_id
      LEFT JOIN users manager ON manager.id = u.manager_admin_id
      LEFT JOIN employee_leave_entitlements leave_entitlements
        ON leave_entitlements.user_id = u.id AND leave_entitlements.leave_year = YEAR(CURDATE())
      WHERE ${includeInactive ? '1 = 1' : 'u.is_active = TRUE'}${locationId ? ' AND u.location_id = ?' : ''}
      ORDER BY u.id`,
    locationId ? [locationId] : []
  );
  return rows.map(mapUser);
}

async function getUserById(userId) {
  const pool = requirePool();
  const [rows] = await pool.query(
    `SELECT u.id, u.username, u.role, u.name, u.position, u.age, u.employee_code,
      u.location_id, l.name AS location_name, l.country_code, l.country_name,
      COALESCE(l.time_zone, (SELECT time_zone FROM organization_settings WHERE id = 1), 'UTC') AS locationTimeZone,
      u.shift_id, s.name AS shift_name,
      s.start_time AS shift_start_time, s.end_time AS shift_end_time,
      u.manager_admin_id, manager.name AS admin_name,
      leave_entitlements.leave_year, leave_entitlements.paid_days AS leave_paid_days,
      leave_entitlements.unpaid_days AS leave_unpaid_days, leave_entitlements.birthday_days AS leave_birthday_days,
      leave_entitlements.paternity_days AS leave_paternity_days
      FROM users u LEFT JOIN locations l ON l.id = u.location_id
      LEFT JOIN shifts s ON s.id = u.shift_id
      LEFT JOIN users manager ON manager.id = u.manager_admin_id
      LEFT JOIN employee_leave_entitlements leave_entitlements
        ON leave_entitlements.user_id = u.id AND leave_entitlements.leave_year = YEAR(CURDATE())
      WHERE u.id = ? AND u.is_active = TRUE`,
    [userId]
  );
  return rows[0] ? mapUser(rows[0]) : null;
}

module.exports = {
  requirePool,
  mapUser,
  normalizeLeaveEntitlements,
  getUsers,
  getUserById
};