const { requirePool, getUserById } = require('./userRepository');

async function updateOwnProfile(userId, profileData) {
  const pool = requirePool();
  const { name, position, username, age, employeeCode, password } = profileData;
  if (!name || !position || !username) throw new Error('Name, position, and username are required.');
  if (password !== undefined && password !== '' && String(password).length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  const currentUser = await getUserById(userId);
  if (!currentUser) return null;

  const values = [name, position, username, age || null];
  let employeeCodeClause = '';
  if (currentUser.role === 'employee') {
    if (!employeeCode) throw new Error('Employee ID code is required.');
    employeeCodeClause = ', employee_code = ?';
    values.push(employeeCode);
  }
  let passwordClause = '';
  if (password) {
    passwordClause = ', password = ?';
    values.push(password);
  }
  values.push(userId);

  try {
    await pool.query(
      `UPDATE users SET name = ?, position = ?, username = ?, age = ?${employeeCodeClause}${passwordClause}
       WHERE id = ? AND is_active = TRUE`,
      values
    );
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') throw new Error('Username or employee ID code already exists.');
    throw error;
  }
  return getUserById(userId);
}

function validateProfileDocument(document) {
  if (!document || !document.name || !document.type || typeof document.data !== 'string') {
    throw new Error('Choose a document to upload.');
  }
  if (!['application/pdf', 'image/jpeg', 'image/png'].includes(document.type.toLowerCase())) {
    throw new Error('Documents must be PDF, JPG, or PNG files.');
  }
  const dataPrefix = `data:${document.type};base64,`;
  if (!document.data.startsWith(dataPrefix) || document.data.length > 7_000_000) {
    throw new Error('Document must be valid and 5 MB or smaller.');
  }
}

async function canViewProfileDocuments(targetUserId, actor) {
  const pool = requirePool();
  const [rows] = await pool.query(
    'SELECT id, role, location_id AS locationId FROM users WHERE id = ? AND is_active = TRUE',
    [targetUserId]
  );
  const target = rows[0];
  if (!target) return false;
  if (Number(target.id) === Number(actor?.id) || actor?.role === 'superadmin') return true;
  return actor?.role === 'admin' && target.role === 'employee'
    && Number(target.locationId) === Number(actor.locationId);
}

async function addProfileDocument(userId, document) {
  validateProfileDocument(document);
  const pool = requirePool();
  const id = Date.now() * 1000 + Math.floor(Math.random() * 1000);
  const name = String(document.name).slice(0, 255);
  await pool.query(
    'INSERT INTO profile_documents (id, user_id, name, type, data) VALUES (?, ?, ?, ?, ?)',
    [id, userId, name, document.type.toLowerCase(), document.data]
  );
  return { id, name, type: document.type.toLowerCase() };
}

async function getProfileDocuments(targetUserId, actor) {
  if (!await canViewProfileDocuments(targetUserId, actor)) {
    throw new Error('You cannot view documents for this profile.');
  }
  const pool = requirePool();
  const [rows] = await pool.query(
    `SELECT id, name, type, created_at AS createdAt
     FROM profile_documents WHERE user_id = ? ORDER BY created_at DESC, id DESC`,
    [targetUserId]
  );
  return rows;
}

async function getProfileDocument(targetUserId, documentId, actor) {
  if (!await canViewProfileDocuments(targetUserId, actor)) {
    throw new Error('You cannot view documents for this profile.');
  }
  const pool = requirePool();
  const [rows] = await pool.query(
    'SELECT id, name, type, data FROM profile_documents WHERE id = ? AND user_id = ?',
    [documentId, targetUserId]
  );
  return rows[0] || null;
}

module.exports = {
  updateOwnProfile,
  addProfileDocument,
  getProfileDocuments,
  getProfileDocument
};