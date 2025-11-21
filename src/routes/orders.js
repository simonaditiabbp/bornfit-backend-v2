// Orders routes
const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { authenticate, authorize } = require('../middlewares/auth');
const { validate } = require('../middlewares/validator');
const schemas = require('../utils/validators');
const { USER_ROLES } = require('../config/constants');

// All routes require authentication
router.use(authenticate);

// Staff and admin can create orders
router.post('/', 
  authorize(USER_ROLES.STAFF, USER_ROLES.ADMIN), 
  validate(schemas.createOrder),
  orderController.create
);

// Process payment
router.put('/:id/pay',
  authorize(USER_ROLES.STAFF, USER_ROLES.ADMIN),
  orderController.processPayment
);

// Get all orders
router.get('/',
  authorize(USER_ROLES.STAFF, USER_ROLES.ADMIN),
  orderController.getAll
);

// Get order by ID
router.get('/:id', orderController.getById);

module.exports = router;