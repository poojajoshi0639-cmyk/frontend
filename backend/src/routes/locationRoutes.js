const express = require('express');
const { authenticateToken, requireAdmin, requireSuperAdmin } = require('../middleware/auth');
const { listLocations, addLocation, saveLocationTimeZone, removeLocation, searchLocations } = require('../controllers/locationController');

const router = express.Router();
router.get('/locations', authenticateToken, requireAdmin, listLocations);
router.post('/locations', authenticateToken, requireSuperAdmin, addLocation);
router.put('/locations/:id/time-zone', authenticateToken, requireSuperAdmin, saveLocationTimeZone);
router.delete('/locations/:id', authenticateToken, requireSuperAdmin, removeLocation);
router.get('/locations/search', authenticateToken, requireSuperAdmin, searchLocations);

module.exports = router;
