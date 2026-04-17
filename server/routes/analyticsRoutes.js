const express = require('express');
const router = express.Router();
const { getAnalytics } = require('../controllers/analyticsController');
const auth = require('../middleware/auth');
const tenant = require('../middleware/tenant');
const roleCheck = require('../middleware/roleCheck');

/**
 * Analytics Routes
 * Admin-only access to tenant-scoped analytics data.
 * 
 * GET /api/analytics - Get dashboard analytics
 */

router.get('/', auth, tenant, roleCheck('admin'), getAnalytics);

module.exports = router;
