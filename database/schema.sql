-- =====================================================
-- GYM MASTER MANAGEMENT SYSTEM - DATABASE SCHEMA
-- PostgreSQL Database
-- =====================================================

-- Drop tables if exists (in correct order)
DROP TABLE IF EXISTS order_items CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS payment_methods CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS product_categories CASCADE;
DROP TABLE IF EXISTS checkins CASCADE;
DROP TABLE IF EXISTS bookings CASCADE;
DROP TABLE IF EXISTS classes CASCADE;
DROP TABLE IF EXISTS class_package_sessions CASCADE;
DROP TABLE IF EXISTS class_packages CASCADE;
DROP TABLE IF EXISTS class_plans CASCADE;
DROP TABLE IF EXISTS class_types CASCADE;
DROP TABLE IF EXISTS pt_sessions CASCADE;
DROP TABLE IF EXISTS pt_package_sessions CASCADE;
DROP TABLE IF EXISTS pt_packages CASCADE;
DROP TABLE IF EXISTS pt_plans CASCADE;
DROP TABLE IF EXISTS membership_class_access CASCADE;
DROP TABLE IF EXISTS membership_transfers CASCADE;
DROP TABLE IF EXISTS membership_freezes CASCADE;
DROP TABLE IF EXISTS memberships CASCADE;
DROP TABLE IF EXISTS membership_plans CASCADE;
DROP TABLE IF EXISTS membership_tiers CASCADE;
DROP TABLE IF EXISTS trainers CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- =====================================================
-- USERS & AUTHENTICATION
-- =====================================================

CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  phone VARCHAR(20),
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'staff', 'trainer', 'member')),
  barcode VARCHAR(50) UNIQUE,
  profile_picture VARCHAR(255),
  address TEXT,
  date_of_birth DATE,
  gender VARCHAR(10) CHECK (gender IN ('male', 'female', 'other')),
  emergency_contact VARCHAR(255),
  emergency_phone VARCHAR(20),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_barcode ON users(barcode);
CREATE INDEX idx_users_role ON users(role);

-- =====================================================
-- TRAINERS
-- =====================================================

CREATE TABLE trainers (
  id SERIAL PRIMARY KEY,
  user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  specialization TEXT,
  bio TEXT,
  hourly_rate DECIMAL(10,2),
  is_available BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================
-- MEMBERSHIP SYSTEM
-- =====================================================

CREATE TABLE membership_tiers (
  id SERIAL PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  level INTEGER NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE membership_plans (
  id SERIAL PRIMARY KEY,
  tier_id INTEGER NOT NULL REFERENCES membership_tiers(id),
  name VARCHAR(100) NOT NULL UNIQUE,
  duration_months INTEGER NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  freeze_days_allowed INTEGER DEFAULT 0,
  description TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE memberships (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_id INTEGER NOT NULL REFERENCES membership_plans(id),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  expiry_date DATE NOT NULL,
  freeze_days_used INTEGER DEFAULT 0,
  freeze_days_allowed INTEGER DEFAULT 0,
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'frozen', 'expired', 'cancelled', 'transferred')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_memberships_user ON memberships(user_id);
CREATE INDEX idx_memberships_status ON memberships(status);
CREATE INDEX idx_memberships_expiry ON memberships(expiry_date);

CREATE TABLE membership_freezes (
  id SERIAL PRIMARY KEY,
  membership_id INTEGER NOT NULL REFERENCES memberships(id) ON DELETE CASCADE,
  freeze_start DATE NOT NULL,
  freeze_end DATE NOT NULL,
  days_frozen INTEGER NOT NULL,
  reason TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE membership_transfers (
  id SERIAL PRIMARY KEY,
  membership_id INTEGER NOT NULL REFERENCES memberships(id),
  from_user_id INTEGER NOT NULL REFERENCES users(id),
  to_user_id INTEGER NOT NULL REFERENCES users(id),
  transfer_date DATE NOT NULL,
  reason TEXT,
  approved_by INTEGER REFERENCES users(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================
-- CLASS TYPES & ACCESS CONTROL
-- =====================================================

CREATE TABLE class_types (
  id SERIAL PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  description TEXT,
  duration_minutes INTEGER DEFAULT 60,
  is_free_for_all BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE membership_class_access (
  id SERIAL PRIMARY KEY,
  membership_plan_id INTEGER NOT NULL REFERENCES membership_plans(id) ON DELETE CASCADE,
  class_type_id INTEGER NOT NULL REFERENCES class_types(id) ON DELETE CASCADE,
  is_free BOOLEAN DEFAULT FALSE,
  UNIQUE(membership_plan_id, class_type_id)
);

-- =====================================================
-- PT (PERSONAL TRAINING) SYSTEM
-- =====================================================

CREATE TABLE pt_plans (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  sessions INTEGER NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  validity_days INTEGER NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE pt_packages (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_id INTEGER NOT NULL REFERENCES pt_plans(id),
  total_sessions INTEGER NOT NULL,
  used_sessions INTEGER DEFAULT 0,
  remaining_sessions INTEGER NOT NULL,
  purchase_date DATE NOT NULL,
  expiry_date DATE NOT NULL,
  status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'exhausted', 'expired')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_pt_packages_user ON pt_packages(user_id);
CREATE INDEX idx_pt_packages_status ON pt_packages(status);

CREATE TABLE pt_package_sessions (
  id SERIAL PRIMARY KEY,
  package_id INTEGER NOT NULL REFERENCES pt_packages(id) ON DELETE CASCADE,
  booking_id INTEGER,
  used_date DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE pt_sessions (
  id SERIAL PRIMARY KEY,
  trainer_id INTEGER NOT NULL REFERENCES trainers(id),
  start_time TIMESTAMP NOT NULL,
  end_time TIMESTAMP NOT NULL,
  status VARCHAR(20) DEFAULT 'available' CHECK (status IN ('available', 'booked', 'completed', 'cancelled')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_pt_sessions_trainer ON pt_sessions(trainer_id);
CREATE INDEX idx_pt_sessions_time ON pt_sessions(start_time);

-- =====================================================
-- CLASS PACKAGES & SCHEDULING
-- =====================================================

CREATE TABLE class_plans (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  sessions INTEGER NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  validity_days INTEGER NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE class_packages (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_id INTEGER NOT NULL REFERENCES class_plans(id),
  total_sessions INTEGER NOT NULL,
  used_sessions INTEGER DEFAULT 0,
  remaining_sessions INTEGER NOT NULL,
  purchase_date DATE NOT NULL,
  expiry_date DATE NOT NULL,
  status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'exhausted', 'expired')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_class_packages_user ON class_packages(user_id);
CREATE INDEX idx_class_packages_status ON class_packages(status);

CREATE TABLE class_package_sessions (
  id SERIAL PRIMARY KEY,
  package_id INTEGER NOT NULL REFERENCES class_packages(id) ON DELETE CASCADE,
  booking_id INTEGER,
  used_date DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE classes (
  id SERIAL PRIMARY KEY,
  class_type_id INTEGER NOT NULL REFERENCES class_types(id),
  trainer_id INTEGER NOT NULL REFERENCES trainers(id),
  start_time TIMESTAMP NOT NULL,
  end_time TIMESTAMP NOT NULL,
  max_participants INTEGER DEFAULT 20,
  current_participants INTEGER DEFAULT 0,
  status VARCHAR(20) DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'ongoing', 'completed', 'cancelled')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_classes_type ON classes(class_type_id);
CREATE INDEX idx_classes_trainer ON classes(trainer_id);
CREATE INDEX idx_classes_time ON classes(start_time);

-- =====================================================
-- BOOKING SYSTEM
-- =====================================================

CREATE TABLE bookings (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  booking_type VARCHAR(20) NOT NULL CHECK (booking_type IN ('pt_session', 'class')),
  bookable_id INTEGER NOT NULL,
  package_id INTEGER,
  status VARCHAR(20) DEFAULT 'booked' CHECK (status IN ('booked', 'completed', 'cancelled', 'no_show')),
  booked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  cancelled_at TIMESTAMP,
  cancellation_reason TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_bookings_user ON bookings(user_id);
CREATE INDEX idx_bookings_type ON bookings(booking_type, bookable_id);

-- =====================================================
-- CHECK-IN SYSTEM
-- =====================================================

CREATE TABLE checkins (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  checkin_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  checkout_time TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_checkins_user ON checkins(user_id);
CREATE INDEX idx_checkins_time ON checkins(checkin_time);

-- =====================================================
-- PRODUCTS & INVENTORY
-- =====================================================

CREATE TABLE product_categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE products (
  id SERIAL PRIMARY KEY,
  category_id INTEGER REFERENCES product_categories(id),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  cost DECIMAL(10,2),
  stock_quantity INTEGER DEFAULT 0,
  min_stock_level INTEGER DEFAULT 0,
  sku VARCHAR(100) UNIQUE,
  image_url VARCHAR(255),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_sku ON products(sku);

-- =====================================================
-- ORDERS & PAYMENTS
-- =====================================================

CREATE TABLE payment_methods (
  id SERIAL PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  description TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE orders (
  id SERIAL PRIMARY KEY,
  order_number VARCHAR(50) UNIQUE NOT NULL,
  customer_id INTEGER NOT NULL REFERENCES users(id),
  staff_id INTEGER REFERENCES users(id),
  subtotal DECIMAL(10,2) NOT NULL DEFAULT 0,
  tax DECIMAL(10,2) DEFAULT 0,
  discount DECIMAL(10,2) DEFAULT 0,
  total DECIMAL(10,2) NOT NULL,
  payment_method_id INTEGER REFERENCES payment_methods(id),
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'cancelled', 'refunded')),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_orders_customer ON orders(customer_id);
CREATE INDEX idx_orders_number ON orders(order_number);
CREATE INDEX idx_orders_status ON orders(status);

CREATE TABLE order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id),
  quantity INTEGER NOT NULL DEFAULT 1,
  unit_price DECIMAL(10,2) NOT NULL,
  subtotal DECIMAL(10,2) NOT NULL,
  discount DECIMAL(10,2) DEFAULT 0,
  total DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_order_items_order ON order_items(order_id);

-- =====================================================
-- INITIAL DATA SEEDING
-- =====================================================

-- Insert Membership Tiers
INSERT INTO membership_tiers (name, level, description) VALUES
('Silver', 1, 'Basic gym access with limited class access'),
('Gold', 2, 'Enhanced access with more class options'),
('Platinum', 3, 'Premium access with all classes included');

-- Insert Membership Plans
INSERT INTO membership_plans (tier_id, name, duration_months, price, freeze_days_allowed, description) VALUES
-- Silver Plans
(1, 'Silver 1 Month', 1, 400000, 0, 'Basic 1 month membership'),
(1, 'Silver 6 Months', 6, 2200000, 14, 'Basic 6 months membership with 14 days freeze'),
(1, 'Silver 12 Months', 12, 4000000, 21, 'Basic 12 months membership with 21 days freeze'),
-- Gold Plans
(2, 'Gold 3 Months', 3, 1800000, 7, 'Gold 3 months with Zumba access'),
(2, 'Gold 6 Months', 6, 3400000, 14, 'Gold 6 months with Zumba access'),
(2, 'Gold 12 Months', 12, 6200000, 30, 'Gold 12 months with Zumba access'),
-- Platinum Plans
(3, 'Platinum 3 Months', 3, 2700000, 10, 'Premium 3 months with all classes'),
(3, 'Platinum 6 Months', 6, 4800000, 20, 'Premium 6 months with all classes'),
(3, 'Platinum 12 Months', 12, 9000000, 45, 'Premium 12 months with all classes');

-- Insert Class Types
INSERT INTO class_types (name, description, duration_minutes, is_free_for_all) VALUES
('Yoga', 'Relaxation and flexibility training', 60, TRUE),
('Zumba', 'Dance fitness workout', 60, FALSE),
('Spinning', 'Indoor cycling workout', 45, FALSE),
('Pilates', 'Core strength and flexibility', 60, FALSE),
('HIIT', 'High Intensity Interval Training', 45, FALSE),
('Boxing', 'Boxing and cardio workout', 60, FALSE);

-- Insert PT Plans
INSERT INTO pt_plans (name, sessions, price, validity_days, description) VALUES
('PT Single Session', 1, 250000, 0, 'Trial single PT session'),
('PT 5 Sessions', 5, 1100000, 30, 'Package of 5 PT sessions'),
('PT 10 Sessions', 10, 2000000, 60, 'Package of 10 PT sessions'),
('PT 20 Sessions', 20, 4200000, 120, 'Package of 20 PT sessions');

-- Insert Class Plans
INSERT INTO class_plans (name, sessions, price, validity_days, description) VALUES
('Class 5 Sessions', 5, 700000, 30, 'Package of 5 class sessions'),
('Class 10 Sessions', 10, 1350000, 60, 'Package of 10 class sessions'),
('Class 20 Sessions', 20, 2500000, 90, 'Package of 20 class sessions');

-- Insert Payment Methods
INSERT INTO payment_methods (name, description) VALUES
('Cash', 'Cash payment'),
('Debit Card', 'Debit card payment'),
('Credit Card', 'Credit card payment'),
('Bank Transfer', 'Bank transfer payment'),
('E-Wallet', 'Digital wallet payment');

-- Insert Product Categories
INSERT INTO product_categories (name, description) VALUES
('Membership', 'Membership plans'),
('PT Package', 'Personal training packages'),
('Class Package', 'Class packages'),
('Merchandise', 'Gym merchandise and equipment'),
('Supplements', 'Nutritional supplements');

-- Insert Products (Memberships as Products)
INSERT INTO products (category_id, name, description, price, sku, is_active) VALUES
-- Membership Products
(1, 'Silver 1 Month', 'Silver membership 1 month', 400000, 'MEM-SIL-1M', TRUE),
(1, 'Silver 6 Months', 'Silver membership 6 months', 2200000, 'MEM-SIL-6M', TRUE),
(1, 'Silver 12 Months', 'Silver membership 12 months', 4000000, 'MEM-SIL-12M', TRUE),
(1, 'Gold 3 Months', 'Gold membership 3 months', 1800000, 'MEM-GLD-3M', TRUE),
(1, 'Gold 6 Months', 'Gold membership 6 months', 3400000, 'MEM-GLD-6M', TRUE),
(1, 'Gold 12 Months', 'Gold membership 12 months', 6200000, 'MEM-GLD-12M', TRUE),
(1, 'Platinum 3 Months', 'Platinum membership 3 months', 2700000, 'MEM-PLT-3M', TRUE),
(1, 'Platinum 6 Months', 'Platinum membership 6 months', 4800000, 'MEM-PLT-6M', TRUE),
(1, 'Platinum 12 Months', 'Platinum membership 12 months', 9000000, 'MEM-PLT-12M', TRUE),
-- PT Products
(2, 'PT Single Session', 'Personal training single session', 250000, 'PT-1S', TRUE),
(2, 'PT 5 Sessions', 'Personal training 5 sessions', 1100000, 'PT-5S', TRUE),
(2, 'PT 10 Sessions', 'Personal training 10 sessions', 2000000, 'PT-10S', TRUE),
(2, 'PT 20 Sessions', 'Personal training 20 sessions', 4200000, 'PT-20S', TRUE),
-- Class Products
(3, 'Class 5 Sessions', 'Class package 5 sessions', 700000, 'CLS-5S', TRUE),
(3, 'Class 10 Sessions', 'Class package 10 sessions', 1350000, 'CLS-10S', TRUE),
(3, 'Class 20 Sessions', 'Class package 20 sessions', 2500000, 'CLS-20S', TRUE),
-- Merchandise
(4, 'Gym T-Shirt', 'Official gym t-shirt', 150000, 'MERCH-TSHIRT', TRUE),
(4, 'Gym Towel', 'Microfiber gym towel', 75000, 'MERCH-TOWEL', TRUE),
(4, 'Water Bottle', 'BornFit water bottle 1L', 100000, 'MERCH-BOTTLE', TRUE),
-- Supplements
(5, 'Protein Powder 1kg', 'Whey protein powder', 450000, 'SUPP-PROTEIN', TRUE),
(5, 'BCAA', 'Branch chain amino acids', 300000, 'SUPP-BCAA', TRUE);

-- Setup Class Access for Gold Membership (Zumba free)
INSERT INTO membership_class_access (membership_plan_id, class_type_id, is_free)
SELECT mp.id, 2, TRUE  -- Zumba (id=2) is free for Gold
FROM membership_plans mp
WHERE mp.tier_id = 2;  -- Gold tier

-- Setup Class Access for Platinum Membership (All classes free)
INSERT INTO membership_class_access (membership_plan_id, class_type_id, is_free)
SELECT mp.id, ct.id, TRUE
FROM membership_plans mp
CROSS JOIN class_types ct
WHERE mp.tier_id = 3;  -- Platinum tier

-- =====================================================
-- TRIGGERS FOR AUTO-UPDATE
-- =====================================================

-- Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_memberships_updated_at BEFORE UPDATE ON memberships
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_pt_packages_updated_at BEFORE UPDATE ON pt_packages
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_class_packages_updated_at BEFORE UPDATE ON class_packages
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- VIEWS FOR REPORTING
-- =====================================================

-- Active Memberships View
CREATE OR REPLACE VIEW v_active_memberships AS
SELECT 
  m.id,
  u.name as member_name,
  u.email,
  u.barcode,
  mt.name as tier,
  mp.name as plan,
  m.start_date,
  m.end_date,
  m.expiry_date,
  m.status,
  m.freeze_days_used,
  m.freeze_days_allowed
FROM memberships m
JOIN users u ON m.user_id = u.id
JOIN membership_plans mp ON m.plan_id = mp.id
JOIN membership_tiers mt ON mp.tier_id = mt.id
WHERE m.status = 'active';

-- PT Package Summary View
CREATE OR REPLACE VIEW v_pt_package_summary AS
SELECT 
  pp.id,
  u.name as member_name,
  u.email,
  p.name as plan,
  pp.total_sessions,
  pp.used_sessions,
  pp.remaining_sessions,
  pp.expiry_date,
  pp.status
FROM pt_packages pp
JOIN users u ON pp.user_id = u.id
JOIN pt_plans p ON pp.plan_id = p.id;

-- Class Package Summary View
CREATE OR REPLACE VIEW v_class_package_summary AS
SELECT 
  cp.id,
  u.name as member_name,
  u.email,
  p.name as plan,
  cp.total_sessions,
  cp.used_sessions,
  cp.remaining_sessions,
  cp.expiry_date,
  cp.status
FROM class_packages cp
JOIN users u ON cp.user_id = u.id
JOIN class_plans p ON cp.plan_id = p.id;

COMMIT;

-- =====================================================
-- MIGRATION COMPLETED
-- =====================================================
