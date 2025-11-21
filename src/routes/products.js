// Products routes
const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { authenticate, authorize } = require('../middlewares/auth');
const { USER_ROLES } = require('../config/constants');
const { validate } = require('../middlewares/validator');
const schemas = require('../utils/validators');

router.use(authenticate);

// Product Categories Routes
router.get('/categories', productController.getCategories);
router.get('/categories/:id', productController.getCategoryById);
router.post('/categories',
  authorize(USER_ROLES.ADMIN),
  validate(schemas.createCategory),
  productController.createCategory
);
router.put('/categories/:id',
  authorize(USER_ROLES.ADMIN),
  validate(schemas.updateCategory),
  productController.updateCategory
);
router.delete('/categories/:id',
  authorize(USER_ROLES.ADMIN),
  productController.deleteCategory
);

// Products Routes
router.get('/', productController.getAll);
router.get('/low-stock', authorize(USER_ROLES.ADMIN, USER_ROLES.STAFF), productController.getLowStock);
router.get('/:id', productController.getById);
router.post('/',
  authorize(USER_ROLES.ADMIN),
  validate(schemas.createProduct),
  productController.create
);
router.put('/:id',
  authorize(USER_ROLES.ADMIN),
  validate(schemas.updateProduct),
  productController.update
);
router.delete('/:id',
  authorize(USER_ROLES.ADMIN),
  productController.delete
);
router.patch('/:id/stock',
  authorize(USER_ROLES.ADMIN, USER_ROLES.STAFF),
  validate(schemas.updateStock),
  productController.updateStock
);

module.exports = router;
