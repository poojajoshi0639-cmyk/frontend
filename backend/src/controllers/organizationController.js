const {
  getOrganizationSettings,
  getOrganizationBranding,
  updateOrganizationSettings,
  getTimeZones,
  getCountries
} = require('../services/organizationService');

async function getBranding(req, res) {
  try {
    return res.json(await getOrganizationBranding());
  } catch (error) {
    return res.status(503).json({ message: error.message || 'Unable to load organization branding.' });
  }
}

async function getSettings(req, res) {
  try {
    return res.json(await getOrganizationSettings());
  } catch (error) {
    return res.status(503).json({ message: error.message || 'Unable to load organization settings.' });
  }
}

async function saveSettings(req, res) {
  try {
    return res.json(await updateOrganizationSettings(req.body));
  } catch (error) {
    return res.status(400).json({ message: error.message || 'Unable to save organization settings.' });
  }
}

function listTimeZones(req, res) {
  return res.json(getTimeZones());
}

function listCountries(req, res) {
  return res.json(getCountries());
}

module.exports = { getBranding, getSettings, saveSettings, listTimeZones, listCountries };