const { getDbPool } = require('../config/database');
const countriesAndTimeZones = require('countries-and-timezones');

function requirePool() {
  const pool = getDbPool();
  if (!pool) throw new Error('Database is unavailable. Start MySQL and try again.');
  return pool;
}

function isValidTimeZone(value) {
  try {
    new Intl.DateTimeFormat('en', { timeZone: value }).format();
    return true;
  } catch (error) {
    return false;
  }
}

function mapSettings(row) {
  return {
    companyName: row.companyName,
    countryCode: row.countryCode,
    countryName: row.countryName,
    timeZone: row.timeZone,
    timezoneDisplay: row.timezoneDisplay,
    logoDataUrl: row.logoData && row.logoMimeType ? `data:${row.logoMimeType};base64,${row.logoData}` : null
  };
}

async function getOrganizationSettings() {
  const [rows] = await requirePool().query(
    `SELECT company_name AS companyName, country_code AS countryCode, country_name AS countryName,
      time_zone AS timeZone, timezone_display AS timezoneDisplay,
      logo_mime_type AS logoMimeType, logo_data AS logoData
     FROM organization_settings WHERE id = 1`
  );
  if (!rows[0]) throw new Error('Organization settings are not initialized.');
  return mapSettings(rows[0]);
}

async function getOrganizationBranding() {
  const settings = await getOrganizationSettings();
  return { companyName: settings.companyName, logoDataUrl: settings.logoDataUrl };
}

function validateLogo(dataUrl) {
  if (typeof dataUrl !== 'string') throw new Error('Choose a valid logo file.');
  const match = dataUrl.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/i);
  if (!match || Buffer.from(match[2], 'base64').length > 2 * 1024 * 1024) {
    throw new Error('Logo must be PNG, JPG, or WebP and no larger than 2 MB.');
  }
  return { mimeType: match[1].toLowerCase(), data: match[2] };
}

async function updateOrganizationSettings(input = {}) {
  const companyName = String(input.companyName || '').trim();
  const countryCode = String(input.countryCode || '').trim().toUpperCase();
  const countryName = String(input.countryName || '').trim();
  const timeZone = String(input.timeZone || '').trim();
  const timezoneDisplay = input.timezoneDisplay === '12h' ? '12h' : '24h';
  if (!companyName || companyName.length > 150) throw new Error('Company name is required and must be 150 characters or fewer.');
  if (!/^[A-Z]{2}$/.test(countryCode) || !countryName) throw new Error('Select a valid country.');
  if (!isValidTimeZone(timeZone)) throw new Error('Select a valid time zone.');

  const fields = ['company_name = ?', 'country_code = ?', 'country_name = ?', 'time_zone = ?', 'timezone_display = ?'];
  const values = [companyName, countryCode, countryName, timeZone, timezoneDisplay];
  if (input.removeLogo === true) {
    fields.push('logo_mime_type = NULL', 'logo_data = NULL');
  } else if (Object.prototype.hasOwnProperty.call(input, 'logoDataUrl')) {
    const logo = input.logoDataUrl ? validateLogo(input.logoDataUrl) : null;
    fields.push('logo_mime_type = ?', 'logo_data = ?');
    values.push(logo?.mimeType || null, logo?.data || null);
  }
  await requirePool().query(`UPDATE organization_settings SET ${fields.join(', ')} WHERE id = 1`, values);
  return getOrganizationSettings();
}

function getTimeZones() {
  return ['UTC', ...Object.keys(countriesAndTimeZones.getAllTimezones()).filter((timeZone) => timeZone !== 'UTC')];
}

function getCountries() {
  return Object.values(countriesAndTimeZones.getAllCountries())
    .map((country) => ({ code: country.id, name: country.name, timeZones: country.timezones }))
    .sort((left, right) => left.name.localeCompare(right.name));
}

module.exports = {
  getOrganizationSettings,
  getOrganizationBranding,
  updateOrganizationSettings,
  getCountries,
  getTimeZones,
  isValidTimeZone
};