// Payment Methods controller
const pool = require('../config/database');
const responseFormatter = require('../utils/responseFormatter');

const paymentMethodController = {
  // Get all payment methods
  getAll: async (req, res, next) => {
    try {
      const { is_active } = req.query;
      
      let query = 'SELECT * FROM payment_methods';
      const params = [];
      
      if (is_active !== undefined) {
        query += ' WHERE is_active = $1';
        params.push(is_active === 'true');
      }
      
      query += ' ORDER BY name';
      
      const result = await pool.query(query, params);
      
      return responseFormatter.success(res, result.rows);
    } catch (error) {
      next(error);
    }
  },

  // Get single payment method
  getById: async (req, res, next) => {
    try {
      const { id } = req.params;
      
      const result = await pool.query(
        'SELECT * FROM payment_methods WHERE id = $1',
        [id]
      );
      
      if (result.rows.length === 0) {
        return responseFormatter.notFound(res, 'Payment method not found');
      }
      
      return responseFormatter.success(res, result.rows[0]);
    } catch (error) {
      next(error);
    }
  },

  // Create payment method
  create: async (req, res, next) => {
    try {
      const { name, description } = req.body;
      
      const result = await pool.query(
        `INSERT INTO payment_methods (name, description)
         VALUES ($1, $2)
         RETURNING *`,
        [name, description]
      );
      
      return responseFormatter.success(res, result.rows[0], 'Payment method created successfully', 201);
    } catch (error) {
      if (error.code === '23505') {
        return responseFormatter.error(res, 'Payment method with this name already exists', 'DUPLICATE_METHOD', 409);
      }
      next(error);
    }
  },

  // Update payment method
  update: async (req, res, next) => {
    try {
      const { id } = req.params;
      const { name, description, is_active } = req.body;
      
      const updates = [];
      const params = [];
      let paramIndex = 1;
      
      if (name !== undefined) {
        updates.push(`name = $${paramIndex}`);
        params.push(name);
        paramIndex++;
      }
      if (description !== undefined) {
        updates.push(`description = $${paramIndex}`);
        params.push(description);
        paramIndex++;
      }
      if (is_active !== undefined) {
        updates.push(`is_active = $${paramIndex}`);
        params.push(is_active);
        paramIndex++;
      }
      
      if (updates.length === 0) {
        return responseFormatter.error(res, 'No fields to update', 'NO_UPDATE_DATA', 400);
      }
      
      params.push(id);
      const result = await pool.query(
        `UPDATE payment_methods SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
        params
      );
      
      if (result.rows.length === 0) {
        return responseFormatter.notFound(res, 'Payment method not found');
      }
      
      return responseFormatter.success(res, result.rows[0], 'Payment method updated successfully');
    } catch (error) {
      if (error.code === '23505') {
        return responseFormatter.error(res, 'Payment method with this name already exists', 'DUPLICATE_METHOD', 409);
      }
      next(error);
    }
  },

  // Delete payment method (soft delete)
  delete: async (req, res, next) => {
    try {
      const { id } = req.params;
      
      const result = await pool.query(
        'UPDATE payment_methods SET is_active = false WHERE id = $1 RETURNING *',
        [id]
      );
      
      if (result.rows.length === 0) {
        return responseFormatter.notFound(res, 'Payment method not found');
      }
      
      return responseFormatter.success(res, null, 'Payment method deleted successfully');
    } catch (error) {
      next(error);
    }
  },
};

module.exports = paymentMethodController;
