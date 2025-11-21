// Membership routes
const express = require('express');
const router = express.Router();
const membershipController = require('../controllers/membershipController');
const { authenticate, authorize } = require('../middlewares/auth');
const { validate } = require('../middlewares/validator');
const schemas = require('../utils/validators');
const { USER_ROLES } = require('../config/constants');

router.use(authenticate);

// Membership Plans Routes (must be before /:id)
router.get('/plans', membershipController.getPlans);
router.get('/plans/:id', membershipController.getPlanById);
router.post('/plans',
  authorize(USER_ROLES.ADMIN),
  validate(schemas.createMembershipPlan),
  membershipController.createPlan
);
router.put('/plans/:id',
  authorize(USER_ROLES.ADMIN),
  validate(schemas.updateMembershipPlan),
  membershipController.updatePlan
);
router.delete('/plans/:id',
  authorize(USER_ROLES.ADMIN),
  membershipController.deletePlan
);

// Membership Tiers Routes (must be before /:id)
router.get('/tiers', membershipController.getTiers);
router.post('/tiers',
  authorize(USER_ROLES.ADMIN),
  validate(schemas.createMembershipTier),
  membershipController.createTier
);
router.put('/tiers/:id',
  authorize(USER_ROLES.ADMIN),
  validate(schemas.updateMembershipTier),
  membershipController.updateTier
);
router.delete('/tiers/:id',
  authorize(USER_ROLES.ADMIN),
  membershipController.deleteTier
);

// Class Access Management (must be before /:id)
router.get('/class-access/:plan_id', 
  authorize(USER_ROLES.ADMIN),
  membershipController.getClassAccess
);
router.post('/class-access',
  authorize(USER_ROLES.ADMIN),
  validate(schemas.setClassAccess),
  membershipController.setClassAccess
);
router.post('/class-access/bulk',
  authorize(USER_ROLES.ADMIN),
  validate(schemas.bulkSetClassAccess),
  membershipController.bulkSetClassAccess
);
router.delete('/class-access/:id',
  authorize(USER_ROLES.ADMIN),
  membershipController.removeClassAccess
);

// Memberships Routes (specific routes before dynamic /:id)
router.get('/me', membershipController.getMyMembership);
router.get('/', authorize(USER_ROLES.STAFF, USER_ROLES.ADMIN), membershipController.getAll);
router.post('/',
  authorize(USER_ROLES.ADMIN),
  validate(schemas.createMembership),
  membershipController.create
);

// Membership freeze & transfer (must be before /:id)
router.put('/:id/freeze',
  authorize(USER_ROLES.ADMIN, USER_ROLES.STAFF),
  validate(schemas.freezeMembership),
  membershipController.freeze
);
router.post('/:id/transfer',
  authorize(USER_ROLES.ADMIN),
  validate(schemas.transferMembership),
  membershipController.transfer
);

// Dynamic routes LAST (catch-all for numeric IDs)
router.get('/:id', membershipController.getById);
router.put('/:id',
  authorize(USER_ROLES.ADMIN),
  validate(schemas.updateMembership),
  membershipController.update
);
router.delete('/:id',
  authorize(USER_ROLES.ADMIN),
  validate(schemas.cancelMembership),
  membershipController.cancel
);

module.exports = router;
