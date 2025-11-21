// Checkins routes
const express = require('express');
const router = express.Router();
const checkinController = require('../controllers/checkinController');
const { authenticate, authorize } = require('../middlewares/auth');
const { validate } = require('../middlewares/validator');
const schemas = require('../utils/validators');
const { USER_ROLES } = require('../config/constants');

router.use(authenticate);

router.post('/', 
  authorize(USER_ROLES.STAFF, USER_ROLES.ADMIN), 
  validate(schemas.checkin),
  checkinController.checkin
);

router.put('/:id/checkout',
  authorize(USER_ROLES.STAFF, USER_ROLES.ADMIN),
  checkinController.checkout
);

router.get('/today',
  authorize(USER_ROLES.STAFF, USER_ROLES.ADMIN),
  checkinController.getTodayCheckins
);

module.exports = router;