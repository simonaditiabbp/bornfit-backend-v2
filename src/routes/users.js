// User routes
const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authenticate, authorize } = require('../middlewares/auth');
const { validate } = require('../middlewares/validator');
const schemas = require('../utils/validators');
const { USER_ROLES } = require('../config/constants');

router.use(authenticate);

router.get('/', authorize(USER_ROLES.ADMIN, USER_ROLES.STAFF), userController.getAll);
router.get('/:id', userController.getById);
router.put('/:id', validate(schemas.updateUser), userController.update);
router.delete('/:id', authorize(USER_ROLES.ADMIN), userController.delete);

module.exports = router;
