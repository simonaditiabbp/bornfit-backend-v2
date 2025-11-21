/**
 * Scheduler for Automated Tasks
 * Auto-update expired memberships, packages, and frozen memberships
 */

const pool = require('../config/database');

/**
 * Update expired memberships
 * Run daily to check and update membership status
 */
async function updateExpiredMemberships() {
  try {
    const result = await pool.query(`
      UPDATE memberships
      SET status = 'expired'
      WHERE status = 'active'
        AND expiry_date < CURRENT_DATE
      RETURNING id
    `);

    console.log(`✅ Updated ${result.rowCount} expired memberships`);
    return result.rowCount;
  } catch (error) {
    console.error('❌ Error updating expired memberships:', error);
    throw error;
  }
}

/**
 * Update expired PT packages
 */
async function updateExpiredPTPackages() {
  try {
    const result = await pool.query(`
      UPDATE pt_packages
      SET status = 'expired'
      WHERE status = 'active'
        AND expiry_date < CURRENT_DATE
      RETURNING id
    `);

    console.log(`✅ Updated ${result.rowCount} expired PT packages`);
    return result.rowCount;
  } catch (error) {
    console.error('❌ Error updating expired PT packages:', error);
    throw error;
  }
}

/**
 * Update expired class packages
 */
async function updateExpiredClassPackages() {
  try {
    const result = await pool.query(`
      UPDATE class_packages
      SET status = 'expired'
      WHERE status = 'active'
        AND expiry_date < CURRENT_DATE
      RETURNING id
    `);

    console.log(`✅ Updated ${result.rowCount} expired class packages`);
    return result.rowCount;
  } catch (error) {
    console.error('❌ Error updating expired class packages:', error);
    throw error;
  }
}

/**
 * Unfreeze memberships that have passed their freeze end date
 */
async function unfreezeMemberships() {
  try {
    const result = await pool.query(`
      UPDATE memberships
      SET status = 'active'
      WHERE status = 'frozen'
        AND id IN (
          SELECT membership_id
          FROM membership_freezes
          WHERE freeze_end < CURRENT_DATE
        )
      RETURNING id
    `);

    console.log(`✅ Unfroze ${result.rowCount} memberships`);
    return result.rowCount;
  } catch (error) {
    console.error('❌ Error unfreezing memberships:', error);
    throw error;
  }
}

/**
 * Mark PT packages as exhausted if all sessions are used
 */
async function markExhaustedPTPackages() {
  try {
    const result = await pool.query(`
      UPDATE pt_packages
      SET status = 'exhausted'
      WHERE status = 'active'
        AND remaining_sessions = 0
      RETURNING id
    `);

    console.log(`✅ Marked ${result.rowCount} PT packages as exhausted`);
    return result.rowCount;
  } catch (error) {
    console.error('❌ Error marking exhausted PT packages:', error);
    throw error;
  }
}

/**
 * Mark class packages as exhausted if all sessions are used
 */
async function markExhaustedClassPackages() {
  try {
    const result = await pool.query(`
      UPDATE class_packages
      SET status = 'exhausted'
      WHERE status = 'active'
        AND remaining_sessions = 0
      RETURNING id
    `);

    console.log(`✅ Marked ${result.rowCount} class packages as exhausted`);
    return result.rowCount;
  } catch (error) {
    console.error('❌ Error marking exhausted class packages:', error);
    throw error;
  }
}

/**
 * Send expiry notifications (7 days before)
 * This would integrate with email service
 */
async function sendExpiryNotifications() {
  try {
    const result = await pool.query(`
      SELECT 
        u.name,
        u.email,
        mp.name as plan,
        m.expiry_date
      FROM memberships m
      JOIN users u ON m.user_id = u.id
      JOIN membership_plans mp ON m.plan_id = mp.id
      WHERE m.status = 'active'
        AND m.expiry_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '7 days'
    `);

    console.log(`📧 Found ${result.rowCount} memberships expiring soon`);
    // TODO: Send email notifications
    // result.rows.forEach(row => sendEmail(row.email, row.name, row.expiry_date));
    
    return result.rowCount;
  } catch (error) {
    console.error('❌ Error getting expiry notifications:', error);
    throw error;
  }
}

/**
 * Run all scheduled tasks
 */
async function runScheduler() {
  console.log('🕐 Starting scheduler at:', new Date().toISOString());
  
  try {
    await updateExpiredMemberships();
    await updateExpiredPTPackages();
    await updateExpiredClassPackages();
    await unfreezeMemberships();
    await markExhaustedPTPackages();
    await markExhaustedClassPackages();
    await sendExpiryNotifications();
    
    console.log('✅ Scheduler completed successfully\n');
  } catch (error) {
    console.error('❌ Scheduler failed:', error);
  }
}

// If run directly
if (require.main === module) {
  runScheduler()
    .then(() => {
      console.log('Done!');
      process.exit(0);
    })
    .catch(err => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = {
  runScheduler,
  updateExpiredMemberships,
  updateExpiredPTPackages,
  updateExpiredClassPackages,
  unfreezeMemberships,
  markExhaustedPTPackages,
  markExhaustedClassPackages,
  sendExpiryNotifications
};
