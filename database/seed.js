/**
 * Database Seeder
 * Populate database with sample data for testing
 * Run: node database/seed.js
 */

const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD
});

async function seed() {
  const client = await pool.connect();
  
  try {
    console.log('🌱 Starting database seeding...');
    
    await client.query('BEGIN');

    // Hash password for all users
    const hashedPassword = await bcrypt.hash('password123', 10);

    // 1. Insert Admin & Staff
    console.log('📝 Inserting admin and staff...');
    await client.query(`
      INSERT INTO users (name, email, phone, password_hash, role, barcode) VALUES
      ('Admin Budi', 'admin@bornfit.com', '081234567890', $1, 'admin', 'ADMIN001'),
      ('Staff Siti', 'siti@bornfit.com', '081234567891', $1, 'staff', 'STAFF001'),
      ('Staff Andi', 'andi@bornfit.com', '081234567892', $1, 'staff', 'STAFF002')
    `, [hashedPassword]);

    // 2. Insert Trainers
    console.log('🏋️ Inserting trainers...');
    await client.query(`
      INSERT INTO users (name, email, phone, password_hash, role, barcode) VALUES
      ('Trainer Raka', 'raka@bornfit.com', '081234567893', $1, 'trainer', 'TRAIN001'),
      ('Trainer Dina', 'dina@bornfit.com', '081234567894', $1, 'trainer', 'TRAIN002'),
      ('Trainer Bayu', 'bayu@bornfit.com', '081234567895', $1, 'trainer', 'TRAIN003')
    `, [hashedPassword]);

    await client.query(`
      INSERT INTO trainers (user_id, specialization, bio, hourly_rate) VALUES
      (4, 'Strength Training & HIIT', 'Certified personal trainer with 8 years experience', 250000),
      (5, 'Yoga & Pilates', 'Yoga instructor certified from India', 250000),
      (6, 'Boxing & Cardio', 'Former professional boxer', 250000)
    `);

    // 3. Insert Members
    console.log('👥 Inserting members...');
    await client.query(`
      INSERT INTO users (name, email, phone, password_hash, role, barcode) VALUES
      ('John Doe', 'john.doe@gmail.com', '081111111111', $1, 'member', 'MEM001'),
      ('Jane Smith', 'jane.smith@gmail.com', '081222222222', $1, 'member', 'MEM002'),
      ('Ahmad Wijaya', 'ahmad.w@gmail.com', '081333333333', $1, 'member', 'MEM003'),
      ('Sarah Johnson', 'sarah.j@gmail.com', '081444444444', $1, 'member', 'MEM004'),
      ('Budi Santoso', 'budi.s@gmail.com', '081555555555', $1, 'member', 'MEM005'),
      ('Lisa Wong', 'lisa.wong@gmail.com', '081666666666', $1, 'member', 'MEM006')
    `, [hashedPassword]);

    // 4. Insert Membership Tiers
    console.log('🏆 Inserting membership tiers...');
    await client.query(`
      INSERT INTO membership_tiers (name, level, description) VALUES
      ('Silver', 1, 'Basic membership tier with essential gym access'),
      ('Gold', 2, 'Premium tier with additional class benefits'),
      ('Platinum', 3, 'Elite tier with all-inclusive benefits')
    `);

    // 5. Insert Membership Plans
    console.log('📋 Inserting membership plans...');
    await client.query(`
      INSERT INTO membership_plans (tier_id, name, duration_months, price, freeze_days_allowed, description) VALUES
      -- Silver Plans
      (1, 'Silver 1 Month', 1, 500000, 0, 'Basic 1-month silver membership'),
      (1, 'Silver 3 Months', 3, 1350000, 3, 'Silver membership for 3 months with 3 freeze days'),
      (1, 'Silver 6 Months', 6, 2400000, 7, 'Silver membership for 6 months with 7 freeze days'),
      (1, 'Silver 12 Months', 12, 4200000, 14, 'Silver membership for 1 year with 14 freeze days'),
      -- Gold Plans
      (2, 'Gold 1 Month', 1, 800000, 0, 'Premium 1-month gold membership'),
      (2, 'Gold 3 Months', 3, 2100000, 5, 'Gold membership for 3 months with 5 freeze days'),
      (2, 'Gold 6 Months', 6, 3900000, 10, 'Gold membership for 6 months with 10 freeze days'),
      (2, 'Gold 12 Months', 12, 7200000, 21, 'Gold membership for 1 year with 21 freeze days'),
      -- Platinum Plans
      (3, 'Platinum 1 Month', 1, 1200000, 2, 'Elite 1-month platinum membership'),
      (3, 'Platinum 3 Months', 3, 3300000, 7, 'Platinum membership for 3 months with 7 freeze days'),
      (3, 'Platinum 6 Months', 6, 6000000, 15, 'Platinum membership for 6 months with 15 freeze days'),
      (3, 'Platinum 12 Months', 12, 10800000, 30, 'Platinum membership for 1 year with 30 freeze days')
    `);

    // 6. Insert Class Types
    console.log('🏃 Inserting class types...');
    await client.query(`
      INSERT INTO class_types (name, description, duration_minutes, is_free_for_all) VALUES
      ('Yoga', 'Relaxing yoga sessions for flexibility and mindfulness', 60, true),
      ('Zumba', 'High-energy dance fitness workout', 60, false),
      ('Spinning', 'Indoor cycling class for cardio fitness', 45, false),
      ('Pilates', 'Core strengthening and flexibility training', 60, false),
      ('HIIT', 'High-Intensity Interval Training', 45, false),
      ('Body Pump', 'Barbell workout for full body strength', 60, false)
    `);

    // 7. Insert Class Plans
    console.log('🎟️ Inserting class plans...');
    await client.query(`
      INSERT INTO class_plans (name, sessions, price, validity_days, description) VALUES
      ('Class 5 Sessions', 5, 500000, 30, 'Package of 5 class sessions valid for 30 days'),
      ('Class 10 Sessions', 10, 900000, 60, 'Package of 10 class sessions valid for 60 days'),
      ('Class 20 Sessions', 20, 1600000, 90, 'Package of 20 class sessions valid for 90 days'),
      ('Class Unlimited Monthly', 999, 1500000, 30, 'Unlimited class access for 30 days')
    `);

    // 8. Insert PT Plans
    console.log('💪 Inserting PT plans...');
    await client.query(`
      INSERT INTO pt_plans (name, sessions, price, validity_days, description) VALUES
      ('PT Single Session', 1, 300000, 7, 'Single personal training session'),
      ('PT 5 Sessions', 5, 1400000, 30, 'Package of 5 PT sessions'),
      ('PT 10 Sessions', 10, 2600000, 60, 'Package of 10 PT sessions'),
      ('PT 20 Sessions', 20, 4800000, 90, 'Package of 20 PT sessions')
    `);

    // 9. Insert Product Categories
    console.log('📂 Inserting product categories...');
    await client.query(`
      INSERT INTO product_categories (name, description) VALUES
      ('Membership', 'Membership packages and plans'),
      ('PT Package', 'Personal training packages'),
      ('Class Package', 'Group class packages'),
      ('Merchandise', 'Gym merchandise and apparel'),
      ('Supplement', 'Health and fitness supplements')
    `);

    // 10. Insert Products
    console.log('🛍️ Inserting products...');
    await client.query(`
      INSERT INTO products (category_id, name, description, price, cost, stock_quantity, min_stock_level, sku) VALUES
      -- Merchandise
      (4, 'Gym T-Shirt', 'Official gym branded t-shirt', 150000, 75000, 100, 20, 'MERCH-TSHIRT'),
      (4, 'Gym Shorts', 'Comfortable workout shorts', 200000, 100000, 80, 15, 'MERCH-SHORTS'),
      (4, 'Gym Towel', 'Microfiber gym towel', 75000, 35000, 150, 30, 'MERCH-TOWEL'),
      (4, 'Water Bottle', 'BPA-free sports water bottle', 100000, 50000, 120, 25, 'MERCH-BOTTLE'),
      -- Supplements
      (5, 'Whey Protein 1kg', 'Premium whey protein isolate', 500000, 300000, 50, 10, 'SUPP-WHEY1KG'),
      (5, 'BCAA Powder', 'Branch Chain Amino Acids supplement', 350000, 200000, 40, 8, 'SUPP-BCAA'),
      (5, 'Pre-Workout', 'Energy boost pre-workout formula', 300000, 180000, 35, 7, 'SUPP-PREWORK'),
      (5, 'Creatine Monohydrate', 'Pure creatine monohydrate powder', 250000, 150000, 45, 10, 'SUPP-CREATINE')
    `);

    // 11. Insert Payment Methods
    console.log('💳 Inserting payment methods...');
    await client.query(`
      INSERT INTO payment_methods (name, description) VALUES
      ('Cash', 'Payment by cash'),
      ('Debit Card', 'Payment by debit card'),
      ('Credit Card', 'Payment by credit card'),
      ('Bank Transfer', 'Payment via bank transfer'),
      ('E-Wallet', 'Payment via digital wallet (GoPay, OVO, Dana)')
    `);

    // 12. Set Class Access for Membership Tiers
    console.log('🔑 Setting class access for membership tiers...');
    await client.query(`
      INSERT INTO membership_class_access (plan_id, class_type_id, is_free) VALUES
      -- Silver tier: Only Yoga (free for all)
      (1, 1, true), (2, 1, true), (3, 1, true), (4, 1, true),
      -- Gold tier: Yoga + Zumba
      (5, 1, true), (5, 2, true),
      (6, 1, true), (6, 2, true),
      (7, 1, true), (7, 2, true),
      (8, 1, true), (8, 2, true),
      -- Platinum tier: ALL classes
      (9, 1, true), (9, 2, true), (9, 3, true), (9, 4, true), (9, 5, true), (9, 6, true),
      (10, 1, true), (10, 2, true), (10, 3, true), (10, 4, true), (10, 5, true), (10, 6, true),
      (11, 1, true), (11, 2, true), (11, 3, true), (11, 4, true), (11, 5, true), (11, 6, true),
      (12, 1, true), (12, 2, true), (12, 3, true), (12, 4, true), (12, 5, true), (12, 6, true)
    `);

    // 13. Create sample class schedule
    console.log('📅 Creating class schedule...');
    await client.query(`
      INSERT INTO classes (class_type_id, trainer_id, start_time, end_time, max_participants, status) VALUES
      -- Monday
      (1, 2, '2025-11-25 06:00:00', '2025-11-25 07:00:00', 20, 'scheduled'),
      (2, 1, '2025-11-25 18:00:00', '2025-11-25 19:00:00', 25, 'scheduled'),
      (5, 1, '2025-11-25 19:30:00', '2025-11-25 20:15:00', 20, 'scheduled'),
      -- Tuesday
      (3, 3, '2025-11-26 06:30:00', '2025-11-26 07:15:00', 15, 'scheduled'),
      (4, 2, '2025-11-26 18:00:00', '2025-11-26 19:00:00', 15, 'scheduled'),
      -- Wednesday
      (1, 2, '2025-11-27 06:00:00', '2025-11-27 07:00:00', 20, 'scheduled'),
      (6, 3, '2025-11-27 18:00:00', '2025-11-27 19:00:00', 12, 'scheduled')
    `);

    // 14. Create PT sessions
    console.log('💪 Creating PT sessions...');
    await client.query(`
      INSERT INTO pt_sessions (trainer_id, start_time, end_time, status) VALUES
      -- Trainer Raka
      (1, '2025-11-25 08:00:00', '2025-11-25 09:00:00', 'available'),
      (1, '2025-11-25 09:00:00', '2025-11-25 10:00:00', 'available'),
      (1, '2025-11-25 16:00:00', '2025-11-25 17:00:00', 'available'),
      -- Trainer Dina
      (2, '2025-11-26 08:00:00', '2025-11-26 09:00:00', 'available'),
      (2, '2025-11-26 16:00:00', '2025-11-26 17:00:00', 'available'),
      -- Trainer Bayu
      (3, '2025-11-27 08:00:00', '2025-11-27 09:00:00', 'available'),
      (3, '2025-11-27 16:00:00', '2025-11-27 17:00:00', 'available')
    `);

    await client.query('COMMIT');
    console.log('✅ Database seeding completed successfully!');
    
    console.log('\n📋 Sample Credentials:');
    console.log('Admin: admin@bornfit.com / password123');
    console.log('Staff: siti@bornfit.com / password123');
    console.log('Trainer: raka@bornfit.com / password123');
    console.log('Member: john.doe@gmail.com / password123');
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Seeding failed:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch(err => {
  console.error(err);
  process.exit(1);
});
