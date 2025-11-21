// Auth service
const pool = require('../config/database');
const helpers = require('../utils/helpers');

const authService = {
  /**
   * Find user by email
   */
  findUserByEmail: async (email) => {
    const result = await pool.query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );
    return result.rows[0] || null;
  },
  
  /**
   * Find user by ID
   */
  findUserById: async (userId) => {
    const result = await pool.query(
      'SELECT id, name, email, phone, role, barcode, profile_picture, is_active FROM users WHERE id = $1',
      [userId]
    );
    return result.rows[0] || null;
  },
  
  /**
   * Create new user
   */
  createUser: async (userData) => {
    const { name, email, phone, password, role, barcode, address, dateOfBirth, gender } = userData;
    
    const passwordHash = await helpers.hashPassword(password);
    
    const result = await pool.query(
      `INSERT INTO users (name, email, phone, password_hash, role, barcode, address, date_of_birth, gender)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id, name, email, phone, role, barcode, created_at`,
      [name, email, phone, passwordHash, role, barcode, address, dateOfBirth, gender]
    );
    
    return result.rows[0];
  },
  
  /**
   * Verify user credentials
   */
  verifyCredentials: async (email, password) => {
    const user = await authService.findUserByEmail(email);
    
    if (!user) {
      return null;
    }
    
    const isValidPassword = await helpers.comparePassword(password, user.password_hash);
    
    if (!isValidPassword) {
      return null;
    }
    
    // Remove password from user object
    delete user.password_hash;
    
    return user;
  },
  
  /**
   * Update user password
   */
  updatePassword: async (userId, newPassword) => {
    const passwordHash = await helpers.hashPassword(newPassword);
    
    await pool.query(
      'UPDATE users SET password_hash = $1 WHERE id = $2',
      [passwordHash, userId]
    );
    
    return true;
  },
  
  /**
   * Get user with active membership
   */
  getUserWithMembership: async (userId) => {
    const result = await pool.query(
      `SELECT 
        u.id, u.name, u.email, u.phone, u.role, u.barcode, u.profile_picture,
        m.id as membership_id, m.start_date, m.end_date, m.expiry_date, m.status as membership_status,
        mp.name as plan_name, mt.name as tier_name
       FROM users u
       LEFT JOIN memberships m ON u.id = m.user_id AND m.status = 'active'
       LEFT JOIN membership_plans mp ON m.plan_id = mp.id
       LEFT JOIN membership_tiers mt ON mp.tier_id = mt.id
       WHERE u.id = $1
       ORDER BY m.created_at DESC
       LIMIT 1`,
      [userId]
    );
    
    return result.rows[0] || null;
  },
  
  /**
   * Check if user has active membership
   */
  hasActiveMembership: async (userId) => {
    const result = await pool.query(
      `SELECT id FROM memberships 
       WHERE user_id = $1 AND status = 'active' AND expiry_date >= CURRENT_DATE`,
      [userId]
    );
    
    return result.rows.length > 0;
  },
  
  /**
   * Deactivate user account
   */
  deactivateUser: async (userId) => {
    await pool.query(
      'UPDATE users SET is_active = false WHERE id = $1',
      [userId]
    );
    
    return true;
  },
  
  /**
   * Activate user account
   */
  activateUser: async (userId) => {
    await pool.query(
      'UPDATE users SET is_active = true WHERE id = $1',
      [userId]
    );
    
    return true;
  }
};

module.exports = authService;
