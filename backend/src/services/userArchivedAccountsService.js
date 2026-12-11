const { requirePool, mapUser } = require('./userRepository');

async function getDeletedUsers(actor) {
  if (!actor || !['admin', 'superadmin'].includes(actor.role)) {
    throw new Error('Admin access is required to view deleted accounts.');
  }
  const pool = requirePool();
  const isAdmin = actor.role === 'admin';
  const [rows] = await pool.query(
    `SELECT u.id, u.username, u.password, u.role, u.name, u.position, u.age, u.employee_code,
      u.location_id, l.name AS location_name, u.shift_id, s.name AS shift_name,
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
      WHERE u.is_active = FALSE${isAdmin ? " AND u.role = 'employee' AND u.location_id = ?" : " AND u.role IN ('employee', 'admin')"}
      ORDER BY u.id`,
    isAdmin ? [actor.locationId] : []
  );
  return rows.map(mapUser);
}

module.exports = { getDeletedUsers };