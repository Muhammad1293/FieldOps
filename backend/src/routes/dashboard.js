const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { getAdminDashboard, getTechnicianDashboard, getClientDashboard } = require('../controllers/dashboardController');

router.use(protect);
router.get('/admin', authorize('admin'), getAdminDashboard);
router.get('/technician', authorize('technician'), getTechnicianDashboard);
router.get('/client', authorize('client'), getClientDashboard);

module.exports = router;
