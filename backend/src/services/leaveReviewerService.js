async function resolveReviewer(connection, actor) {
  if (actor.role === 'employee') {
    const [employees] = await connection.query(
      `SELECT u.location_id AS locationId, u.manager_admin_id AS managerAdminId,
        manager.role AS managerRole, manager.is_active AS managerActive,
        manager.location_id AS managerLocationId
       FROM users u LEFT JOIN users manager ON manager.id = u.manager_admin_id
       WHERE u.id = ? AND u.role = 'employee' AND u.is_active = TRUE`,
      [actor.id]
    );
    const employee = employees[0];
    if (!employee) throw new Error('Employee account not found.');
    if (employee.managerAdminId && employee.managerRole === 'admin' && employee.managerActive
      && Number(employee.managerLocationId) === Number(employee.locationId)) {
      return { id: employee.managerAdminId, locationId: employee.locationId };
    }
    const [admins] = await connection.query(
      "SELECT id FROM users WHERE role = 'admin' AND is_active = TRUE AND location_id = ? ORDER BY id LIMIT 1",
      [employee.locationId]
    );
    if (!admins[0]) throw new Error('No active admin is assigned to your location. Contact your superadmin.');
    return { id: admins[0].id, locationId: employee.locationId };
  }

  const [admins] = await connection.query(
    "SELECT id FROM users WHERE id = ? AND role = 'admin' AND is_active = TRUE",
    [actor.id]
  );
  if (!admins[0]) throw new Error('Admin account not found or inactive.');
  const [superadmins] = await connection.query(
    "SELECT id FROM users WHERE role = 'superadmin' AND is_active = TRUE ORDER BY id LIMIT 1"
  );
  if (!superadmins[0]) throw new Error('No active superadmin is available to review this request.');
  return { id: superadmins[0].id, locationId: null };
}

module.exports = { resolveReviewer };