// Booking controller
const pool = require('../config/database');
const helpers = require('../utils/helpers');
const responseFormatter = require('../utils/responseFormatter');
const { BOOKING_TYPES, BOOKING_STATUS } = require('../config/constants');

const bookingController = {
  // Book PT Session
  bookPT: async (req, res, next) => {
    const client = await pool.connect();
    try {
      const { pt_session_id, notes = '' } = req.body;
      const user_id = req.user.id;
      
      await client.query('BEGIN');
      
      // 1. Check if user has active membership
      const membership = await client.query(
        `SELECT * FROM memberships 
         WHERE user_id = $1 AND status = 'active' AND expiry_date >= CURRENT_DATE`,
        [user_id]
      );
      
      if (membership.rows.length === 0) {
        return responseFormatter.error(res, 'Active membership required', 'NO_ACTIVE_MEMBERSHIP', 400);
      }
      
      // 2. Check PT session availability
      const ptSession = await client.query(
        `SELECT ps.*, t.user_id as trainer_user_id, u.name as trainer_name
         FROM pt_sessions ps
         JOIN trainers t ON ps.trainer_id = t.id
         JOIN users u ON t.user_id = u.id
         WHERE ps.id = $1`,
        [pt_session_id]
      );
      
      if (ptSession.rows.length === 0) {
        return responseFormatter.notFound(res, 'PT session not found');
      }
      
      const session = ptSession.rows[0];
      
      if (session.status !== 'available') {
        return responseFormatter.error(res, 'PT session not available', 'SESSION_NOT_AVAILABLE', 400);
      }
      
      // 3. Check if user has active PT package with remaining sessions
      const ptPackage = await client.query(
        `SELECT * FROM pt_packages 
         WHERE user_id = $1 
           AND status = 'active' 
           AND remaining_sessions > 0 
           AND expiry_date >= CURRENT_DATE
         ORDER BY expiry_date ASC
         LIMIT 1`,
        [user_id]
      );
      
      if (ptPackage.rows.length === 0) {
        return responseFormatter.error(res, 'No active PT package or sessions exhausted', 'NO_PT_PACKAGE', 400);
      }
      
      const pkg = ptPackage.rows[0];
      
      // 4. Check for time conflicts
      const conflict = await client.query(
        `SELECT b.id FROM bookings b
         JOIN pt_sessions ps ON b.bookable_id = ps.id
         WHERE b.user_id = $1 
           AND b.booking_type = 'pt_session'
           AND b.status = 'booked'
           AND ps.start_time = $2`,
        [user_id, session.start_time]
      );
      
      if (conflict.rows.length > 0) {
        return responseFormatter.error(res, 'You already have a booking at this time', 'TIME_CONFLICT', 400);
      }
      
      // 5. Create booking
      const booking = await client.query(
        `INSERT INTO bookings (user_id, booking_type, bookable_id, package_id, status, notes)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [user_id, BOOKING_TYPES.PT_SESSION, pt_session_id, pkg.id, BOOKING_STATUS.BOOKED, notes]
      );
      
      // 6. Update PT session status
      await client.query(
        'UPDATE pt_sessions SET status = $1 WHERE id = $2',
        ['booked', pt_session_id]
      );
      
      // 7. Update PT package
      await client.query(
        `UPDATE pt_packages 
         SET used_sessions = used_sessions + 1,
             remaining_sessions = remaining_sessions - 1
         WHERE id = $1`,
        [pkg.id]
      );
      
      // 8. Log session usage
      await client.query(
        `INSERT INTO pt_package_sessions (package_id, booking_id, used_date)
         VALUES ($1, $2, CURRENT_DATE)`,
        [pkg.id, booking.rows[0].id]
      );
      
      await client.query('COMMIT');
      
      // Get complete booking info
      const completeBooking = await getBookingById(booking.rows[0].id, client);
      
      return responseFormatter.success(res, completeBooking, 'PT session booked successfully', 201);
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  },
  
  // Book Class
  bookClass: async (req, res, next) => {
    const client = await pool.connect();
    try {
      const { class_id, notes = '' } = req.body;
      const user_id = req.user.id;
      
      await client.query('BEGIN');
      
      // 1. Check if user has active membership
      const membership = await client.query(
        `SELECT m.*, mp.allow_class_access 
         FROM memberships m
         JOIN membership_plans mp ON m.plan_id = mp.id
         WHERE m.user_id = $1 AND m.status = 'active' AND m.expiry_date >= CURRENT_DATE`,
        [user_id]
      );
      
      if (membership.rows.length === 0) {
        return responseFormatter.error(res, 'Active membership required', 'NO_ACTIVE_MEMBERSHIP', 400);
      }
      
      const userMembership = membership.rows[0];
      
      // 2. Get class info
      const classInfo = await client.query(
        `SELECT c.*, ct.name as class_name, ct.is_free_for_all,
                t.user_id as trainer_user_id, u.name as trainer_name
         FROM classes c
         JOIN class_types ct ON c.class_type_id = ct.id
         JOIN trainers t ON c.trainer_id = t.id
         JOIN users u ON t.user_id = u.id
         WHERE c.id = $1`,
        [class_id]
      );
      
      if (classInfo.rows.length === 0) {
        return responseFormatter.notFound(res, 'Class not found');
      }
      
      const cls = classInfo.rows[0];
      
      if (cls.status === 'cancelled') {
        return responseFormatter.error(res, 'Class has been cancelled', 'CLASS_CANCELLED', 400);
      }
      
      // 3. Check capacity
      if (cls.current_participants >= cls.max_participants) {
        return responseFormatter.error(res, 'Class is full', 'CLASS_FULL', 400);
      }
      
      // 4. Check for duplicate booking
      const duplicate = await client.query(
        `SELECT id FROM bookings 
         WHERE user_id = $1 AND booking_type = 'class' AND bookable_id = $2 AND status = 'booked'`,
        [user_id, class_id]
      );
      
      if (duplicate.rows.length > 0) {
        return responseFormatter.error(res, 'You already booked this class', 'DUPLICATE_BOOKING', 400);
      }
      
      let packageId = null;
      let isFree = false;
      
      // 5. Check if class is free for all
      if (cls.is_free_for_all) {
        isFree = true;
      } else {
        // 6. Check membership class access
        if (!userMembership.allow_class_access) {
          return responseFormatter.error(res, 'Your membership does not allow class access', 'NO_CLASS_ACCESS', 400);
        }
        
        // 7. Check if class is free for this membership
        const classAccess = await client.query(
          `SELECT is_free FROM membership_class_access
           WHERE membership_plan_id = $1 AND class_type_id = $2`,
          [userMembership.plan_id, cls.class_type_id]
        );
        
        if (classAccess.rows.length === 0) {
          return responseFormatter.error(res, 'This class is not available for your membership', 'CLASS_NOT_AVAILABLE', 400);
        }
        
        isFree = classAccess.rows[0].is_free;
        
        // 8. If not free, check class package
        if (!isFree) {
          const classPackage = await client.query(
            `SELECT * FROM class_packages 
             WHERE user_id = $1 
               AND status = 'active' 
               AND remaining_sessions > 0 
               AND expiry_date >= CURRENT_DATE
             ORDER BY expiry_date ASC
             LIMIT 1`,
            [user_id]
          );
          
          if (classPackage.rows.length === 0) {
            return responseFormatter.error(res, 'No active class package or sessions exhausted', 'NO_CLASS_PACKAGE', 400);
          }
          
          packageId = classPackage.rows[0].id;
        }
      }
      
      // 9. Create booking
      const booking = await client.query(
        `INSERT INTO bookings (user_id, booking_type, bookable_id, package_id, status, notes)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [user_id, BOOKING_TYPES.CLASS, class_id, packageId, BOOKING_STATUS.BOOKED, notes]
      );
      
      // 10. Update class current_participants
      await client.query(
        'UPDATE classes SET current_participants = current_participants + 1 WHERE id = $1',
        [class_id]
      );
      
      // 11. If using class package, update it
      if (packageId) {
        await client.query(
          `UPDATE class_packages 
           SET used_sessions = used_sessions + 1,
               remaining_sessions = remaining_sessions - 1
           WHERE id = $1`,
          [packageId]
        );
        
        await client.query(
          `INSERT INTO class_package_sessions (package_id, booking_id, used_date)
           VALUES ($1, $2, CURRENT_DATE)`,
          [packageId, booking.rows[0].id]
        );
      }
      
      await client.query('COMMIT');
      
      const completeBooking = await getBookingById(booking.rows[0].id, client);
      
      return responseFormatter.success(res, completeBooking, 'Class booked successfully', 201);
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  },
  
  // Get user bookings
  getMyBookings: async (req, res, next) => {
    try {
      const user_id = req.user.id;
      const { status, type, upcoming } = req.query;
      
      let query = `
        SELECT b.*, 
               CASE 
                 WHEN b.booking_type = 'pt_session' THEN ps.start_time
                 WHEN b.booking_type = 'class' THEN c.start_time
               END as start_time,
               CASE 
                 WHEN b.booking_type = 'pt_session' THEN ps.end_time
                 WHEN b.booking_type = 'class' THEN c.end_time
               END as end_time,
               CASE 
                 WHEN b.booking_type = 'pt_session' THEN u.name
                 WHEN b.booking_type = 'class' THEN ct.name
               END as session_name,
               CASE 
                 WHEN b.booking_type = 'pt_session' THEN trainer_u.name
                 WHEN b.booking_type = 'class' THEN class_trainer_u.name
               END as trainer_name
        FROM bookings b
        LEFT JOIN pt_sessions ps ON b.booking_type = 'pt_session' AND b.bookable_id = ps.id
        LEFT JOIN trainers t ON ps.trainer_id = t.id
        LEFT JOIN users trainer_u ON t.user_id = trainer_u.id
        LEFT JOIN users u ON t.user_id = u.id
        LEFT JOIN classes c ON b.booking_type = 'class' AND b.bookable_id = c.id
        LEFT JOIN class_types ct ON c.class_type_id = ct.id
        LEFT JOIN trainers class_t ON c.trainer_id = class_t.id
        LEFT JOIN users class_trainer_u ON class_t.user_id = class_trainer_u.id
        WHERE b.user_id = $1
      `;
      
      const params = [user_id];
      let paramIndex = 2;
      
      if (status) {
        query += ` AND b.status = $${paramIndex}`;
        params.push(status);
        paramIndex++;
      }
      
      if (type) {
        query += ` AND b.booking_type = $${paramIndex}`;
        params.push(type);
        paramIndex++;
      }
      
      if (upcoming === 'true') {
        query += ` AND (
          (b.booking_type = 'pt_session' AND ps.start_time >= NOW()) OR
          (b.booking_type = 'class' AND c.start_time >= NOW())
        )`;
      }
      
      query += ` ORDER BY b.booked_at DESC`;
      
      const result = await pool.query(query, params);
      
      return responseFormatter.success(res, result.rows);
    } catch (error) {
      next(error);
    }
  },
  
  // Cancel booking
  cancel: async (req, res, next) => {
    const client = await pool.connect();
    try {
      const { id } = req.params;
      const user_id = req.user.id;
      
      await client.query('BEGIN');
      
      // Get booking
      const booking = await client.query(
        'SELECT * FROM bookings WHERE id = $1 AND user_id = $2',
        [id, user_id]
      );
      
      if (booking.rows.length === 0) {
        return responseFormatter.notFound(res, 'Booking not found');
      }
      
      const bookingData = booking.rows[0];
      
      if (bookingData.status !== BOOKING_STATUS.BOOKED) {
        return responseFormatter.error(res, 'Only booked sessions can be cancelled', 'INVALID_STATUS', 400);
      }
      
      // Update booking status
      await client.query(
        'UPDATE bookings SET status = $1, cancelled_at = NOW() WHERE id = $2',
        [BOOKING_STATUS.CANCELLED, id]
      );
      
      // Refund based on type
      if (bookingData.booking_type === BOOKING_TYPES.PT_SESSION) {
        // Update PT session
        await client.query(
          'UPDATE pt_sessions SET status = $1 WHERE id = $2',
          ['available', bookingData.bookable_id]
        );
        
        // Refund PT package session
        if (bookingData.package_id) {
          await client.query(
            `UPDATE pt_packages 
             SET used_sessions = used_sessions - 1,
                 remaining_sessions = remaining_sessions + 1
             WHERE id = $1`,
            [bookingData.package_id]
          );
        }
      } else if (bookingData.booking_type === BOOKING_TYPES.CLASS) {
        // Update class participants
        await client.query(
          'UPDATE classes SET current_participants = current_participants - 1 WHERE id = $1',
          [bookingData.bookable_id]
        );
        
        // Refund class package session
        if (bookingData.package_id) {
          await client.query(
            `UPDATE class_packages 
             SET used_sessions = used_sessions - 1,
                 remaining_sessions = remaining_sessions + 1
             WHERE id = $1`,
            [bookingData.package_id]
          );
        }
      }
      
      await client.query('COMMIT');
      
      return responseFormatter.success(res, null, 'Booking cancelled successfully');
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  },
};

// Helper function
async function getBookingById(bookingId, client = pool) {
  const result = await client.query(
    `SELECT b.*, 
            u.name as user_name,
            CASE 
              WHEN b.booking_type = 'pt_session' THEN ps.start_time
              WHEN b.booking_type = 'class' THEN c.start_time
            END as start_time,
            CASE 
              WHEN b.booking_type = 'pt_session' THEN trainer_u.name
              WHEN b.booking_type = 'class' THEN ct.name
            END as session_name
     FROM bookings b
     JOIN users u ON b.user_id = u.id
     LEFT JOIN pt_sessions ps ON b.booking_type = 'pt_session' AND b.bookable_id = ps.id
     LEFT JOIN trainers t ON ps.trainer_id = t.id
     LEFT JOIN users trainer_u ON t.user_id = trainer_u.id
     LEFT JOIN classes c ON b.booking_type = 'class' AND b.bookable_id = c.id
     LEFT JOIN class_types ct ON c.class_type_id = ct.id
     WHERE b.id = $1`,
    [bookingId]
  );
  
  return result.rows[0];
}

module.exports = bookingController;
