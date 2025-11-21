// Membership controller
const pool = require('../config/database');
const helpers = require('../utils/helpers');
const responseFormatter = require('../utils/responseFormatter');

const membershipController = {
  // Get all memberships
  getAll: async (req, res, next) => {
    try {
      const { status, user_id, page = 1, pageSize = 20 } = req.query;
      const { limit, offset } = helpers.getPagination(page, pageSize);
      
      let query = `
        SELECT m.*, 
               u.name as user_name, u.email, u.barcode,
               mp.name as plan_name, 
               mt.name as tier_name
        FROM memberships m
        JOIN users u ON m.user_id = u.id
        JOIN membership_plans mp ON m.plan_id = mp.id
        JOIN membership_tiers mt ON mp.tier_id = mt.id
        WHERE 1=1
      `;
      
      const params = [];
      let paramIndex = 1;
      
      if (status) {
        query += ` AND m.status = $${paramIndex}`;
        params.push(status);
        paramIndex++;
      }
      
      if (user_id) {
        query += ` AND m.user_id = $${paramIndex}`;
        params.push(user_id);
        paramIndex++;
      }
      
      query += ` ORDER BY m.created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
      params.push(limit, offset);
      
      const result = await pool.query(query, params);
      
      // Get total count
      let countQuery = 'SELECT COUNT(*) FROM memberships WHERE 1=1';
      const countParams = [];
      if (status) countParams.push(status);
      if (user_id) countParams.push(user_id);
      
      const countResult = await pool.query(countQuery, countParams);
      const totalItems = parseInt(countResult.rows[0].count);
      
      const pagination = helpers.getPaginationMeta(page, pageSize, totalItems);
      
      return responseFormatter.successWithPagination(res, result.rows, pagination);
    } catch (error) {
      next(error);
    }
  },
  
  // Get membership by ID
  getById: async (req, res, next) => {
    try {
      const { id } = req.params;
      
      const result = await pool.query(
        `SELECT m.*, 
                u.name as user_name, u.email, u.barcode,
                mp.name as plan_name, mp.duration_months,
                mt.name as tier_name
         FROM memberships m
         JOIN users u ON m.user_id = u.id
         JOIN membership_plans mp ON m.plan_id = mp.id
         JOIN membership_tiers mt ON mp.tier_id = mt.id
         WHERE m.id = $1`,
        [id]
      );
      
      if (result.rows.length === 0) {
        return responseFormatter.notFound(res, 'Membership not found');
      }
      
      return responseFormatter.success(res, result.rows[0]);
    } catch (error) {
      next(error);
    }
  },

  // Get current user's active membership
  getMyMembership: async (req, res, next) => {
    try {
      const user_id = req.user.id;
      
      const result = await pool.query(
        `SELECT m.*, 
                mp.name as plan_name, mp.duration_months, mp.price,
                mt.name as tier_name, mt.level
         FROM memberships m
         JOIN membership_plans mp ON m.plan_id = mp.id
         JOIN membership_tiers mt ON mp.tier_id = mt.id
         WHERE m.user_id = $1 AND m.status = 'active'
         ORDER BY m.created_at DESC
         LIMIT 1`,
        [user_id]
      );
      
      if (result.rows.length === 0) {
        return responseFormatter.error(res, 'You do not have an active membership', 'NO_ACTIVE_MEMBERSHIP', 404);
      }
      
      return responseFormatter.success(res, result.rows[0]);
    } catch (error) {
      next(error);
    }
  },

  // Create membership manually (Admin only - untuk kasus khusus)
  create: async (req, res, next) => {
    console.log('Creating membership...'); // Debug log
    console.log('Request body:', req.body); // Debug log
    const client = await pool.connect();
    try {
      const { user_id, plan_id, start_date, notes } = req.body;
      const created_by = req.user.id;
      
      await client.query('BEGIN');
      
      // Check if user exists
      const userCheck = await client.query(
        'SELECT id, name FROM users WHERE id = $1',
        [user_id]
      );
      
      if (userCheck.rows.length === 0) {
        await client.query('ROLLBACK');
        return responseFormatter.error(res, 'User not found', 'USER_NOT_FOUND', 404);
      }
      
      // Check if user already has active membership
      const activeCheck = await client.query(
        'SELECT id FROM memberships WHERE user_id = $1 AND status = $2',
        [user_id, 'active']
      );
      
      if (activeCheck.rows.length > 0) {
        await client.query('ROLLBACK');
        return responseFormatter.error(res, 'User already has an active membership', 'ALREADY_HAS_MEMBERSHIP', 400);
      }
      
      // Get plan details
      const planResult = await client.query(
        'SELECT * FROM membership_plans WHERE id = $1',
        [plan_id]
      );
      
      if (planResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return responseFormatter.error(res, 'Membership plan not found', 'PLAN_NOT_FOUND', 404);
      }
      
      const plan = planResult.rows[0];
      
      // Calculate dates
      const startDate = new Date(start_date || new Date());
      const endDate = new Date(startDate);
      endDate.setMonth(endDate.getMonth() + plan.duration_months);
      
      // Create membership
      const result = await client.query(
        `INSERT INTO memberships 
         (user_id, plan_id, start_date, end_date, expiry_date, freeze_days_allowed, status)
         VALUES ($1, $2, $3, $4, $5, $6, 'active')
         RETURNING *`,
        [user_id, plan_id, startDate, endDate, endDate, plan.freeze_days_allowed]
      );
      
      await client.query('COMMIT');
      
      return responseFormatter.success(res, result.rows[0], 'Membership created successfully', 201);
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  },

  // Update membership
  update: async (req, res, next) => {
    try {
      const { id } = req.params;
      const { expiry_date, freeze_days_allowed, status } = req.body;
      
      // Build dynamic update query
      const updates = [];
      const params = [];
      let paramIndex = 1;
      
      if (expiry_date !== undefined) {
        updates.push(`expiry_date = $${paramIndex}`);
        params.push(expiry_date);
        paramIndex++;
      }
      
      if (freeze_days_allowed !== undefined) {
        updates.push(`freeze_days_allowed = $${paramIndex}`);
        params.push(freeze_days_allowed);
        paramIndex++;
      }
      
      if (status !== undefined) {
        updates.push(`status = $${paramIndex}`);
        params.push(status);
        paramIndex++;
      }
      
      if (updates.length === 0) {
        return responseFormatter.error(res, 'No fields to update', 'NO_UPDATE_FIELDS', 400);
      }
      
      updates.push(`updated_at = CURRENT_TIMESTAMP`);
      params.push(id);
      
      const query = `
        UPDATE memberships 
        SET ${updates.join(', ')}
        WHERE id = $${paramIndex}
        RETURNING *
      `;
      
      const result = await pool.query(query, params);
      
      if (result.rows.length === 0) {
        return responseFormatter.notFound(res, 'Membership not found');
      }
      
      return responseFormatter.success(res, result.rows[0], 'Membership updated successfully');
    } catch (error) {
      next(error);
    }
  },

  // Cancel membership
  cancel: async (req, res, next) => {
    const client = await pool.connect();
    try {
      const { id } = req.params;
      const { reason } = req.body;
      
      await client.query('BEGIN');
      
      // Get membership
      const membership = await client.query(
        'SELECT * FROM memberships WHERE id = $1',
        [id]
      );
      
      if (membership.rows.length === 0) {
        await client.query('ROLLBACK');
        return responseFormatter.notFound(res, 'Membership not found');
      }
      
      const membershipData = membership.rows[0];
      
      if (membershipData.status === 'cancelled') {
        await client.query('ROLLBACK');
        return responseFormatter.error(res, 'Membership already cancelled', 'ALREADY_CANCELLED', 400);
      }
      
      // Update membership status
      await client.query(
        `UPDATE memberships 
         SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP
         WHERE id = $1`,
        [id]
      );
      
      await client.query('COMMIT');
      
      return responseFormatter.success(res, null, 'Membership cancelled successfully');
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  },
  
  // Freeze membership
  freeze: async (req, res, next) => {
    const client = await pool.connect();
    try {
      const { id } = req.params;
      const { freeze_start, freeze_end, reason } = req.body;
      const created_by = req.user.id;
      
      await client.query('BEGIN');
      
      // Get membership
      const membership = await client.query(
        'SELECT * FROM memberships WHERE id = $1',
        [id]
      );
      
      if (membership.rows.length === 0) {
        return responseFormatter.notFound(res, 'Membership not found');
      }
      
      const membershipData = membership.rows[0];
      
      // Validation
      if (membershipData.status !== 'active') {
        return responseFormatter.error(res, 'Only active memberships can be frozen', 'INVALID_STATUS', 400);
      }
      
      // Calculate freeze days
      const freezeStartDate = new Date(freeze_start);
      const freezeEndDate = new Date(freeze_end);
      const daysFrozen = Math.ceil((freezeEndDate - freezeStartDate) / (1000 * 60 * 60 * 24));
      
      // Check freeze allowance
      const totalFreezeDays = membershipData.freeze_days_used + daysFrozen;
      if (totalFreezeDays > membershipData.freeze_days_allowed) {
        return responseFormatter.error(
          res, 
          `Freeze request exceeds allowance. Used: ${membershipData.freeze_days_used}, Requested: ${daysFrozen}, Allowed: ${membershipData.freeze_days_allowed}`,
          'FREEZE_LIMIT_EXCEEDED', 
          400
        );
      }
      
      // Create freeze record
      await client.query(
        `INSERT INTO membership_freezes (membership_id, freeze_start, freeze_end, days_frozen, reason, created_by)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [id, freeze_start, freeze_end, daysFrozen, reason, created_by]
      );
      
      // Update membership
      const newExpiryDate = helpers.addDays(membershipData.expiry_date, daysFrozen);
      
      await client.query(
        `UPDATE memberships 
         SET status = 'frozen',
             freeze_days_used = freeze_days_used + $1,
             expiry_date = $2
         WHERE id = $3`,
        [daysFrozen, newExpiryDate, id]
      );
      
      await client.query('COMMIT');
      
      return responseFormatter.success(res, {
        membership_id: id,
        days_frozen: daysFrozen,
        new_expiry_date: newExpiryDate
      }, 'Membership frozen successfully');
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  },
  
  // Transfer membership
  transfer: async (req, res, next) => {
    const client = await pool.connect();
    try {
      const { id } = req.params;
      const { to_user_id, reason } = req.body;
      const approved_by = req.user.id;
      
      await client.query('BEGIN');
      
      // Get membership
      const membership = await client.query(
        'SELECT * FROM memberships WHERE id = $1',
        [id]
      );
      
      if (membership.rows.length === 0) {
        return responseFormatter.notFound(res, 'Membership not found');
      }
      
      const membershipData = membership.rows[0];
      
      if (membershipData.status !== 'active') {
        return responseFormatter.error(res, 'Only active memberships can be transferred', 'INVALID_STATUS', 400);
      }
      
      // Check if to_user exists
      const toUser = await client.query(
        'SELECT id FROM users WHERE id = $1',
        [to_user_id]
      );
      
      if (toUser.rows.length === 0) {
        return responseFormatter.notFound(res, 'Target user not found');
      }
      
      // Check if to_user already has active membership
      const existingMembership = await client.query(
        'SELECT id FROM memberships WHERE user_id = $1 AND status = $2',
        [to_user_id, 'active']
      );
      
      if (existingMembership.rows.length > 0) {
        return responseFormatter.error(res, 'Target user already has an active membership', 'ALREADY_HAS_MEMBERSHIP', 400);
      }
      
      // Create transfer record
      await client.query(
        `INSERT INTO membership_transfers (membership_id, from_user_id, to_user_id, transfer_date, reason, approved_by)
         VALUES ($1, $2, $3, CURRENT_DATE, $4, $5)`,
        [id, membershipData.user_id, to_user_id, reason, approved_by]
      );
      
      // Update old membership
      await client.query(
        `UPDATE memberships SET status = 'transferred' WHERE id = $1`,
        [id]
      );
      
      // Create new membership for to_user
      await client.query(
        `INSERT INTO memberships (user_id, plan_id, start_date, end_date, expiry_date, freeze_days_used, freeze_days_allowed, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'active')`,
        [
          to_user_id,
          membershipData.plan_id,
          membershipData.start_date,
          membershipData.end_date,
          membershipData.expiry_date,
          membershipData.freeze_days_used,
          membershipData.freeze_days_allowed
        ]
      );
      
      await client.query('COMMIT');
      
      return responseFormatter.success(res, null, 'Membership transferred successfully');
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  },
  
  // Get membership plans
  getPlans: async (req, res, next) => {
    try {
      console.log('[getPlans] Starting...'); // Debug
      const { is_active } = req.query;
      
      let query = `
        SELECT mp.*, mt.name as tier_name, mt.level
        FROM membership_plans mp
        JOIN membership_tiers mt ON mp.tier_id = mt.id
      `;
      
      const params = [];
      if (is_active !== undefined) {
        query += ' WHERE mp.is_active = $1';
        params.push(is_active === 'true');
      }
      
      query += ' ORDER BY mt.level DESC, mp.duration_months';
      
      console.log('[getPlans] Executing query...', query); // Debug
      const result = await pool.query(query, params);
      console.log('[getPlans] Got result:', result.rows.length, 'rows'); // Debug
      
      console.log('[getPlans] Sending response...'); // Debug
      return responseFormatter.success(res, result.rows);
    } catch (error) {
      console.error('[getPlans] Error:', error); // Debug
      next(error);
    }
  },

  // Get single membership plan
  getPlanById: async (req, res, next) => {
    try {
      const { id } = req.params;
      
      const result = await pool.query(
        `SELECT mp.*, mt.name as tier_name, mt.level
         FROM membership_plans mp
         JOIN membership_tiers mt ON mp.tier_id = mt.id
         WHERE mp.id = $1`,
        [id]
      );
      
      if (result.rows.length === 0) {
        return responseFormatter.notFound(res, 'Membership plan not found');
      }
      
      return responseFormatter.success(res, result.rows[0]);
    } catch (error) {
      next(error);
    }
  },

  // Create membership plan
  createPlan: async (req, res, next) => {
    try {
      const { tier_id, name, duration_months, price, freeze_days_allowed, description } = req.body;
      
      const result = await pool.query(
        `INSERT INTO membership_plans (tier_id, name, duration_months, price, freeze_days_allowed, description)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [tier_id, name, duration_months, price, freeze_days_allowed || 0, description]
      );
      
      return responseFormatter.success(res, result.rows[0], 'Membership plan created successfully', 201);
    } catch (error) {
      if (error.code === '23505') {
        return responseFormatter.error(res, 'Membership plan with this name already exists', 'DUPLICATE_PLAN', 409);
      }
      next(error);
    }
  },

  // Update membership plan
  updatePlan: async (req, res, next) => {
    try {
      const { id } = req.params;
      const { tier_id, name, duration_months, price, freeze_days_allowed, description, is_active } = req.body;
      
      // Build dynamic update query
      const updates = [];
      const params = [];
      let paramIndex = 1;
      
      if (tier_id !== undefined) {
        updates.push(`tier_id = $${paramIndex}`);
        params.push(tier_id);
        paramIndex++;
      }
      if (name !== undefined) {
        updates.push(`name = $${paramIndex}`);
        params.push(name);
        paramIndex++;
      }
      if (duration_months !== undefined) {
        updates.push(`duration_months = $${paramIndex}`);
        params.push(duration_months);
        paramIndex++;
      }
      if (price !== undefined) {
        updates.push(`price = $${paramIndex}`);
        params.push(price);
        paramIndex++;
      }
      if (freeze_days_allowed !== undefined) {
        updates.push(`freeze_days_allowed = $${paramIndex}`);
        params.push(freeze_days_allowed);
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
        `UPDATE membership_plans 
         SET ${updates.join(', ')}
         WHERE id = $${paramIndex}
         RETURNING *`,
        params
      );
      
      if (result.rows.length === 0) {
        return responseFormatter.notFound(res, 'Membership plan not found');
      }
      
      return responseFormatter.success(res, result.rows[0], 'Membership plan updated successfully');
    } catch (error) {
      if (error.code === '23505') {
        return responseFormatter.error(res, 'Membership plan with this name already exists', 'DUPLICATE_PLAN', 409);
      }
      next(error);
    }
  },

  // Delete membership plan (soft delete by setting is_active = false)
  deletePlan: async (req, res, next) => {
    try {
      const { id } = req.params;
      
      const result = await pool.query(
        `UPDATE membership_plans 
         SET is_active = false
         WHERE id = $1
         RETURNING *`,
        [id]
      );
      
      if (result.rows.length === 0) {
        return responseFormatter.notFound(res, 'Membership plan not found');
      }
      
      return responseFormatter.success(res, null, 'Membership plan deleted successfully');
    } catch (error) {
      next(error);
    }
  },

  // Get all membership tiers
  getTiers: async (req, res, next) => {
    try {
      console.log('[getTiers] Starting...'); // Debug
      const result = await pool.query(
        'SELECT * FROM membership_tiers ORDER BY level DESC'
      );
      console.log('[getTiers] Got result:', result.rows.length, 'rows'); // Debug
      
      console.log('[getTiers] Sending response...'); // Debug
      return responseFormatter.success(res, result.rows);
    } catch (error) {
      console.error('[getTiers] Error:', error); // Debug
      next(error);
    }
  },

  // Create membership tier
  createTier: async (req, res, next) => {
    console.log("Creating membership tier");
    try {
      console.log("Request body:", req.body);
      const { name, level, description } = req.body;
      
      const result = await pool.query(
        `INSERT INTO membership_tiers (name, level, description)
         VALUES ($1, $2, $3)
         RETURNING *`,
        [name, level, description]
      );
      
      return responseFormatter.success(res, result.rows[0], 'Membership tier created successfully', 201);
    } catch (error) {
      console.log("Error creating tier:", error);
      if (error.code === '23505') {
        return responseFormatter.error(res, 'Tier name or level already exists', 'DUPLICATE_TIER', 409);
      }
      next(error);
    }
  },

  // Update membership tier
  updateTier: async (req, res, next) => {
    try {
      const { id } = req.params;
      const { name, level, description } = req.body;
      
      const updates = [];
      const params = [];
      let paramIndex = 1;
      
      if (name !== undefined) {
        updates.push(`name = $${paramIndex}`);
        params.push(name);
        paramIndex++;
      }
      if (level !== undefined) {
        updates.push(`level = $${paramIndex}`);
        params.push(level);
        paramIndex++;
      }
      if (description !== undefined) {
        updates.push(`description = $${paramIndex}`);
        params.push(description);
        paramIndex++;
      }
      
      if (updates.length === 0) {
        return responseFormatter.error(res, 'No fields to update', 'NO_UPDATE_DATA', 400);
      }
      
      params.push(id);
      const result = await pool.query(
        `UPDATE membership_tiers 
         SET ${updates.join(', ')}
         WHERE id = $${paramIndex}
         RETURNING *`,
        params
      );
      
      if (result.rows.length === 0) {
        return responseFormatter.notFound(res, 'Membership tier not found');
      }
      
      return responseFormatter.success(res, result.rows[0], 'Membership tier updated successfully');
    } catch (error) {
      if (error.code === '23505') {
        return responseFormatter.error(res, 'Tier name or level already exists', 'DUPLICATE_TIER', 409);
      }
      next(error);
    }
  },

  // Delete membership tier
  deleteTier: async (req, res, next) => {
    try {
      const { id } = req.params;
      
      // Check if tier has plans
      const plansCheck = await pool.query(
        'SELECT COUNT(*) FROM membership_plans WHERE tier_id = $1',
        [id]
      );
      
      if (parseInt(plansCheck.rows[0].count) > 0) {
        return responseFormatter.error(res, 'Cannot delete tier with existing plans', 'TIER_HAS_PLANS', 400);
      }
      
      const result = await pool.query(
        'DELETE FROM membership_tiers WHERE id = $1 RETURNING *',
        [id]
      );
      
      if (result.rows.length === 0) {
        return responseFormatter.notFound(res, 'Membership tier not found');
      }
      
      return responseFormatter.success(res, null, 'Membership tier deleted successfully');
    } catch (error) {
      next(error);
    }
  },

  // Get class access for a membership plan
  getClassAccess: async (req, res, next) => {
    try {
      const { plan_id } = req.params;
      
      const result = await pool.query(
        `SELECT mca.*, ct.name as class_name, ct.description as class_description
         FROM membership_class_access mca
         JOIN class_types ct ON mca.class_type_id = ct.id
         WHERE mca.membership_plan_id = $1
         ORDER BY ct.name`,
        [plan_id]
      );
      
      return responseFormatter.success(res, result.rows);
    } catch (error) {
      next(error);
    }
  },

  // Set/Update class access for a membership plan
  setClassAccess: async (req, res, next) => {
    try {
      const { membership_plan_id, class_type_id, is_free } = req.body;
      
      // Check if access already exists
      const existing = await pool.query(
        'SELECT * FROM membership_class_access WHERE membership_plan_id = $1 AND class_type_id = $2',
        [membership_plan_id, class_type_id]
      );
      
      let result;
      if (existing.rows.length > 0) {
        // Update existing
        result = await pool.query(
          'UPDATE membership_class_access SET is_free = $1 WHERE id = $2 RETURNING *',
          [is_free, existing.rows[0].id]
        );
      } else {
        // Insert new
        result = await pool.query(
          `INSERT INTO membership_class_access (membership_plan_id, class_type_id, is_free)
           VALUES ($1, $2, $3)
           RETURNING *`,
          [membership_plan_id, class_type_id, is_free]
        );
      }
      
      return responseFormatter.success(res, result.rows[0], 'Class access updated successfully');
    } catch (error) {
      if (error.code === '23505') {
        return responseFormatter.error(res, 'Class access already exists', 'DUPLICATE_ACCESS', 409);
      }
      next(error);
    }
  },

  // Bulk set class access for a tier (Gold gets Zumba, Platinum gets all)
  bulkSetClassAccess: async (req, res, next) => {
    const client = await pool.connect();
    try {
      const { tier_id, class_type_ids, is_free } = req.body;
      
      await client.query('BEGIN');
      
      // Get all plans for this tier
      const plans = await client.query(
        'SELECT id FROM membership_plans WHERE tier_id = $1',
        [tier_id]
      );
      
      if (plans.rows.length === 0) {
        return responseFormatter.notFound(res, 'No plans found for this tier');
      }
      
      let inserted = 0;
      let updated = 0;
      
      for (const plan of plans.rows) {
        for (const class_type_id of class_type_ids) {
          // Check if exists
          const existing = await client.query(
            'SELECT id FROM membership_class_access WHERE membership_plan_id = $1 AND class_type_id = $2',
            [plan.id, class_type_id]
          );
          
          if (existing.rows.length > 0) {
            // Update
            await client.query(
              'UPDATE membership_class_access SET is_free = $1 WHERE id = $2',
              [is_free, existing.rows[0].id]
            );
            updated++;
          } else {
            // Insert
            await client.query(
              `INSERT INTO membership_class_access (membership_plan_id, class_type_id, is_free)
               VALUES ($1, $2, $3)`,
              [plan.id, class_type_id, is_free]
            );
            inserted++;
          }
        }
      }
      
      await client.query('COMMIT');
      
      return responseFormatter.success(res, {
        plans_affected: plans.rows.length,
        class_types: class_type_ids.length,
        inserted,
        updated
      }, 'Class access configured successfully');
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  },

  // Remove class access
  removeClassAccess: async (req, res, next) => {
    try {
      const { id } = req.params;
      
      const result = await pool.query(
        'DELETE FROM membership_class_access WHERE id = $1 RETURNING *',
        [id]
      );
      
      if (result.rows.length === 0) {
        return responseFormatter.notFound(res, 'Class access not found');
      }
      
      return responseFormatter.success(res, null, 'Class access removed successfully');
    } catch (error) {
      next(error);
    }
  },
};

module.exports = membershipController;