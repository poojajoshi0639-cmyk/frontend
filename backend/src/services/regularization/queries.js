const { requirePool, requestSelect, mapRequest } = require('./data');

async function getMyRequests(actor) {
  const pool = requirePool();
  const [rows] = await pool.query(`${requestSelect} WHERE r.requester_id = ? ORDER BY r.created_at DESC, r.id DESC`, [actor.id]);
  await pool.query(
    "UPDATE attendance_regularization_requests SET requester_notified = TRUE WHERE requester_id = ? AND status <> 'pending'",
    [actor.id]
  );
  return rows.map(mapRequest);
}

async function getInbox(actor) {
  if (!actor || !['admin', 'superadmin'].includes(actor.role)) throw new Error('Only admins can review regularization requests.');
  const [rows] = await requirePool().query(
    `${requestSelect} WHERE r.reviewer_id = ? ORDER BY (r.status = 'pending') DESC, r.created_at DESC`,
    [actor.id]
  );
  return rows.map(mapRequest);
}

async function getNotificationCounts(actor) {
  const [rows] = await requirePool().query(
    `SELECT
      (SELECT COUNT(*) FROM attendance_regularization_requests WHERE requester_id = ? AND status <> 'pending' AND requester_notified = FALSE) AS requesterUnread,
      (SELECT COUNT(*) FROM attendance_regularization_requests WHERE reviewer_id = ? AND status = 'pending') AS reviewPending`,
    [actor.id, actor.id]
  );
  return {
    requesterUnread: Number(rows[0]?.requesterUnread || 0),
    reviewPending: Number(rows[0]?.reviewPending || 0)
  };
}

async function getAttachment(requestId, actor) {
  const [rows] = await requirePool().query(
    `SELECT requester_id AS requesterId, reviewer_id AS reviewerId,
      attachment_name AS name, attachment_type AS type, attachment_data AS data
     FROM attendance_regularization_requests WHERE id = ?`,
    [requestId]
  );
  const request = rows[0];
  if (!request) return null;
  if (Number(request.requesterId) !== Number(actor.id) && Number(request.reviewerId) !== Number(actor.id)) {
    throw new Error('You cannot access this attachment.');
  }
  return request.name ? { name: request.name, type: request.type, data: request.data } : null;
}

async function markMyNotificationsSeen(actor) {
  await requirePool().query(
    "UPDATE attendance_regularization_requests SET requester_notified = TRUE WHERE requester_id = ? AND status <> 'pending'",
    [actor.id]
  );
}

module.exports = { getMyRequests, getInbox, getNotificationCounts, getAttachment, markMyNotificationsSeen };