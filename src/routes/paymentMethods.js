// Payment Methods routes
const express = require('express');
const router = express.Router();
const paymentMethodController = require('../controllers/paymentMethodController');
const { authenticate, authorize } = require('../middlewares/auth');
const { USER_ROLES } = require('../config/constants');
const { validate } = require('../middlewares/validator');
const schemas = require('../utils/validators');

router.use(authenticate);

router.get('/', paymentMethodController.getAll);
router.get('/:id', paymentMethodController.getById);
router.post('/',
  authorize(USER_ROLES.ADMIN),
  validate(schemas.createPaymentMethod),
  paymentMethodController.create
);
router.put('/:id',
  authorize(USER_ROLES.ADMIN),
  validate(schemas.updatePaymentMethod),
  paymentMethodController.update
);
router.delete('/:id',
  authorize(USER_ROLES.ADMIN),
  paymentMethodController.delete
);

module.exports = router;
