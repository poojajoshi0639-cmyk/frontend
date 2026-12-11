const { requirePool, mapUser, normalizeLeaveEntitlements, getUserById } = require('./userRepository');

async function createUser(employeeData, role, actor) {
  const pool = requirePool();
  const { name, position, username, password, age, employeeCode } = employeeData;
  if (!name || !position || !username || !password) throw new Error('Name, position, username, and password are required.');
  if (role === 'employee' && !employeeCode) throw new Error('Employee ID code is required.');
  if (role === 'admin' && (!actor || actor.role !== 'superadmin')) throw new Error('Only a superadmin can create an admin.');

  const id = Date.now();
  const locationId = actor && actor.role !== 'superadmin' ? actor.locationId : (employeeData.locationId || null);
  if ((role === 'employee' || role === 'admin') && !locationId) throw new Error('Location is required.');
  const shiftId = employeeData.shiftId || null;
  const leaveEntitlements = role === 'employee' ? normalizeLeaveEntitlements(employeeData.leaveEntitlements) : null;
  if (shiftId) {
    const [shifts] = await pool.query('SELECT id, location_id FROM shifts WHERE id = ?', [shiftId]);
    if (!shifts[0] || (shifts[0].location_id && Number(shifts[0].location_id) !== Number(locationId))) {
      throw new Error('The selected shift is not available for this location.');
    }
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.query(
      'INSERT INTO users (id, username, password, role, name, position, age, employee_code, location_id, shift_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, username, password, role, name, position, age || null, employeeCode || null, locationId, shiftId]
    );
    if (leaveEntitlements) {
      await connection.query(
        `INSERT INTO employee_leave_entitlements (user_id, leave_year, paid_days, unpaid_days, birthday_days, paternity_days)
         VALUES (?, YEAR(CURDATE()), ?, ?, ?, ?)`,
        [id, leaveEntitlements.paid, leaveEntitlements.unpaid, leaveEntitlements.birthday, leaveEntitlements.paternity]
      );
    }
    await connection.commit();
    return getUserById(id);
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') throw new Error('Username already exists.');
    throw error;
  } finally {
    connection.release();
  }
}

async function createEmployee(employeeData, actor) {
  return createUser(employeeData, 'employee', actor);
}

async function createAdmin(adminData, actor) {
  return createUser(adminData, 'admin', actor);
}

async function updateAdmin(adminId, adminData, actor) {
  if (!actor || actor.role !== 'superadmin') throw new Error('Only a superadmin can edit an admin.');
  const pool = requirePool();
  const { name, position, username, password, age, locationId } = adminData;
  if (!name || !position || !username || !locationId) throw new Error('Name, position, username, and location are required.');
  const values = [name, position, username, age || null, locationId];
  let passwordClause = '';
  if (password) {
    passwordClause = ', password = ?';
    values.push(password);
  }
  values.push(adminId);
  try {
    await pool.query(
      `UPDATE users SET name = ?, position = ?, username = ?, age = ?, location_id = ?${passwordClause}
       WHERE id = ? AND role = 'admin'`,
      values
    );
    return getUserById(adminId);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') throw new Error('Admin username already exists.');
    throw error;
  }
}

async function updateEmployee(employeeId, employeeData, actor) {
  const pool = requirePool();
  const { name, position, username, password, age, employeeCode } = employeeData;
  if (!name || !position || !username || !employeeCode) {
    throw new Error('Name, position, username, and employee ID code are required.');
  }
  const leaveEntitlements = employeeData.leaveEntitlements === undefined
    ? null
    : normalizeLeaveEntitlements(employeeData.leaveEntitlements);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [employees] = await connection.query(
      `SELECT id FROM users WHERE id = ? AND role = 'employee'${actor && actor.role !== 'superadmin' ? ' AND location_id = ?' : ''} FOR UPDATE`,
      actor && actor.role !== 'superadmin' ? [employeeId, actor.locationId] : [employeeId]
    );
    if (!employees[0]) {
      await connection.rollback();
      return null;
    }
    const values = [name, position, username, age || null, employeeCode];
    let passwordClause = '';
    if (password) {
      passwordClause = ', password = ?';
      values.push(password);
    }
    values.push(employeeId);
    await connection.query(
      `UPDATE users SET name = ?, position = ?, username = ?, age = ?, employee_code = ?${passwordClause} WHERE id = ?`,
      values
    );
    if (leaveEntitlements) {
      await connection.query(
        `INSERT INTO employee_leave_entitlements (user_id, leave_year, paid_days, unpaid_days, birthday_days, paternity_days)
         VALUES (?, YEAR(CURDATE()), ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE paid_days = VALUES(paid_days), unpaid_days = VALUES(unpaid_days),
           birthday_days = VALUES(birthday_days), paternity_days = VALUES(paternity_days)`,
        [employeeId, leaveEntitlements.paid, leaveEntitlements.unpaid, leaveEntitlements.birthday, leaveEntitlements.paternity]
      );
    }
    await connection.commit();
    return getUserById(employeeId);
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') throw new Error('Employee username already exists.');
    throw error;
  } finally {
    connection.release();
  }
}

async function deleteEmployee(employeeId, actor) {
  const pool = requirePool();
  const [result] = await pool.query(
    `UPDATE users SET is_active = FALSE WHERE id = ? AND role = 'employee' AND is_active = TRUE${actor && actor.role !== 'superadmin' ? ' AND location_id = ?' : ''}`,
    actor && actor.role !== 'superadmin' ? [employeeId, actor.locationId] : [employeeId]
  );
  return result.affectedRows > 0;
}

async function deleteAdmin(adminId, currentAdminId, actor) {
  const pool = requirePool();
  if (Number(adminId) === Number(currentAdminId) || !actor || actor.role !== 'superadmin') return false;
  const [result] = await pool.query(
    "UPDATE users SET is_active = FALSE WHERE id = ? AND role = 'admin' AND is_active = TRUE",
    [adminId]
  );
  return result.affectedRows > 0;
}

async function restoreUser(userId, actor) {
  if (!actor || !['admin', 'superadmin'].includes(actor.role)) {
    throw new Error('Admin access is required to restore accounts.');
  }
  const pool = requirePool();
  const isAdmin = actor.role === 'admin';
  const [result] = await pool.query(
    `UPDATE users SET is_active = TRUE
      WHERE id = ? AND is_active = FALSE${isAdmin ? " AND role = 'employee' AND location_id = ?" : " AND role IN ('employee', 'admin')"}`,
    isAdmin ? [userId, actor.locationId] : [userId]
  );
  return result.affectedRows > 0;
}

module.exports = {
  createEmployee,
  createAdmin,
  updateAdmin,
  updateEmployee,
  deleteEmployee,
  deleteAdmin,
  restoreUser
};