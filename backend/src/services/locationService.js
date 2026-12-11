const { getDbPool } = require('../config/database');
const { isValidTimeZone } = require('./organizationService');

function requirePool() {
  const pool = getDbPool();
  if (!pool) throw new Error('Database is unavailable. Start MySQL and try again.');
  return pool;
}

async function getLocations() {
  const pool = requirePool();
  const [rows] = await pool.query(
    `SELECT l.id, l.name, l.building_number AS buildingNumber, l.city, l.district, l.state,
      l.pin_code AS pinCode, l.country_code AS countryCode,
      l.country_name AS countryName, l.time_zone AS timeZone,
      (SELECT COUNT(*) FROM users u WHERE u.location_id = l.id) AS assignedUserCount
     FROM locations l ORDER BY l.name`
  );
  return rows;
}

async function createLocation(locationData) {
  const pool = requirePool();
  const location = Object.fromEntries(
    ['name', 'buildingNumber', 'city', 'district', 'state', 'pinCode']
      .map((field) => [field, String(locationData?.[field] || '').trim()])
  );
  if (Object.values(location).some((value) => !value)) {
    throw new Error('Location name, building number, city, district, state, and pin code are required.');
  }
  if (!/^\d{6}$/.test(location.pinCode)) throw new Error('Pin code must contain 6 digits.');
  const countryCode = String(locationData?.countryCode || '').trim().toUpperCase() || null;
  const countryName = String(locationData?.countryName || '').trim() || null;
  const timeZone = String(locationData?.timeZone || '').trim() || null;
  if ((countryCode || countryName || timeZone) && (!/^[A-Z]{2}$/.test(countryCode || '') || !countryName || !isValidTimeZone(timeZone))) {
    throw new Error('Choose a valid country and time zone.');
  }

  const id = Date.now();
  try {
    await pool.query(
      `INSERT INTO locations (id, name, building_number, city, district, state, pin_code, country_code, country_name, time_zone)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, location.name, location.buildingNumber, location.city, location.district, location.state, location.pinCode, countryCode, countryName, timeZone]
    );
    return { id, ...location };
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') throw new Error('Location already exists.');
    throw error;
  }
}

async function updateLocationTimeZone(locationId, input = {}) {
  const countryCode = String(input.countryCode || '').trim().toUpperCase();
  const countryName = String(input.countryName || '').trim();
  const timeZone = String(input.timeZone || '').trim();
  if (!/^[A-Z]{2}$/.test(countryCode) || !countryName || !isValidTimeZone(timeZone)) {
    throw new Error('Choose a valid country and time zone.');
  }
  const pool = requirePool();
  const [locations] = await pool.query('SELECT id FROM locations WHERE id = ?', [locationId]);
  if (!locations.length) return false;
  await pool.query(
    'UPDATE locations SET country_code = ?, country_name = ?, time_zone = ? WHERE id = ?',
    [countryCode, countryName, timeZone, locationId]
  );
  return true;
}

async function deleteLocation(locationId, reassignToLocationId) {
  const pool = requirePool();
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [locations] = await connection.query('SELECT id FROM locations WHERE id = ? FOR UPDATE', [locationId]);
    if (!locations.length) {
      await connection.commit();
      return false;
    }

    const [users] = await connection.query('SELECT id FROM users WHERE location_id = ? FOR UPDATE', [locationId]);
    if (users.length) {
      if (!reassignToLocationId || Number(reassignToLocationId) === Number(locationId)) {
        throw new Error('Choose another location for the assigned users before deleting this location.');
      }
      const [destinations] = await connection.query('SELECT id FROM locations WHERE id = ? FOR UPDATE', [reassignToLocationId]);
      if (!destinations.length) throw new Error('The selected destination location does not exist.');
      await connection.query(
        'UPDATE users SET location_id = ?, shift_id = NULL WHERE location_id = ?',
        [reassignToLocationId, locationId]
      );
    }

    const [result] = await connection.query('DELETE FROM locations WHERE id = ?', [locationId]);
    await connection.commit();
    return result.affectedRows > 0;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function searchWorldLocations(query) {
  const text = String(query || '').trim();
  if (text.length < 2) return [];
  const response = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=8&addressdetails=1&q=${encodeURIComponent(text)}`, {
    headers: { 'User-Agent': 'attendance-system-location-search/1.0' }
  });
  if (!response.ok) throw new Error('Location search is temporarily unavailable.');
  const results = await response.json();
  return results.map((result) => ({ name: result.display_name, latitude: result.lat, longitude: result.lon }));
}

module.exports = {
  getLocations,
  createLocation,
  updateLocationTimeZone,
  deleteLocation,
  searchWorldLocations
};
