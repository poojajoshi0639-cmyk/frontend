const { formatWorkingHours, isSundayDate } = require('../../utils/time');
const { requirePool, validTime, makeId, mapRequest, requestSelect, buildDateTime } = require('./data');

async function decideRequest(requestId, actor, decision, input = {}) {
  if (!actor || !['admin', 'superadmin'].includes(actor.role)) throw new Error('Only admins can review regularization requests.');
  if (!['accepted', 'rejected'].includes(decision)) throw new Error('Choose accept or reject.');
  const { checkIn, checkOut, attendanceStatus } = input || {};
  const cleanReviewerReason = String(input.reviewerReason || '').trim();
  if (cleanReviewerReason.length > 1000) throw new Error('Review note must be 1000 characters or less.');
  if (decision === 'accepted' && (!validTime(checkIn) || !validTime(checkOut) || !['Present', 'Late', 'Absent'].includes(attendanceStatus))) {
    throw new Error('Set valid check-in, check-out, and attendance status before accepting.');
  }

  const pool = requirePool();
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.query(
      `SELECT r.*, DATE_FORMAT(r.attendance_date, '%Y-%m-%d') AS attendanceDate,
        u.location_id AS locationId, u.shift_id AS shiftId,
        r.shift_start_time AS shiftStartTime, r.shift_end_time AS shiftEndTime
       FROM attendance_regularization_requests r INNER JOIN users u ON u.id = r.requester_id
       WHERE r.id = ? FOR UPDATE`,
      [requestId]
    );
    const request = rows[0];
    if (!request) throw new Error('Regularization request not found.');
    if (Number(request.reviewer_id) !== Number(actor.id)) throw new Error('This request is assigned to another reviewer.');
    if (request.status !== 'pending') throw new Error('This request has already been reviewed.');
    if (request.requester_role === 'employee' && actor.role !== 'admin') throw new Error('Only the assigned branch admin can review employee requests.');
    if (request.requester_role === 'admin' && actor.role !== 'superadmin') throw new Error('Only a superadmin can review admin requests.');
    if (decision === 'accepted' && isSundayDate(request.attendanceDate)) {
      throw new Error('Sunday is a weekly off. Attendance regularization cannot be approved for this day.');
    }

    if (decision === 'accepted') {
      const checkOutNextDay = checkOut <= checkIn;
      const start = new Date(`${request.attendanceDate}T${checkIn}:00Z`);
      const end = new Date(`${request.attendanceDate}T${checkOut}:00Z`);
      if (checkOutNextDay) end.setUTCDate(end.getUTCDate() + 1);
      const workingSeconds = Math.max(0, Math.floor((end.getTime() - start.getTime()) / 1000));
      const shiftStart = String(request.shiftStartTime || '10:00:00').slice(0, 8);
      const arrivalStatus = checkIn > shiftStart.slice(0, 5) ? 'Late' : 'Present';
      const [userRows] = await connection.query('SELECT location_id FROM users WHERE id = ?', [request.requester_id]);
      const checkInSql = buildDateTime(request.attendanceDate, checkIn);
      const checkOutSql = buildDateTime(request.attendanceDate, checkOut, checkOutNextDay);
      await connection.query('DELETE FROM attendance WHERE user_id = ? AND date = ?', [request.requester_id, request.attendanceDate]);
      await connection.query(
        `INSERT INTO attendance
          (id, user_id, location_id, date, check_in, check_out, working_hours, working_seconds,
           status, status_override, raw_check_in, raw_check_out, shift_start_time, shift_end_time)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [makeId(), request.requester_id, userRows[0]?.location_id || null, request.attendanceDate,
          `${checkIn}:00`, `${checkOut}:00`, formatWorkingHours(workingSeconds), workingSeconds,
          arrivalStatus, attendanceStatus, checkInSql, checkOutSql,
          request.shiftStartTime || '10:00:00', request.shiftEndTime || '18:00:00']
      );
    }

    await connection.query(
      `UPDATE attendance_regularization_requests
       SET status = ?, reviewer_reason = ?, decision_check_in = ?, decision_check_out = ?,
         decision_status = ?, requester_notified = FALSE, decided_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [decision, cleanReviewerReason || null, decision === 'accepted' ? checkIn : null,
        decision === 'accepted' ? checkOut : null, decision === 'accepted' ? attendanceStatus : null, requestId]
    );
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  const [updated] = await pool.query(`${requestSelect} WHERE r.id = ?`, [requestId]);
  return updated[0] ? mapRequest(updated[0]) : null;
}

module.exports = { decideRequest };