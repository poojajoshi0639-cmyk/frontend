const { isSundayDate } = require('../../utils/time');
const { requirePool, validDate, validTime, makeId, mapRequest, requestSelect } = require('./data');

async function createRequest(actor, input) {
  if (!actor || !['employee', 'admin'].includes(actor.role)) {
    throw new Error('Only employees and admins can submit regularization requests.');
  }
  const { date, checkIn, checkOut, reason } = input || {};
  const cleanReason = String(reason || '').trim();
  if (!validDate(date) || !validTime(checkIn) || !validTime(checkOut)) {
    throw new Error('Select a valid date, check-in time, and check-out time.');
  }
  if (isSundayDate(date)) throw new Error('Sunday is a weekly off. Attendance regularization is not allowed on this day.');
  if (cleanReason.length < 5 || cleanReason.length > 1000) throw new Error('Reason must be between 5 and 1000 characters.');

  const attachment = input.attachment;
  if (attachment) {
    if (!attachment.name || !attachment.type || !attachment.data) throw new Error('Attachment is incomplete.');
    if (!/^(application\/(pdf|vnd\.ms-excel|msword|vnd\.openxmlformats-officedocument\.(wordprocessingml\.document|spreadsheetml\.sheet))|image\/(png|jpeg|jpg))$/i.test(attachment.type)) {
      throw new Error('Attachment must be a PDF, Excel, Word, or image file.');
    }
    if (typeof attachment.data !== 'string' || attachment.data.length > 7_000_000) throw new Error('Attachment must be 5 MB or smaller.');
  }

  const pool = requirePool();
  const [assignedShifts] = await pool.query(
    `SELECT s.id, s.name, TIME_FORMAT(s.start_time, '%H:%i') AS startTime,
      TIME_FORMAT(s.end_time, '%H:%i') AS endTime
     FROM users u INNER JOIN shifts s ON s.id = u.shift_id
     WHERE u.id = ? AND u.is_active = TRUE`,
    [actor.id]
  );
  const assignedShift = assignedShifts[0];
  if (!assignedShift) throw new Error('A superadmin-created shift must be assigned to your profile before submitting regularization.');

  let reviewerId;
  if (actor.role === 'employee') {
    const [employees] = await pool.query(
      `SELECT u.location_id AS locationId, u.manager_admin_id AS managerAdminId,
        manager.role AS managerRole, manager.is_active AS managerActive
       FROM users u LEFT JOIN users manager ON manager.id = u.manager_admin_id
       WHERE u.id = ? AND u.is_active = TRUE`,
      [actor.id]
    );
    const employee = employees[0];
    if (!employee) throw new Error('Employee account not found.');
    if (employee.managerAdminId && employee.managerRole === 'admin' && employee.managerActive) {
      reviewerId = employee.managerAdminId;
    } else {
      const [admins] = await pool.query(
        "SELECT id FROM users WHERE role = 'admin' AND is_active = TRUE AND location_id = ? ORDER BY id LIMIT 1",
        [employee.locationId]
      );
      reviewerId = admins[0]?.id;
    }
    if (!reviewerId) throw new Error('No active admin is assigned to your location. Contact your superadmin.');
  } else {
    const [superadmins] = await pool.query("SELECT id FROM users WHERE role = 'superadmin' AND is_active = TRUE ORDER BY id LIMIT 1");
    reviewerId = superadmins[0]?.id;
    if (!reviewerId) throw new Error('No active superadmin is available to review this request.');
  }

  const requestId = makeId();
  await pool.query(
    `INSERT INTO attendance_regularization_requests
      (id, requester_id, reviewer_id, requester_role, shift_id, shift_label, shift_start_time, shift_end_time, attendance_date,
       requested_check_in, requested_check_out, reason, attachment_name, attachment_type, attachment_data)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [requestId, actor.id, reviewerId, actor.role, assignedShift.id, String(assignedShift.name).slice(0, 50),
      assignedShift.startTime, assignedShift.endTime, date, checkIn, checkOut, cleanReason,
      attachment?.name || null, attachment?.type || null, attachment?.data || null]
  );
  const [created] = await pool.query(`${requestSelect} WHERE r.id = ?`, [requestId]);
  return created[0] ? mapRequest(created[0]) : null;
}

module.exports = { createRequest };