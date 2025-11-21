// Class controller
const pool = require('../config/database');
const helpers = require('../utils/helpers');
const responseFormatter = require('../utils/responseFormatter');

const classController = {
  // Get class types
  getTypes: async (req, res, next) => {
    try {
      const result = await pool.query(
        'SELECT * FROM class_types ORDER BY name'
      );
      
      return responseFormatter.success(res, result.rows);
    } catch (error) {
      next(error);
    }
  },

  // Get single class type
  getTypeById: async (req, res, next) => {
    try {
      const { id } = req.params;
      
      const result = await pool.query(
        'SELECT * FROM class_types WHERE id = $1',
        [id]
      );
      
      if (result.rows.length === 0) {
        return responseFormatter.notFound(res, 'Class type not found');
      }
      
      return responseFormatter.success(res, result.rows[0]);
    } catch (error) {
      next(error);
    }
  },

  // Create class type (Admin only)
  createType: async (req, res, next) => {
    try {
      const { name, description, duration_minutes, is_free_for_all } = req.body;
      
      const result = await pool.query(
        `INSERT INTO class_types (name, description, duration_minutes, is_free_for_all)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [name, description, duration_minutes || 60, is_free_for_all || false]
      );
      
      return responseFormatter.success(res, result.rows[0], 'Class type created successfully', 201);
    } catch (error) {
      if (error.code === '23505') {
        return responseFormatter.error(res, 'Class type with this name already exists', 'DUPLICATE_TYPE', 409);
      }
      next(error);
    }
  },

  // Update class type
  updateType: async (req, res, next) => {
    try {
      const { id } = req.params;
      const { name, description, duration_minutes, is_free_for_all } = req.body;
      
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
      if (duration_minutes !== undefined) {
        updates.push(`duration_minutes = $${paramIndex}`);
        params.push(duration_minutes);
        paramIndex++;
      }
      if (is_free_for_all !== undefined) {
        updates.push(`is_free_for_all = $${paramIndex}`);
        params.push(is_free_for_all);
        paramIndex++;
      }
      
      if (updates.length === 0) {
        return responseFormatter.error(res, 'No fields to update', 'NO_UPDATE_DATA', 400);
      }
      
      params.push(id);
      const result = await pool.query(
        `UPDATE class_types SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
        params
      );
      
      if (result.rows.length === 0) {
        return responseFormatter.notFound(res, 'Class type not found');
      }
      
      return responseFormatter.success(res, result.rows[0], 'Class type updated successfully');
    } catch (error) {
      if (error.code === '23505') {
        return responseFormatter.error(res, 'Class type with this name already exists', 'DUPLICATE_TYPE', 409);
      }
      next(error);
    }
  },

  // Delete class type
  deleteType: async (req, res, next) => {
    try {
      const { id } = req.params;
      
      // Check if type has scheduled classes
      const classesCheck = await pool.query(
        'SELECT COUNT(*) FROM classes WHERE class_type_id = $1 AND status IN ($2, $3)',
        [id, 'scheduled', 'ongoing']
      );
      
      if (parseInt(classesCheck.rows[0].count) > 0) {
        return responseFormatter.error(res, 'Cannot delete class type with scheduled classes', 'TYPE_HAS_CLASSES', 400);
      }
      
      const result = await pool.query(
        'DELETE FROM class_types WHERE id = $1 RETURNING *',
        [id]
      );
      
      if (result.rows.length === 0) {
        return responseFormatter.notFound(res, 'Class type not found');
      }
      
      return responseFormatter.success(res, null, 'Class type deleted successfully');
    } catch (error) {
      next(error);
    }
  },
  
  // Get class plans
  getPlans: async (req, res, next) => {
    try {
      const { is_active } = req.query;
      
      let query = 'SELECT * FROM class_plans';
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

  // Get single class plan
  getPlanById: async (req, res, next) => {
    try {
      const { id } = req.params;
      
      const result = await pool.query(
        'SELECT * FROM class_plans WHERE id = $1',
        [id]
      );
      
      if (result.rows.length === 0) {
        return responseFormatter.notFound(res, 'Class plan not found');
      }
      
      return responseFormatter.success(res, result.rows[0]);
    } catch (error) {
      next(error);
    }
  },

  // Create class plan (Admin only)
  createPlan: async (req, res, next) => {
    try {
      const { name, sessions, price, validity_days, description } = req.body;
      
      const result = await pool.query(
        `INSERT INTO class_plans (name, sessions, price, validity_days, description)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [name, sessions, price, validity_days, description]
      );
      
      return responseFormatter.success(res, result.rows[0], 'Class plan created successfully', 201);
    } catch (error) {
      if (error.code === '23505') {
        return responseFormatter.error(res, 'Class plan with this name already exists', 'DUPLICATE_PLAN', 409);
      }
      next(error);
    }
  },

  // Update class plan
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
        `UPDATE class_plans SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
        params
      );
      
      if (result.rows.length === 0) {
        return responseFormatter.notFound(res, 'Class plan not found');
      }
      
      return responseFormatter.success(res, result.rows[0], 'Class plan updated successfully');
    } catch (error) {
      if (error.code === '23505') {
        return responseFormatter.error(res, 'Class plan with this name already exists', 'DUPLICATE_PLAN', 409);
      }
      next(error);
    }
  },

  // Delete class plan (soft delete)
  deletePlan: async (req, res, next) => {
    try {
      const { id } = req.params;
      
      const result = await pool.query(
        'UPDATE class_plans SET is_active = false WHERE id = $1 RETURNING *',
        [id]
      );
      
      if (result.rows.length === 0) {
        return responseFormatter.notFound(res, 'Class plan not found');
      }
      
      return responseFormatter.success(res, null, 'Class plan deleted successfully');
    } catch (error) {
      next(error);
    }
  },
  
  // Get user's class packages
  getMyPackages: async (req, res, next) => {
    try {
      const user_id = req.user.id;
      
      const result = await pool.query(
        `SELECT cp.*, cpl.name as plan_name, cpl.total_sessions as plan_total_sessions
         FROM class_packages cp
         JOIN class_plans cpl ON cp.plan_id = cpl.id
         WHERE cp.user_id = $1
         ORDER BY cp.created_at DESC`,
        [user_id]
      );
      
      return responseFormatter.success(res, result.rows);
    } catch (error) {
      next(error);
    }
  },
  
  // Get class schedule
  getSchedule: async (req, res, next) => {
    try {
      const { date, class_type_id, trainer_id, status = 'scheduled' } = req.query;
      
      let query = `
        SELECT c.*,
               ct.name as class_name,
               ct.description as class_description,
               ct.is_free_for_all,
               u.name as trainer_name,
               t.specialization as trainer_specialization
        FROM classes c
        JOIN class_types ct ON c.class_type_id = ct.id
        JOIN trainers t ON c.trainer_id = t.id
        JOIN users u ON t.user_id = u.id
        WHERE c.status = $1
      `;
      
      const params = [status];
      let paramIndex = 2;
      
      if (date) {
        query += ` AND DATE(c.start_time) = $${paramIndex}`;
        params.push(date);
        paramIndex++;
      }
      
      if (class_type_id) {
        query += ` AND c.class_type_id = $${paramIndex}`;
        params.push(class_type_id);
        paramIndex++;
      }
      
      if (trainer_id) {
        query += ` AND c.trainer_id = $${paramIndex}`;
        params.push(trainer_id);
        paramIndex++;
      }
      
      query += ` AND c.start_time >= NOW() ORDER BY c.start_time`;
      
      const result = await pool.query(query, params);
      
      return responseFormatter.success(res, result.rows);
    } catch (error) {
      next(error);
    }
  },
  
  // Create class (Admin only)
  create: async (req, res, next) => {
    try {
      const { class_type_id, trainer_id, start_time, end_time, max_participants } = req.body;
      
      // Validate class type
      const classType = await pool.query(
        'SELECT * FROM class_types WHERE id = $1 AND is_active = true',
        [class_type_id]
      );
      
      if (classType.rows.length === 0) {
        return responseFormatter.notFound(res, 'Class type not found');
      }
      
      // Validate trainer
      const trainer = await pool.query(
        'SELECT id FROM trainers WHERE id = $1 AND is_active = true',
        [trainer_id]
      );
      
      if (trainer.rows.length === 0) {
        return responseFormatter.notFound(res, 'Trainer not found');
      }
      
      // Check for time conflicts
      const conflict = await pool.query(
        `SELECT id FROM classes 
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
        return responseFormatter.error(res, 'Time conflict with existing class', 'TIME_CONFLICT', 400);
      }
      
      const result = await pool.query(
        `INSERT INTO classes (class_type_id, trainer_id, start_time, end_time, max_participants, status)
         VALUES ($1, $2, $3, $4, $5, 'scheduled')
         RETURNING *`,
        [class_type_id, trainer_id, start_time, end_time, max_participants]
      );
      
      return responseFormatter.success(res, result.rows[0], 'Class created successfully', 201);
    } catch (error) {
      next(error);
    }
  },
  
  // Update class
  update: async (req, res, next) => {
    try {
      const { id } = req.params;
      const { start_time, end_time, max_participants, status } = req.body;
      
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
      
      if (max_participants) {
        updates.push(`max_participants = $${paramIndex}`);
        params.push(max_participants);
        paramIndex++;
      }
      
      if (status) {
        updates.push(`status = $${paramIndex}`);
        params.push(status);
        paramIndex++;
      }
      
      if (updates.length === 0) {
        return responseFormatter.error(res, 'No fields to update', 'NO_UPDATES', 400);
      }
      
      params.push(id);
      const query = `UPDATE classes SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
      
      const result = await pool.query(query, params);
      
      if (result.rows.length === 0) {
        return responseFormatter.notFound(res, 'Class not found');
      }
      
      return responseFormatter.success(res, result.rows[0], 'Class updated successfully');
    } catch (error) {
      next(error);
    }
  },
  
  // Cancel class
  cancel: async (req, res, next) => {
    const client = await pool.connect();
    try {
      const { id } = req.params;
      
      await client.query('BEGIN');
      
      // Update class status
      const result = await client.query(
        'UPDATE classes SET status = $1 WHERE id = $2 RETURNING *',
        ['cancelled', id]
      );
      
      if (result.rows.length === 0) {
        return responseFormatter.notFound(res, 'Class not found');
      }
      
      // Cancel all bookings for this class
      const bookings = await client.query(
        `SELECT * FROM bookings 
         WHERE booking_type = 'class' AND bookable_id = $1 AND status = 'booked'`,
        [id]
      );
      
      for (const booking of bookings.rows) {
        // Cancel booking
        await client.query(
          'UPDATE bookings SET status = $1, cancelled_at = NOW() WHERE id = $2',
          ['cancelled', booking.id]
        );
        
        // Refund class package if applicable
        if (booking.package_id) {
          await client.query(
            `UPDATE class_packages 
             SET used_sessions = used_sessions - 1,
                 remaining_sessions = remaining_sessions + 1
             WHERE id = $1`,
            [booking.package_id]
          );
        }
      }
      
      await client.query('COMMIT');
      
      return responseFormatter.success(res, {
        class_id: id,
        bookings_cancelled: bookings.rows.length
      }, 'Class cancelled successfully');
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  },
};

module.exports = classController;
