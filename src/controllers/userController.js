// User controller
const pool = require('../config/database');
const helpers = require('../utils/helpers');
const responseFormatter = require('../utils/responseFormatter');

const userController = {
  // Get all users
  getAll: async (req, res, next) => {
    try {
      const { role, page = 1, pageSize = 20, search } = req.query;
      const { limit, offset } = helpers.getPagination(page, pageSize);
      
      let query = 'SELECT id, name, email, phone, role, barcode, is_active, created_at FROM users WHERE 1=1';
      const params = [];
      let paramIndex = 1;
      
      if (role) {
        query += ` AND role = $${paramIndex}`;
        params.push(role);
        paramIndex++;
      }
      
      if (search) {
        query += ` AND (name ILIKE $${paramIndex} OR email ILIKE $${paramIndex} OR barcode ILIKE $${paramIndex})`;
        params.push(`%${search}%`);
        paramIndex++;
      }
      
      query += ` ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
      params.push(limit, offset);
      
      const result = await pool.query(query, params);
      
      // Get total count
      let countQuery = 'SELECT COUNT(*) FROM users WHERE 1=1';
      const countParams = [];
      if (role) countParams.push(role);
      if (search) countParams.push(`%${search}%`);
      
      const countResult = await pool.query(countQuery, countParams);
      const totalItems = parseInt(countResult.rows[0].count);
      
      const pagination = helpers.getPaginationMeta(page, pageSize, totalItems);
      
      return responseFormatter.successWithPagination(res, result.rows, pagination);
    } catch (error) {
      next(error);
    }
  },
  
  // Get user by ID
  getById: async (req, res, next) => {
    try {
      const { id } = req.params;
      
      const result = await pool.query(
        `SELECT u.id, u.name, u.email, u.phone, u.role, u.barcode, u.is_active, u.created_at,
                m.id as membership_id, m.status as membership_status, m.expiry_date,
                mp.name as membership_plan
         FROM users u
         LEFT JOIN memberships m ON u.id = m.user_id AND m.status = 'active'
         LEFT JOIN membership_plans mp ON m.plan_id = mp.id
         WHERE u.id = $1`,
        [id]
      );
      
      if (result.rows.length === 0) {
        return responseFormatter.notFound(res, 'User not found');
      }
      
      return responseFormatter.success(res, result.rows[0]);
    } catch (error) {
      next(error);
    }
  },
  
  // Update user
  update: async (req, res, next) => {
    try {
      const { id } = req.params;
      const { name, phone, password } = req.body;
      
      const updates = [];
      const params = [];
      let paramIndex = 1;
      
      if (name) {
        updates.push(`name = $${paramIndex}`);
        params.push(name);
        paramIndex++;
      }
      
      if (phone) {
        updates.push(`phone = $${paramIndex}`);
        params.push(phone);
        paramIndex++;
      }
      
      if (password) {
        const passwordHash = await helpers.hashPassword(password);
        updates.push(`password_hash = $${paramIndex}`);
        params.push(passwordHash);
        paramIndex++;
      }
      
      if (updates.length === 0) {
        return responseFormatter.error(res, 'No fields to update', 'NO_UPDATES', 400);
      }
      
      params.push(id);
      const query = `UPDATE users SET ${updates.join(', ')}, updated_at = NOW() WHERE id = $${paramIndex} RETURNING id, name, email, phone, role, barcode`;
      
      const result = await pool.query(query, params);
      
      if (result.rows.length === 0) {
        return responseFormatter.notFound(res, 'User not found');
      }
      
      return responseFormatter.success(res, result.rows[0], 'User updated successfully');
    } catch (error) {
      next(error);
    }
  },
  
  // Delete user (soft delete)
  delete: async (req, res, next) => {
    try {
      const { id } = req.params;
      
      const result = await pool.query(
        'UPDATE users SET is_active = false WHERE id = $1 RETURNING id',
        [id]
      );
      
      if (result.rows.length === 0) {
        return responseFormatter.notFound(res, 'User not found');
      }
      
      return responseFormatter.success(res, null, 'User deleted successfully');
    } catch (error) {
      next(error);
    }
  },
};

module.exports = userController;
