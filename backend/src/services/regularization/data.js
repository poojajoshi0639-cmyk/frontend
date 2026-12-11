const { getDbPool } = require('../../config/database');

function requirePool() {
  const pool = getDbPool();
  if (!pool) throw new Error('Database is unavailable. Start MySQL and try again.');
  return pool;
}

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function validTime(value) {
  return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(String(value || ''));
}

function makeId() {
  return Number(`${Date.now()}${String(Math.floor(Math.random() * 1000)).padStart(3, '0')}`);
}

function mapRequest(row) {
  return {
    id: row.id,
    requesterId: row.requesterId,
    requesterName: row.requesterName,
    requesterRole: row.requesterRole,
    reviewerId: row.reviewerId,
    reviewerName: row.reviewerName,
    shiftLabel: row.shiftLabel,
    shiftId: row.shiftId,
    shiftStartTime: row.shiftStartTime,
    shiftEndTime: row.shiftEndTime,
    date: row.date,
    checkIn: row.checkIn,
    checkOut: row.checkOut,
    requestedCheckIn: row.requestedCheckIn,
    requestedCheckOut: row.requestedCheckOut,
    finalStatus: row.finalStatus,
    reason: row.reason,
    attachmentName: row.attachmentName,
    hasAttachment: Boolean(row.attachmentName),
    status: row.status,
    reviewerReason: row.reviewerReason,
    requesterNotified: Boolean(row.requesterNotified),
    createdAt: row.createdAt,
    decidedAt: row.decidedAt
  };
}

const requestSelect = `SELECT r.id, r.requester_id AS requesterId, requester.name AS requesterName,
  r.requester_role AS requesterRole, r.reviewer_id AS reviewerId, reviewer.name AS reviewerName,
  r.shift_label AS shiftLabel, r.shift_id AS shiftId,
  TIME_FORMAT(r.shift_start_time, '%H:%i') AS shiftStartTime,
  TIME_FORMAT(r.shift_end_time, '%H:%i') AS shiftEndTime,
  DATE_FORMAT(r.attendance_date, '%Y-%m-%d') AS date,
  TIME_FORMAT(COALESCE(r.decision_check_in, r.requested_check_in), '%H:%i') AS checkIn,
  TIME_FORMAT(COALESCE(r.decision_check_out, r.requested_check_out), '%H:%i') AS checkOut,
  TIME_FORMAT(r.requested_check_in, '%H:%i') AS requestedCheckIn,
  TIME_FORMAT(r.requested_check_out, '%H:%i') AS requestedCheckOut,
  r.decision_status AS finalStatus,
  r.reason, r.attachment_name AS attachmentName, r.status,
  r.reviewer_reason AS reviewerReason, r.requester_notified AS requesterNotified,
  r.created_at AS createdAt, r.decided_at AS decidedAt
  FROM attendance_regularization_requests r
  INNER JOIN users requester ON requester.id = r.requester_id
  INNER JOIN users reviewer ON reviewer.id = r.reviewer_id`;

function buildDateTime(date, time, nextDay = false) {
  const value = new Date(`${date}T${time}:00Z`);
  if (nextDay) value.setUTCDate(value.getUTCDate() + 1);
  return value.toISOString().slice(0, 19).replace('T', ' ');
}

module.exports = {
  requirePool,
  validDate,
  validTime,
  makeId,
  mapRequest,
  requestSelect,
  buildDateTime
};