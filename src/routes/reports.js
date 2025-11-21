// Reports routes
const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const { authenticate, authorize } = require('../middlewares/auth');
const { USER_ROLES } = require('../config/constants');

router.use(authenticate);
router.use(authorize(USER_ROLES.ADMIN, USER_ROLES.STAFF));

router.get('/revenue', reportController.revenue);
router.get('/memberships', reportController.memberships);
router.get('/checkins', reportController.checkins);
router.get('/bookings', reportController.bookings);

module.exports = router;