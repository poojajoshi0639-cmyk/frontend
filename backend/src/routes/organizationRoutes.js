const express = require('express');
const { authenticateToken, requireSuperAdmin } = require('../middleware/auth');
const { getBranding, getSettings, saveSettings, listTimeZones, listCountries } = require('../controllers/organizationController');

const router = express.Router();
router.get('/organization/branding', getBranding);
router.get('/organization/time-zones', listTimeZones);
router.get('/organization/countries', listCountries);
router.get('/organization/settings', authenticateToken, requireSuperAdmin, getSettings);
router.put('/organization/settings', authenticateToken, requireSuperAdmin, saveSettings);

module.exports = router;