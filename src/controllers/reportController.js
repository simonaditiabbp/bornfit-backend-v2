// Report controller
const pool = require('../config/database');
const responseFormatter = require('../utils/responseFormatter');

const reportController = {
  // Revenue report
  revenue: async (req, res, next) => {
    try {
      const { start_date, end_date, group_by = 'day' } = req.query;
      
      let dateFormat;
      switch (group_by) {
        case 'month':
          dateFormat = 'YYYY-MM';
          break;
        case 'year':
          dateFormat = 'YYYY';
          break;
        default:
          dateFormat = 'YYYY-MM-DD';
      }
      
      let query = `
        SELECT 
          TO_CHAR(created_at, $1) as period,
          COUNT(*) as total_orders,
          SUM(CASE WHEN status = 'paid' THEN total ELSE 0 END) as total_revenue,
          SUM(CASE WHEN status = 'paid' THEN subtotal ELSE 0 END) as total_subtotal,
          SUM(CASE WHEN status = 'paid' THEN tax ELSE 0 END) as total_tax,
          SUM(CASE WHEN status = 'paid' THEN discount ELSE 0 END) as total_discount,
          COUNT(CASE WHEN status = 'paid' THEN 1 END) as paid_orders,
          COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_orders
        FROM orders
        WHERE 1=1
      `;
      
      const params = [dateFormat];
      let paramIndex = 2;
      
      if (start_date) {
        query += ` AND DATE(created_at) >= $${paramIndex}`;
        params.push(start_date);
        paramIndex++;
      }
      
      if (end_date) {
        query += ` AND DATE(created_at) <= $${paramIndex}`;
        params.push(end_date);
        paramIndex++;
      }
      
      query += ` GROUP BY period ORDER BY period DESC`;
      
      const result = await pool.query(query, params);
      
      return responseFormatter.success(res, result.rows);
    } catch (error) {
      next(error);
    }
  },
  
  // Membership report
  memberships: async (req, res, next) => {
    try {
      const result = await pool.query(`
        SELECT 
          mt.name as tier,
          mp.name as plan,
          COUNT(m.id) as total_members,
          COUNT(CASE WHEN m.status = 'active' THEN 1 END) as active_members,
          COUNT(CASE WHEN m.status = 'expired' THEN 1 END) as expired_members,
          COUNT(CASE WHEN m.status = 'frozen' THEN 1 END) as frozen_members,
          SUM(mp.price) as total_revenue
        FROM memberships m
        JOIN membership_plans mp ON m.plan_id = mp.id
        JOIN membership_tiers mt ON mp.tier_id = mt.id
        GROUP BY mt.id, mt.name, mp.id, mp.name
        ORDER BY mt.level DESC, mp.duration_months
      `);
      
      return responseFormatter.success(res, result.rows);
    } catch (error) {
      next(error);
    }
  },
  
  // Check-in statistics
  checkins: async (req, res, next) => {
    try {
      const { start_date, end_date } = req.query;
      
      let query = `
        SELECT 
          DATE(checkin_time) as date,
          COUNT(*) as total_checkins,
          COUNT(DISTINCT user_id) as unique_members,
          AVG(EXTRACT(EPOCH FROM (checkout_time - checkin_time))/3600) as avg_duration_hours
        FROM checkins
        WHERE 1=1
      `;
      
      const params = [];
      let paramIndex = 1;
      
      if (start_date) {
        query += ` AND DATE(checkin_time) >= $${paramIndex}`;
        params.push(start_date);
        paramIndex++;
      }
      
      if (end_date) {
        query += ` AND DATE(checkin_time) <= $${paramIndex}`;
        params.push(end_date);
        paramIndex++;
      }
      
      query += ` GROUP BY DATE(checkin_time) ORDER BY date DESC`;
      
      const result = await pool.query(query, params);
      
      return responseFormatter.success(res, result.rows);
    } catch (error) {
      next(error);
    }
  },
  
  // Booking statistics
  bookings: async (req, res, next) => {
    try {
      const { start_date, end_date } = req.query;
      
      const result = await pool.query(`
        SELECT 
          booking_type,
          COUNT(*) as total_bookings,
          COUNT(CASE WHEN status = 'booked' THEN 1 END) as upcoming,
          COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
          COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled,
          COUNT(CASE WHEN status = 'no_show' THEN 1 END) as no_show
        FROM bookings
        WHERE ($1::date IS NULL OR DATE(booked_at) >= $1)
          AND ($2::date IS NULL OR DATE(booked_at) <= $2)
        GROUP BY booking_type
      `, [start_date || null, end_date || null]);
      
      return responseFormatter.success(res, result.rows);
    } catch (error) {
      next(error);
    }
  },
};

module.exports = reportController;
