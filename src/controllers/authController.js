// Authentication controller
const pool = require('../config/database');
const helpers = require('../utils/helpers');
const responseFormatter = require('../utils/responseFormatter');
const jwt = require('jsonwebtoken');

const authController = {
  // Register new user
  register: async (req, res, next) => {
    try {
      const { name, email, phone, password, role = 'member', address, dateOfBirth, gender } = req.body;
      
      // Check if email already exists
      const existingUser = await pool.query(
        'SELECT id FROM users WHERE email = $1',
        [email]
      );
      
      if (existingUser.rows.length > 0) {
        return res.status(409).json(
          responseFormatter.error('EMAIL_EXISTS', 'Email already registered')
        );
      }
      
      // Hash password
      const passwordHash = await helpers.hashPassword(password);
      
      // Generate barcode
      const barcode = helpers.generateBarcode(role === 'member' ? 'MEM' : role.substring(0, 3).toUpperCase());
      
      // Insert user
      const result = await pool.query(
        `INSERT INTO users (name, email, phone, password_hash, role, barcode, address, date_of_birth, gender)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING id, name, email, phone, role, barcode, created_at`,
        [name, email, phone, passwordHash, role, barcode, address, dateOfBirth, gender]
      );
      
      const user = result.rows[0];
      
      res.status(201).json(
        responseFormatter.success(user, 'User registered successfully')
      );
    } catch (error) {
      next(error);
    }
  },
  
  // Login
  login: async (req, res, next) => {
    try {
      const { email, password } = req.body;
      
      // Find user
      const result = await pool.query(
        'SELECT id, name, email, phone, password_hash, role, barcode, is_active FROM users WHERE email = $1',
        [email]
      );
      
      if (result.rows.length === 0) {
        return res.status(401).json(
          responseFormatter.error('INVALID_CREDENTIALS', 'Invalid email or password')
        );
      }
      
      const user = result.rows[0];
      
      // Check if user is active
      if (!user.is_active) {
        return res.status(403).json(
          responseFormatter.error('ACCOUNT_INACTIVE', 'Account is inactive')
        );
      }
      
      // Verify password
      const isValidPassword = await helpers.comparePassword(password, user.password_hash);
      
      if (!isValidPassword) {
        return res.status(401).json(
          responseFormatter.error('INVALID_CREDENTIALS', 'Invalid email or password')
        );
      }
      
      // Generate token
      const token = helpers.generateToken(user.id);
      
      // Remove password from response
      delete user.password_hash;
      
      res.json(
        responseFormatter.success({
          token,
          user
        }, 'Login successful')
      );
    } catch (error) {
      next(error);
    }
  },
  
  // Get current user profile
  getProfile: async (req, res, next) => {
    try {
      const userId = req.user.userId;
      
      const result = await pool.query(
        `SELECT id, name, email, phone, role, barcode, profile_picture, address, 
                date_of_birth, gender, emergency_contact, emergency_phone, is_active, created_at
         FROM users WHERE id = $1`,
        [userId]
      );
      
      if (result.rows.length === 0) {
        return res.status(404).json(
          responseFormatter.error('USER_NOT_FOUND', 'User not found')
        );
      }
      
      const user = result.rows[0];
      
      // Get active membership if user is member
      if (user.role === 'member') {
        const membershipResult = await pool.query(
          `SELECT m.id, m.start_date, m.end_date, m.expiry_date, m.status,
                  mp.name as plan_name, mt.name as tier_name
           FROM memberships m
           JOIN membership_plans mp ON m.plan_id = mp.id
           JOIN membership_tiers mt ON mp.tier_id = mt.id
           WHERE m.user_id = $1 AND m.status = 'active'
           ORDER BY m.created_at DESC
           LIMIT 1`,
          [userId]
        );
        
        user.active_membership = membershipResult.rows[0] || null;
      }
      
      res.json(responseFormatter.success(user));
    } catch (error) {
      next(error);
    }
  },
  
  // Update profile
  updateProfile: async (req, res, next) => {
    try {
      const userId = req.user.userId;
      const { name, phone, address, dateOfBirth, gender, emergencyContact, emergencyPhone } = req.body;
      
      const result = await pool.query(
        `UPDATE users 
         SET name = COALESCE($1, name),
             phone = COALESCE($2, phone),
             address = COALESCE($3, address),
             date_of_birth = COALESCE($4, date_of_birth),
             gender = COALESCE($5, gender),
             emergency_contact = COALESCE($6, emergency_contact),
             emergency_phone = COALESCE($7, emergency_phone)
         WHERE id = $8
         RETURNING id, name, email, phone, role, barcode, address, date_of_birth, gender, 
                   emergency_contact, emergency_phone`,
        [name, phone, address, dateOfBirth, gender, emergencyContact, emergencyPhone, userId]
      );
      
      res.json(
        responseFormatter.success(result.rows[0], 'Profile updated successfully')
      );
    } catch (error) {
      next(error);
    }
  },
  
  // Change password
  changePassword: async (req, res, next) => {
    try {
      const userId = req.user.userId;
      const { currentPassword, newPassword } = req.body;
      
      // Get current password hash
      const result = await pool.query(
        'SELECT password_hash FROM users WHERE id = $1',
        [userId]
      );
      
      if (result.rows.length === 0) {
        return res.status(404).json(
          responseFormatter.error('USER_NOT_FOUND', 'User not found')
        );
      }
      
      // Verify current password
      const isValidPassword = await helpers.comparePassword(
        currentPassword, 
        result.rows[0].password_hash
      );
      
      if (!isValidPassword) {
        return res.status(401).json(
          responseFormatter.error('INVALID_PASSWORD', 'Current password is incorrect')
        );
      }
      
      // Hash new password
      const newPasswordHash = await helpers.hashPassword(newPassword);
      
      // Update password
      await pool.query(
        'UPDATE users SET password_hash = $1 WHERE id = $2',
        [newPasswordHash, userId]
      );
      
      res.json(
        responseFormatter.success(null, 'Password changed successfully')
      );
    } catch (error) {
      next(error);
    }
  },
  
  // Refresh token
  refreshToken: async (req, res, next) => {
    try {
      const userId = req.user.userId;
      
      // Verify user still exists and active
      const result = await pool.query(
        'SELECT id, is_active FROM users WHERE id = $1',
        [userId]
      );
      
      if (result.rows.length === 0 || !result.rows[0].is_active) {
        return res.status(401).json(
          responseFormatter.error('INVALID_TOKEN', 'Invalid or expired token')
        );
      }
      
      // Generate new token
      const token = helpers.generateToken(userId);
      
      res.json(
        responseFormatter.success({ token }, 'Token refreshed successfully')
      );
    } catch (error) {
      next(error);
    }
  }
};

module.exports = authController;
