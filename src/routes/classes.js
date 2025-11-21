// Classes routes
const express = require('express');
const router = express.Router();
const classController = require('../controllers/classController');
const { authenticate, authorize } = require('../middlewares/auth');
const { USER_ROLES } = require('../config/constants');
const Joi = require('joi');
const { validate } = require('../middlewares/validator');
const schemas = require('../utils/validators');

// Validation schemas (for scheduled classes only)
const createClassSchema = Joi.object({
  class_type_id: Joi.number().integer().required(),
  trainer_id: Joi.number().integer().required(),
  start_time: Joi.date().iso().required(),
  end_time: Joi.date().iso().greater(Joi.ref('start_time')).required(),
  max_participants: Joi.number().integer().min(1).required(),
});

const updateClassSchema = Joi.object({
  start_time: Joi.date().iso(),
  end_time: Joi.date().iso(),
  max_participants: Joi.number().integer().min(1),
  status: Joi.string().valid('scheduled', 'ongoing', 'completed', 'cancelled'),
});

router.use(authenticate);

// Class Types Routes
router.get('/types', classController.getTypes);
router.get('/types/:id', classController.getTypeById);
router.post('/types',
  authorize(USER_ROLES.ADMIN),
  validate(schemas.createClassType),
  classController.createType
);
router.put('/types/:id',
  authorize(USER_ROLES.ADMIN),
  validate(schemas.updateClassType),
  classController.updateType
);
router.delete('/types/:id',
  authorize(USER_ROLES.ADMIN),
  classController.deleteType
);

// Class Plans Routes
router.get('/plans', classController.getPlans);
router.get('/plans/:id', classController.getPlanById);
router.post('/plans',
  authorize(USER_ROLES.ADMIN),
  validate(schemas.createClassPlan),
  classController.createPlan
);
router.put('/plans/:id',
  authorize(USER_ROLES.ADMIN),
  validate(schemas.updateClassPlan),
  classController.updatePlan
);
router.delete('/plans/:id',
  authorize(USER_ROLES.ADMIN),
  classController.deletePlan
);

// User's Class Packages
router.get('/packages', classController.getMyPackages);

// Class Schedule & Management
router.get('/', classController.getSchedule);
router.post('/',
  authorize(USER_ROLES.ADMIN),
  validate(createClassSchema),
  classController.create
);

router.put('/:id',
  authorize(USER_ROLES.ADMIN, USER_ROLES.TRAINER),
  validate(updateClassSchema),
  classController.update
);

router.delete('/:id',
  authorize(USER_ROLES.ADMIN),
  classController.cancel
);

module.exports = router;

module.exports = router;