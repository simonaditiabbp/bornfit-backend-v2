/**
 * Seed Membership Plans and Related Data Only
 * Run this to add missing tiers, plans, class types, etc.
 * Run: node database/seed-plans.js
 */

const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD
});

async function seedPlans() {
  const client = await pool.connect();
  
  try {
    console.log('🌱 Starting seeding for plans and products...');
    
    await client.query('BEGIN');

    // 1. Insert Membership Tiers (if not exists)
    console.log('🏆 Inserting membership tiers...');
    await client.query(`
      INSERT INTO membership_tiers (name, level, description) VALUES
      ('Silver', 1, 'Basic membership tier with essential gym access'),
      ('Gold', 2, 'Premium tier with additional class benefits'),
      ('Platinum', 3, 'Elite tier with all-inclusive benefits')
      ON CONFLICT (name) DO NOTHING
    `);

    // 2. Insert Membership Plans (if not exists)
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
      ON CONFLICT (name) DO NOTHING
    `);

    // 3. Insert Class Types (if not exists)
    console.log('🏃 Inserting class types...');
    await client.query(`
      INSERT INTO class_types (name, description, duration_minutes, is_free_for_all) VALUES
      ('Yoga', 'Relaxing yoga sessions for flexibility and mindfulness', 60, true),
      ('Zumba', 'High-energy dance fitness workout', 60, false),
      ('Spinning', 'Indoor cycling class for cardio fitness', 45, false),
      ('Pilates', 'Core strengthening and flexibility training', 60, false),
      ('HIIT', 'High-Intensity Interval Training', 45, false),
      ('Body Pump', 'Barbell workout for full body strength', 60, false)
      ON CONFLICT (name) DO NOTHING
    `);

    // 4. Insert Class Plans (if not exists)
    console.log('🎟️ Inserting class plans...');
    await client.query(`
      INSERT INTO class_plans (name, sessions, price, validity_days, description) VALUES
      ('Class 5 Sessions', 5, 500000, 30, 'Package of 5 class sessions valid for 30 days'),
      ('Class 10 Sessions', 10, 900000, 60, 'Package of 10 class sessions valid for 60 days'),
      ('Class 20 Sessions', 20, 1600000, 90, 'Package of 20 class sessions valid for 90 days'),
      ('Class Unlimited Monthly', 999, 1500000, 30, 'Unlimited class access for 30 days')
      ON CONFLICT (name) DO NOTHING
    `);

    // 5. Insert PT Plans (if not exists)
    console.log('💪 Inserting PT plans...');
    await client.query(`
      INSERT INTO pt_plans (name, sessions, price, validity_days, description) VALUES
      ('PT Single Session', 1, 300000, 7, 'Single personal training session'),
      ('PT 5 Sessions', 5, 1400000, 30, 'Package of 5 PT sessions'),
      ('PT 10 Sessions', 10, 2600000, 60, 'Package of 10 PT sessions'),
      ('PT 20 Sessions', 20, 4800000, 90, 'Package of 20 PT sessions')
      ON CONFLICT (name) DO NOTHING
    `);

    // 6. Insert Product Categories (if not exists)
    console.log('📂 Inserting product categories...');
    await client.query(`
      INSERT INTO product_categories (name, description) VALUES
      ('Membership', 'Membership packages and plans'),
      ('PT Package', 'Personal training packages'),
      ('Class Package', 'Group class packages'),
      ('Merchandise', 'Gym merchandise and apparel'),
      ('Supplement', 'Health and fitness supplements')
      ON CONFLICT (name) DO NOTHING
    `);

    // 7. Insert Products (if not exists)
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
      ON CONFLICT (sku) DO NOTHING
    `);

    // 8. Insert Payment Methods (if not exists)
    console.log('💳 Inserting payment methods...');
    await client.query(`
      INSERT INTO payment_methods (name, description) VALUES
      ('Cash', 'Payment by cash'),
      ('Debit Card', 'Payment by debit card'),
      ('Credit Card', 'Payment by credit card'),
      ('Bank Transfer', 'Payment via bank transfer'),
      ('E-Wallet', 'Payment via digital wallet (GoPay, OVO, Dana)')
      ON CONFLICT (name) DO NOTHING
    `);

    // 9. Set Class Access for Membership Tiers
    console.log('🔑 Setting class access for membership tiers...');
    
    // Get actual plan IDs after insert
    const plans = await client.query('SELECT id, name FROM membership_plans ORDER BY id');
    const classTypes = await client.query('SELECT id, name FROM class_types ORDER BY id');
    
    if (plans.rows.length < 12 || classTypes.rows.length < 6) {
      console.log(`⚠️  Warning: Not enough plans (${plans.rows.length}/12) or class types (${classTypes.rows.length}/6)`);
      console.log('   Skipping class access setup. Run this after creating plans manually.');
    } else {
      // First, clear existing access to avoid duplicates
      await client.query('DELETE FROM membership_class_access');
      
      // Map plans by tier
      const silverPlans = plans.rows.filter(p => p.name.startsWith('Silver')).map(p => p.id);
      const goldPlans = plans.rows.filter(p => p.name.startsWith('Gold')).map(p => p.id);
      const platinumPlans = plans.rows.filter(p => p.name.startsWith('Platinum')).map(p => p.id);
      
      const yogaId = classTypes.rows.find(c => c.name === 'Yoga')?.id;
      const zumbaId = classTypes.rows.find(c => c.name === 'Zumba')?.id;
      const allClassIds = classTypes.rows.map(c => c.id);
      
      const accessRecords = [];
      
      // Silver: Only Yoga
      silverPlans.forEach(planId => {
        if (yogaId) accessRecords.push(`(${planId}, ${yogaId}, true)`);
      });
      
      // Gold: Yoga + Zumba
      goldPlans.forEach(planId => {
        if (yogaId) accessRecords.push(`(${planId}, ${yogaId}, true)`);
        if (zumbaId) accessRecords.push(`(${planId}, ${zumbaId}, true)`);
      });
      
      // Platinum: All classes
      platinumPlans.forEach(planId => {
        allClassIds.forEach(classId => {
          accessRecords.push(`(${planId}, ${classId}, true)`);
        });
      });
      
      if (accessRecords.length > 0) {
        await client.query(`
          INSERT INTO membership_class_access (membership_plan_id, class_type_id, is_free) 
          VALUES ${accessRecords.join(', ')}
        `);
        console.log(`   ✓ Created ${accessRecords.length} class access records`);
      }
    }

    await client.query('COMMIT');
    console.log('✅ Plans seeding completed successfully!');
    
    console.log('\n📊 Summary:');
    const tierCount = await client.query('SELECT COUNT(*) FROM membership_tiers');
    const planCount = await client.query('SELECT COUNT(*) FROM membership_plans');
    const classTypeCount = await client.query('SELECT COUNT(*) FROM class_types');
    const classPlanCount = await client.query('SELECT COUNT(*) FROM class_plans');
    const ptPlanCount = await client.query('SELECT COUNT(*) FROM pt_plans');
    const categoryCount = await client.query('SELECT COUNT(*) FROM product_categories');
    const productCount = await client.query('SELECT COUNT(*) FROM products');
    const paymentCount = await client.query('SELECT COUNT(*) FROM payment_methods');
    
    console.log(`✓ Membership Tiers: ${tierCount.rows[0].count}`);
    console.log(`✓ Membership Plans: ${planCount.rows[0].count}`);
    console.log(`✓ Class Types: ${classTypeCount.rows[0].count}`);
    console.log(`✓ Class Plans: ${classPlanCount.rows[0].count}`);
    console.log(`✓ PT Plans: ${ptPlanCount.rows[0].count}`);
    console.log(`✓ Product Categories: ${categoryCount.rows[0].count}`);
    console.log(`✓ Products: ${productCount.rows[0].count}`);
    console.log(`✓ Payment Methods: ${paymentCount.rows[0].count}`);
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Seeding failed:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

seedPlans().catch(err => {
  console.error(err);
  process.exit(1);
});
