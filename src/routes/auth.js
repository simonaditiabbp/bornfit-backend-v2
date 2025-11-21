// Authentication routes
const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticate } = require('../middlewares/auth');
const { validate } = require('../middlewares/validator');
const Joi = require('joi');

// Validation schemas
const registerSchema = Joi.object({
  name: Joi.string().min(3).max(255).required(),
  email: Joi.string().email().required(),
  phone: Joi.string().pattern(/^08[0-9]{8,12}$/).required(),
  password: Joi.string().min(6).required(),
  role: Joi.string().valid('admin', 'staff', 'trainer', 'member').default('member'),
  address: Joi.string().max(500).optional(),
  dateOfBirth: Joi.date().optional(),
  gender: Joi.string().valid('male', 'female', 'other').optional()
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
});

const updateProfileSchema = Joi.object({
  name: Joi.string().min(3).max(255).optional(),
  phone: Joi.string().pattern(/^08[0-9]{8,12}$/).optional(),
  address: Joi.string().max(500).optional(),
  dateOfBirth: Joi.date().optional(),
  gender: Joi.string().valid('male', 'female', 'other').optional(),
  emergencyContact: Joi.string().max(255).optional(),
  emergencyPhone: Joi.string().pattern(/^08[0-9]{8,12}$/).optional()
});

const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: Joi.string().min(6).required()
});

// Routes
router.post('/register', validate(registerSchema), authController.register);
router.post('/login', validate(loginSchema), authController.login);
router.get('/profile', authenticate, authController.getProfile);
router.put('/profile', authenticate, validate(updateProfileSchema), authController.updateProfile);
router.post('/change-password', authenticate, validate(changePasswordSchema), authController.changePassword);
router.post('/refresh-token', authenticate, authController.refreshToken);

module.exports = router;
