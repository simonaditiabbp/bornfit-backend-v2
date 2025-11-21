// PT routes
const express = require('express');
const router = express.Router();
const ptController = require('../controllers/ptController');
const { authenticate, authorize } = require('../middlewares/auth');
const { USER_ROLES } = require('../config/constants');
const Joi = require('joi');
const { validate } = require('../middlewares/validator');
const schemas = require('../utils/validators');

// Validation schemas (for PT sessions only)
const createSessionSchema = Joi.object({
  trainer_id: Joi.number().integer().required(),
  start_time: Joi.date().iso().required(),
  end_time: Joi.date().iso().greater(Joi.ref('start_time')).required(),
  notes: Joi.string().allow(''),
});

const updateSessionSchema = Joi.object({
  start_time: Joi.date().iso(),
  end_time: Joi.date().iso(),
  status: Joi.string().valid('available', 'booked', 'completed', 'cancelled'),
  notes: Joi.string().allow(''),
});

router.use(authenticate);

// PT Plans Routes
router.get('/plans', ptController.getPlans);
router.get('/plans/:id', ptController.getPlanById);
router.post('/plans',
  authorize(USER_ROLES.ADMIN),
  validate(schemas.createPTPlan),
  ptController.createPlan
);
router.put('/plans/:id',
  authorize(USER_ROLES.ADMIN),
  validate(schemas.updatePTPlan),
  ptController.updatePlan
);
router.delete('/plans/:id',
  authorize(USER_ROLES.ADMIN),
  ptController.deletePlan
);

// User's PT Packages
router.get('/packages', ptController.getMyPackages);

// PT Sessions
router.get('/sessions', ptController.getSessions);
router.post('/sessions',
  authorize(USER_ROLES.TRAINER, USER_ROLES.ADMIN),
  validate(createSessionSchema),
  ptController.createSession
);

router.put('/sessions/:id',
  authorize(USER_ROLES.TRAINER, USER_ROLES.ADMIN),
  validate(updateSessionSchema),
  ptController.updateSession
);

router.delete('/sessions/:id',
  authorize(USER_ROLES.TRAINER, USER_ROLES.ADMIN),
  ptController.cancelSession
);

// Trainers
router.get('/trainers', ptController.getTrainers);

module.exports = router;
