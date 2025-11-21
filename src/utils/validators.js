// Validators
const Joi = require('joi');

const schemas = {
  register: Joi.object({
    name: Joi.string().min(3).max(100).required(),
    email: Joi.string().email().required(),
    phone: Joi.string().pattern(/^[0-9]{10,15}$/).required(),
    password: Joi.string().min(6).required(),
    role: Joi.string().valid('member', 'staff', 'trainer', 'admin').default('member'),
  }),
  
  login: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required(),
  }),
  
  updateUser: Joi.object({
    name: Joi.string().min(3).max(100),
    phone: Joi.string().pattern(/^[0-9]{10,15}$/),
    password: Joi.string().min(6),
  }),
  
  createOrder: Joi.object({
    customer_id: Joi.number().integer().required(),
    items: Joi.array().items(
      Joi.object({
        product_id: Joi.number().integer().required(),
        quantity: Joi.number().integer().min(1).required(),
      })
    ).min(1).required(),
    payment_method_id: Joi.number().integer().required(),
    discount: Joi.number().min(0).default(0),
    notes: Joi.string().allow(''),
  }),
  
  bookPT: Joi.object({
    pt_session_id: Joi.number().integer().required(),
    notes: Joi.string().allow(''),
  }),
  
  bookClass: Joi.object({
    class_id: Joi.number().integer().required(),
    notes: Joi.string().allow(''),
  }),
  
  freezeMembership: Joi.object({
    freeze_start: Joi.date().iso().required(),
    freeze_end: Joi.date().iso().greater(Joi.ref('freeze_start')).required(),
    reason: Joi.string().required(),
  }),
  
  transferMembership: Joi.object({
    to_user_id: Joi.number().integer().required(),
    reason: Joi.string().required(),
  }),
  
  checkin: Joi.object({
    barcode: Joi.string().required(),
  }),

  // Memberships CRUD
  createMembership: Joi.object({
    user_id: Joi.number().integer().required(),
    plan_id: Joi.number().integer().required(),
    start_date: Joi.date().iso().allow(null),
    notes: Joi.string().allow(''),
  }),

  updateMembership: Joi.object({
    expiry_date: Joi.date().iso(),
    freeze_days_allowed: Joi.number().integer().min(0),
    status: Joi.string().valid('active', 'frozen', 'expired', 'cancelled', 'transferred'),
  }),

  cancelMembership: Joi.object({
    reason: Joi.string().required(),
  }),

  // Membership Plans
  createMembershipPlan: Joi.object({
    tier_id: Joi.number().integer().required(),
    name: Joi.string().min(3).max(100).required(),
    duration_months: Joi.number().integer().min(1).required(),
    price: Joi.number().min(0).required(),
    freeze_days_allowed: Joi.number().integer().min(0).default(0),
    description: Joi.string().allow(''),
  }),

  updateMembershipPlan: Joi.object({
    tier_id: Joi.number().integer(),
    name: Joi.string().min(3).max(100),
    duration_months: Joi.number().integer().min(1),
    price: Joi.number().min(0),
    freeze_days_allowed: Joi.number().integer().min(0),
    description: Joi.string().allow(''),
    is_active: Joi.boolean(),
  }),

  // Membership Tiers
  createMembershipTier: Joi.object({
    name: Joi.string().min(3).max(50).required(),
    level: Joi.number().integer().min(1).required(),
    description: Joi.string().allow(''),
  }),

  updateMembershipTier: Joi.object({
    name: Joi.string().min(3).max(50),
    level: Joi.number().integer().min(1),
    description: Joi.string().allow(''),
  }),

  // Class Access
  setClassAccess: Joi.object({
    plan_id: Joi.number().integer().required(),
    class_type_id: Joi.number().integer().required(),
    is_free: Joi.boolean().default(true),
  }),

  bulkSetClassAccess: Joi.object({
    tier_id: Joi.number().integer().required(),
    class_type_ids: Joi.array().items(Joi.number().integer()).min(1).required(),
    is_free: Joi.boolean().default(true),
  }),

  // Class Types
  createClassType: Joi.object({
    name: Joi.string().min(3).max(50).required(),
    description: Joi.string().allow(''),
    duration_minutes: Joi.number().integer().min(1).default(60),
    is_free_for_all: Joi.boolean().default(false),
  }),

  updateClassType: Joi.object({
    name: Joi.string().min(3).max(50),
    description: Joi.string().allow(''),
    duration_minutes: Joi.number().integer().min(1),
    is_free_for_all: Joi.boolean(),
  }),

  // Class Plans
  createClassPlan: Joi.object({
    name: Joi.string().min(3).max(100).required(),
    sessions: Joi.number().integer().min(1).required(),
    price: Joi.number().min(0).required(),
    validity_days: Joi.number().integer().min(1).required(),
    description: Joi.string().allow(''),
  }),

  updateClassPlan: Joi.object({
    name: Joi.string().min(3).max(100),
    sessions: Joi.number().integer().min(1),
    price: Joi.number().min(0),
    validity_days: Joi.number().integer().min(1),
    description: Joi.string().allow(''),
    is_active: Joi.boolean(),
  }),

  // PT Plans
  createPTPlan: Joi.object({
    name: Joi.string().min(3).max(100).required(),
    sessions: Joi.number().integer().min(1).required(),
    price: Joi.number().min(0).required(),
    validity_days: Joi.number().integer().min(1).required(),
    description: Joi.string().allow(''),
  }),

  updatePTPlan: Joi.object({
    name: Joi.string().min(3).max(100),
    sessions: Joi.number().integer().min(1),
    price: Joi.number().min(0),
    validity_days: Joi.number().integer().min(1),
    description: Joi.string().allow(''),
    is_active: Joi.boolean(),
  }),

  // Products
  createProduct: Joi.object({
    category_id: Joi.number().integer().required(),
    name: Joi.string().min(3).max(100).required(),
    description: Joi.string().allow(''),
    price: Joi.number().min(0).required(),
    cost: Joi.number().min(0).default(0),
    stock_quantity: Joi.number().integer().min(0).default(0),
    min_stock_level: Joi.number().integer().min(0).default(0),
    sku: Joi.string().max(50).allow(''),
    image_url: Joi.string().allow(''),
  }),

  updateProduct: Joi.object({
    category_id: Joi.number().integer(),
    name: Joi.string().min(3).max(100),
    description: Joi.string().allow(''),
    price: Joi.number().min(0),
    cost: Joi.number().min(0),
    stock_quantity: Joi.number().integer().min(0),
    min_stock_level: Joi.number().integer().min(0),
    sku: Joi.string().max(50).allow(''),
    image_url: Joi.string().allow(''),
    is_active: Joi.boolean(),
  }),

  updateStock: Joi.object({
    quantity: Joi.number().integer().min(1).required(),
    operation: Joi.string().valid('add', 'subtract').required(),
  }),

  // Product Categories
  createCategory: Joi.object({
    name: Joi.string().min(3).max(50).required(),
    description: Joi.string().allow(''),
  }),

  updateCategory: Joi.object({
    name: Joi.string().min(3).max(50),
    description: Joi.string().allow(''),
  }),

  // Payment Methods
  createPaymentMethod: Joi.object({
    name: Joi.string().min(3).max(50).required(),
    description: Joi.string().allow(''),
  }),

  updatePaymentMethod: Joi.object({
    name: Joi.string().min(3).max(50),
    description: Joi.string().allow(''),
    is_active: Joi.boolean(),
  }),
};

module.exports = schemas;
