const { requirePool, getUserById } = require('./userRepository');

async function assignUser(userId, assignment, actor) {
  if (!actor || !['admin', 'superadmin'].includes(actor.role)) throw new Error('Admin access is required to assign shifts.');
  const pool = requirePool();
  const { shiftId, adminId } = assignment;
  const [users] = await pool.query('SELECT id, role, location_id FROM users WHERE id = ? AND is_active = TRUE', [userId]);
  const user = users[0];
  if (!user || !['employee', 'admin'].includes(user.role)) throw new Error('Employee or admin not found.');
  if (actor.role === 'admin' && (user.role !== 'employee' || Number(user.location_id) !== Number(actor.locationId))) {
    throw new Error('You can only change shifts for employees at your location.');
  }
  if (shiftId) {
    const [shifts] = await pool.query('SELECT id, location_id FROM shifts WHERE id = ?', [shiftId]);
    if (!shifts[0] || (shifts[0].location_id && Number(shifts[0].location_id) !== Number(user.location_id))) {
      throw new Error('The selected shift is not available for this user.');
    }
  }
  if (actor.role === 'admin') {
    await pool.query('UPDATE users SET shift_id = ? WHERE id = ?', [shiftId || null, userId]);
    return getUserById(userId);
  }
  if (adminId && user.role !== 'employee') throw new Error('Only employees can be assigned to an admin.');
  if (adminId) {
    const [admins] = await pool.query("SELECT id, location_id FROM users WHERE id = ? AND role = 'admin' AND is_active = TRUE", [adminId]);
    if (!admins[0] || Number(admins[0].location_id) !== Number(user.location_id)) {
      throw new Error('The selected admin must belong to the employee location.');
    }
  }
  await pool.query('UPDATE users SET shift_id = ?, manager_admin_id = ? WHERE id = ?', [shiftId || null, adminId || null, userId]);
  return getUserById(userId);
}

module.exports = { assignUser };