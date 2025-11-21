// PT controller
const pool = require('../config/database');
const helpers = require('../utils/helpers');
const responseFormatter = require('../utils/responseFormatter');

const ptController = {
  // Get PT plans
  getPlans: async (req, res, next) => {
    try {
      const { is_active } = req.query;
      
      let query = 'SELECT * FROM pt_plans';
      const params = [];
      
      if (is_active !== undefined) {
        query += ' WHERE is_active = $1';
        params.push(is_active === 'true');
      }
      
      query += ' ORDER BY sessions';
      
      const result = await pool.query(query, params);
      
      return responseFormatter.success(res, result.rows);
    } catch (error) {
      next(error);
    }
  },

  // Get single PT plan
  getPlanById: async (req, res, next) => {
    try {
      const { id } = req.params;
      
      const result = await pool.query(
        'SELECT * FROM pt_plans WHERE id = $1',
        [id]
      );
      
      if (result.rows.length === 0) {
        return responseFormatter.notFound(res, 'PT plan not found');
      }
      
      return responseFormatter.success(res, result.rows[0]);
    } catch (error) {
      next(error);
    }
  },

  // Create PT plan (Admin only)
  createPlan: async (req, res, next) => {
    try {
      const { name, sessions, price, validity_days, description } = req.body;
      
      const result = await pool.query(
        `INSERT INTO pt_plans (name, sessions, price, validity_days, description)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [name, sessions, price, validity_days, description]
      );
      
      return responseFormatter.success(res, result.rows[0], 'PT plan created successfully', 201);
    } catch (error) {
      if (error.code === '23505') {
        return responseFormatter.error(res, 'PT plan with this name already exists', 'DUPLICATE_PLAN', 409);
      }
      next(error);
    }
  },

  // Update PT plan
  updatePlan: async (req, res, next) => {
    try {
      const { id } = req.params;
      const { name, sessions, price, validity_days, description, is_active } = req.body;
      
      const updates = [];
      const params = [];
      let paramIndex = 1;
      
      if (name !== undefined) {
        updates.push(`name = $${paramIndex}`);
        params.push(name);
        paramIndex++;
      }
      if (sessions !== undefined) {
        updates.push(`sessions = $${paramIndex}`);
        params.push(sessions);
        paramIndex++;
      }
      if (price !== undefined) {
        updates.push(`price = $${paramIndex}`);
        params.push(price);
        paramIndex++;
      }
      if (validity_days !== undefined) {
        updates.push(`validity_days = $${paramIndex}`);
        params.push(validity_days);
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
        `UPDATE pt_plans SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
        params
      );
      
      if (result.rows.length === 0) {
        return responseFormatter.notFound(res, 'PT plan not found');
      }
      
      return responseFormatter.success(res, result.rows[0], 'PT plan updated successfully');
    } catch (error) {
      if (error.code === '23505') {
        return responseFormatter.error(res, 'PT plan with this name already exists', 'DUPLICATE_PLAN', 409);
      }
      next(error);
    }
  },

  // Delete PT plan (soft delete)
  deletePlan: async (req, res, next) => {
    try {
      const { id } = req.params;
      
      const result = await pool.query(
        'UPDATE pt_plans SET is_active = false WHERE id = $1 RETURNING *',
        [id]
      );
      
      if (result.rows.length === 0) {
        return responseFormatter.notFound(res, 'PT plan not found');
      }
      
      return responseFormatter.success(res, null, 'PT plan deleted successfully');
    } catch (error) {
      next(error);
    }
  },
  
  // Get user's PT packages
  getMyPackages: async (req, res, next) => {
    try {
      const user_id = req.user.id;
      
      const result = await pool.query(
        `SELECT pp.*, ppl.name as plan_name, ppl.total_sessions as plan_total_sessions
         FROM pt_packages pp
         JOIN pt_plans ppl ON pp.plan_id = ppl.id
         WHERE pp.user_id = $1
         ORDER BY pp.created_at DESC`,
        [user_id]
      );
      
      return responseFormatter.success(res, result.rows);
    } catch (error) {
      next(error);
    }
  },
  
  // Get available PT sessions
  getSessions: async (req, res, next) => {
    try {
      const { trainer_id, date, status = 'available' } = req.query;
      
      let query = `
        SELECT ps.*, 
               t.user_id as trainer_user_id,
               u.name as trainer_name,
               t.specialization
        FROM pt_sessions ps
        JOIN trainers t ON ps.trainer_id = t.id
        JOIN users u ON t.user_id = u.id
        WHERE ps.status = $1
      `;
      
      const params = [status];
      let paramIndex = 2;
      
      if (trainer_id) {
        query += ` AND ps.trainer_id = $${paramIndex}`;
        params.push(trainer_id);
        paramIndex++;
      }
      
      if (date) {
        query += ` AND DATE(ps.start_time) = $${paramIndex}`;
        params.push(date);
        paramIndex++;
      }
      
      query += ` AND ps.start_time >= NOW() ORDER BY ps.start_time`;
      
      const result = await pool.query(query, params);
      
      return responseFormatter.success(res, result.rows);
    } catch (error) {
      next(error);
    }
  },
  
  // Create PT session (Trainer/Admin only)
  createSession: async (req, res, next) => {
    try {
      const { trainer_id, start_time, end_time, notes = '' } = req.body;
      
      // Validate trainer exists
      const trainer = await pool.query(
        'SELECT id FROM trainers WHERE id = $1 AND is_active = true',
        [trainer_id]
      );
      
      if (trainer.rows.length === 0) {
        return responseFormatter.notFound(res, 'Trainer not found');
      }
      
      // Check for time conflicts
      const conflict = await pool.query(
        `SELECT id FROM pt_sessions 
         WHERE trainer_id = $1 
           AND (
             (start_time <= $2 AND end_time > $2) OR
             (start_time < $3 AND end_time >= $3) OR
             (start_time >= $2 AND end_time <= $3)
           )
           AND status != 'cancelled'`,
        [trainer_id, start_time, end_time]
      );
      
      if (conflict.rows.length > 0) {
        return responseFormatter.error(res, 'Time conflict with existing session', 'TIME_CONFLICT', 400);
      }
      
      const result = await pool.query(
        `INSERT INTO pt_sessions (trainer_id, start_time, end_time, status, notes)
         VALUES ($1, $2, $3, 'available', $4)
         RETURNING *`,
        [trainer_id, start_time, end_time, notes]
      );
      
      return responseFormatter.success(res, result.rows[0], 'PT session created successfully', 201);
    } catch (error) {
      next(error);
    }
  },
  
  // Update PT session
  updateSession: async (req, res, next) => {
    try {
      const { id } = req.params;
      const { start_time, end_time, status, notes } = req.body;
      
      const updates = [];
      const params = [];
      let paramIndex = 1;
      
      if (start_time) {
        updates.push(`start_time = $${paramIndex}`);
        params.push(start_time);
        paramIndex++;
      }
      
      if (end_time) {
        updates.push(`end_time = $${paramIndex}`);
        params.push(end_time);
        paramIndex++;
      }
      
      if (status) {
        updates.push(`status = $${paramIndex}`);
        params.push(status);
        paramIndex++;
      }
      
      if (notes !== undefined) {
        updates.push(`notes = $${paramIndex}`);
        params.push(notes);
        paramIndex++;
      }
      
      if (updates.length === 0) {
        return responseFormatter.error(res, 'No fields to update', 'NO_UPDATES', 400);
      }
      
      params.push(id);
      const query = `UPDATE pt_sessions SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
      
      const result = await pool.query(query, params);
      
      if (result.rows.length === 0) {
        return responseFormatter.notFound(res, 'PT session not found');
      }
      
      return responseFormatter.success(res, result.rows[0], 'PT session updated successfully');
    } catch (error) {
      next(error);
    }
  },
  
  // Cancel PT session
  cancelSession: async (req, res, next) => {
    const client = await pool.connect();
    try {
      const { id } = req.params;
      
      await client.query('BEGIN');
      
      // Get session
      const session = await client.query(
        'SELECT * FROM pt_sessions WHERE id = $1',
        [id]
      );
      
      if (session.rows.length === 0) {
        return responseFormatter.notFound(res, 'PT session not found');
      }
      
      const sessionData = session.rows[0];
      
      if (sessionData.status === 'cancelled') {
        return responseFormatter.error(res, 'Session already cancelled', 'ALREADY_CANCELLED', 400);
      }
      
      // Update session
      await client.query(
        'UPDATE pt_sessions SET status = $1 WHERE id = $2',
        ['cancelled', id]
      );
      
      // If session was booked, cancel the booking
      if (sessionData.status === 'booked') {
        const booking = await client.query(
          `SELECT * FROM bookings 
           WHERE booking_type = 'pt_session' AND bookable_id = $1 AND status = 'booked'`,
          [id]
        );
        
        if (booking.rows.length > 0) {
          const bookingData = booking.rows[0];
          
          // Cancel booking
          await client.query(
            'UPDATE bookings SET status = $1, cancelled_at = NOW() WHERE id = $2',
            ['cancelled', bookingData.id]
          );
          
          // Refund PT package
          if (bookingData.package_id) {
            await client.query(
              `UPDATE pt_packages 
               SET used_sessions = used_sessions - 1,
                   remaining_sessions = remaining_sessions + 1
               WHERE id = $1`,
              [bookingData.package_id]
            );
          }
        }
      }
      
      await client.query('COMMIT');
      
      return responseFormatter.success(res, null, 'PT session cancelled successfully');
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  },
  
  // Get trainers
  getTrainers: async (req, res, next) => {
    try {
      const result = await pool.query(
        `SELECT t.*, u.name, u.email, u.phone
         FROM trainers t
         JOIN users u ON t.user_id = u.id
         WHERE t.is_active = true AND u.is_active = true
         ORDER BY u.name`
      );
      
      return responseFormatter.success(res, result.rows);
    } catch (error) {
      next(error);
    }
  },
};

module.exports = ptController;
