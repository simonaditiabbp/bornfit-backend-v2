// Checkin controller
const pool = require('../config/database');
const responseFormatter = require('../utils/responseFormatter');

const checkinController = {
  // Check-in member
  checkin: async (req, res, next) => {
    const client = await pool.connect();
    try {
      const { barcode } = req.body;
      
      await client.query('BEGIN');
      
      // 1. Get user by barcode
      const user = await client.query(
        'SELECT id, name, email, barcode, is_active FROM users WHERE barcode = $1',
        [barcode]
      );
      
      if (user.rows.length === 0) {
        return responseFormatter.notFound(res, 'User not found');
      }
      
      const userData = user.rows[0];
      
      if (!userData.is_active) {
        return responseFormatter.error(res, 'User account is inactive', 'ACCOUNT_INACTIVE', 400);
      }
      
      // 2. Check membership
      const membership = await client.query(
        `SELECT m.*, mp.name as plan_name
         FROM memberships m
         JOIN membership_plans mp ON m.plan_id = mp.id
         WHERE m.user_id = $1 AND m.status = 'active'`,
        [userData.id]
      );
      
      if (membership.rows.length === 0) {
        return responseFormatter.error(res, 'No active membership', 'NO_ACTIVE_MEMBERSHIP', 400);
      }
      
      const membershipData = membership.rows[0];
      
      // 3. Check if membership is frozen
      if (membershipData.status === 'frozen') {
        return responseFormatter.error(res, 'Membership is currently frozen', 'MEMBERSHIP_FROZEN', 400);
      }
      
      // 4. Check if membership expired
      if (new Date(membershipData.expiry_date) < new Date()) {
        return responseFormatter.error(res, 'Membership has expired', 'MEMBERSHIP_EXPIRED', 400);
      }
      
      // 5. Check if already checked in (no checkout yet)
      const existingCheckin = await client.query(
        `SELECT id FROM checkins 
         WHERE user_id = $1 AND DATE(checkin_time) = CURRENT_DATE AND checkout_time IS NULL`,
        [userData.id]
      );
      
      if (existingCheckin.rows.length > 0) {
        return responseFormatter.error(res, 'Already checked in today', 'ALREADY_CHECKED_IN', 400);
      }
      
      // 6. Create check-in record
      const checkin = await client.query(
        `INSERT INTO checkins (user_id, checkin_time)
         VALUES ($1, NOW())
         RETURNING *`,
        [userData.id]
      );
      
      await client.query('COMMIT');
      
      return responseFormatter.success(res, {
        checkin: checkin.rows[0],
        user: {
          id: userData.id,
          name: userData.name,
          email: userData.email,
        },
        membership: {
          plan: membershipData.plan_name,
          expiry_date: membershipData.expiry_date,
        }
      }, 'Check-in successful', 201);
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  },
  
  // Check-out member
  checkout: async (req, res, next) => {
    try {
      const { id } = req.params;
      
      const result = await pool.query(
        `UPDATE checkins 
         SET checkout_time = NOW()
         WHERE id = $1 AND checkout_time IS NULL
         RETURNING *`,
        [id]
      );
      
      if (result.rows.length === 0) {
        return responseFormatter.notFound(res, 'Check-in not found or already checked out');
      }
      
      return responseFormatter.success(res, result.rows[0], 'Check-out successful');
    } catch (error) {
      next(error);
    }
  },
  
  // Get today's check-ins
  getTodayCheckins: async (req, res, next) => {
    try {
      const result = await pool.query(
        `SELECT c.*, u.name, u.barcode
         FROM checkins c
         JOIN users u ON c.user_id = u.id
         WHERE DATE(c.checkin_time) = CURRENT_DATE
         ORDER BY c.checkin_time DESC`
      );
      
      return responseFormatter.success(res, result.rows);
    } catch (error) {
      next(error);
    }
  },
};

module.exports = checkinController;
