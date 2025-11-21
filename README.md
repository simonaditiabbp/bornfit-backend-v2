# 🏋️ BornFit Gym Management System - Backend API

Sistem manajemen gym lengkap yang mencakup membership, personal training, class scheduling, booking, check-in/check-out, dan reporting.

## 📋 Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Database Setup](#database-setup)
- [Configuration](#configuration)
- [Running the Application](#running-the-application)
- [API Documentation](#api-documentation)
- [Project Structure](#project-structure)
- [Business Logic](#business-logic)

## ✨ Features

### 👥 User Management
- Multi-role support (Admin, Staff, Trainer, Member)
- User authentication with JWT
- Profile management with barcode generation

### 💳 Membership System
- 3 Tier levels (Silver, Gold, Platinum)
- Multiple duration options (1, 3, 6, 12 months)
- Membership freeze functionality
- Membership transfer between users
- Auto-expiry management

### 🏋️ Personal Training (PT)
- PT package management (1, 5, 10, 20 sessions)
- Trainer scheduling
- Session booking and tracking
- Package expiry management

### 📅 Class Management
- 6 Class types (Yoga, Zumba, Spinning, Pilates, HIIT, Boxing)
- Class scheduling by trainers
- Class packages (5, 10, 20 sessions)
- Participant limits and booking
- Free class access based on membership tier

### 🎫 Booking System
- PT session booking
- Class booking with package validation
- Automatic session deduction
- Booking history tracking

### 📊 Check-in/Check-out
- Barcode scanning for check-in
- Automatic membership validation
- Duration tracking
- Check-in history and analytics

### 🛒 Orders & Payments
- Multi-product orders (Membership, PT, Class packages, Merchandise)
- Multiple payment methods
- Discount management
- Order history

### 📈 Reporting
- Revenue reports (daily, monthly, yearly)
- Member analytics
- Booking statistics
- Trainer performance
- Popular classes and products

## 🛠️ Tech Stack

- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** PostgreSQL
- **Authentication:** JWT (JSON Web Tokens)
- **Validation:** Joi
- **File Upload:** Multer
- **Security:** Helmet, CORS, express-rate-limit
- **Password Hashing:** bcryptjs
- **Date/Time:** Moment.js

## 📦 Prerequisites

- Node.js (v14 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn

## 🚀 Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd bornfit-backend
```

2. Install dependencies:
```bash
npm install
```

## 🗄️ Database Setup

1. Create PostgreSQL database:
```sql
CREATE DATABASE gym_master_db;
```

2. Run database migration:
```bash
npm run migrate
```

This will create all necessary tables:
- users
- trainers
- membership_tiers
- membership_plans
- memberships
- membership_freezes
- membership_transfers
- membership_class_access
- pt_plans
- pt_packages
- pt_package_sessions
- pt_sessions
- class_types
- class_plans
- class_packages
- class_package_sessions
- classes
- bookings
- checkins
- product_categories
- products
- payment_methods
- orders
- order_items

## ⚙️ Configuration

1. Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

2. Update environment variables in `.env`:
```env
# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=gym_master_db
DB_USER=postgres
DB_PASSWORD=your_password

# JWT
JWT_SECRET=your_secret_key
JWT_EXPIRE=7d

# Server
PORT=3000
NODE_ENV=development
```

## 🏃 Running the Application

### Development mode (with auto-reload):
```bash
npm run dev
```

### Production mode:
```bash
npm start
```

Server will run on `http://localhost:3000`

## 📚 API Documentation

### Base URL
```
http://localhost:3000/api/v1
```

### Authentication
Most endpoints require JWT token in the Authorization header:
```
Authorization: Bearer <your-jwt-token>
```

### API Endpoints

#### 🔐 Authentication (`/api/v1/auth`)
- `POST /register` - Register new user
- `POST /login` - Login user
- `POST /refresh-token` - Refresh JWT token
- `GET /profile` - Get current user profile
- `PUT /profile` - Update user profile

#### 👤 Users (`/api/v1/users`)
- `GET /` - Get all users (Admin/Staff only)
- `GET /:id` - Get user by ID
- `PUT /:id` - Update user
- `DELETE /:id` - Delete user (Admin only)
- `GET /:id/memberships` - Get user's membership history
- `GET /:id/bookings` - Get user's booking history

#### 💳 Memberships (`/api/v1/memberships`)
- `GET /plans` - Get all membership plans
- `GET /` - Get all memberships
- `GET /:id` - Get membership details
- `POST /freeze` - Freeze membership
- `POST /transfer` - Transfer membership
- `GET /active` - Get active memberships

#### 🏋️ Personal Training (`/api/v1/pt`)
- `GET /plans` - Get PT plans
- `GET /sessions` - Get available PT sessions
- `GET /sessions/:id` - Get PT session details
- `POST /sessions` - Create PT session (Trainer/Admin)
- `GET /packages/:userId` - Get user's PT packages

#### 📅 Classes (`/api/v1/classes`)
- `GET /types` - Get class types
- `GET /plans` - Get class plans
- `GET /` - Get all classes
- `GET /:id` - Get class details
- `POST /` - Create class (Admin/Trainer)
- `PUT /:id` - Update class
- `DELETE /:id` - Cancel class
- `GET /schedule` - Get class schedule

#### 🎫 Bookings (`/api/v1/bookings`)
- `POST /class` - Book a class
- `POST /pt` - Book a PT session
- `GET /` - Get user's bookings
- `GET /:id` - Get booking details
- `DELETE /:id` - Cancel booking

#### ✅ Check-ins (`/api/v1/checkins`)
- `POST /checkin` - Check-in to gym
- `POST /checkout` - Check-out from gym
- `GET /` - Get check-in history
- `GET /active` - Get currently checked-in members

#### 🛒 Orders (`/api/v1/orders`)
- `POST /` - Create new order
- `GET /` - Get all orders
- `GET /:id` - Get order details
- `PUT /:id/status` - Update order status
- `GET /user/:userId` - Get user's order history

#### 📊 Reports (`/api/v1/reports`)
- `GET /revenue` - Revenue reports (daily/monthly/yearly)
- `GET /members` - Member statistics
- `GET /bookings` - Booking statistics
- `GET /popular-classes` - Popular classes
- `GET /trainer-performance` - Trainer performance
- `GET /membership-expiry` - Upcoming expirations

## 📁 Project Structure

```
bornfit-backend/
├── src/
│   ├── config/
│   │   ├── database.js          # PostgreSQL connection
│   │   ├── auth.js              # JWT configuration
│   │   ├── constants.js         # App constants
│   │   └── migrate.js           # Database migration
│   ├── middlewares/
│   │   ├── auth.js              # JWT authentication
│   │   ├── validator.js         # Request validation
│   │   ├── errorHandler.js      # Global error handler
│   │   └── upload.js            # File upload handler
│   ├── models/
│   │   ├── User.js
│   │   ├── Membership.js
│   │   ├── PTPackage.js
│   │   ├── ClassPackage.js
│   │   ├── Booking.js
│   │   ├── Order.js
│   │   └── index.js             # Models export
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── userController.js
│   │   ├── membershipController.js
│   │   ├── ptController.js
│   │   ├── classController.js
│   │   ├── bookingController.js
│   │   ├── orderController.js
│   │   ├── checkinController.js
│   │   └── reportController.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── users.js
│   │   ├── memberships.js
│   │   ├── pt.js
│   │   ├── classes.js
│   │   ├── bookings.js
│   │   ├── orders.js
│   │   ├── checkins.js
│   │   └── reports.js
│   ├── services/
│   │   ├── authService.js
│   │   ├── membershipService.js
│   │   ├── bookingService.js
│   │   ├── orderService.js
│   │   └── reportService.js
│   ├── utils/
│   │   ├── helpers.js
│   │   ├── validators.js
│   │   └── responseFormatter.js
│   ├── app.js                   # Express app setup
│   └── server.js                # Server entry point
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## 💼 Business Logic

### Membership Tiers & Class Access

#### Silver Tier
- Basic gym access
- Check-in/check-out
- Free access to **Yoga** only (free for all)
- Cannot access other classes without class package
- Freeze allowance: 7-14 days

#### Gold Tier
- All Silver features
- Free access to **Yoga** + **Zumba**
- Other classes require class package
- Freeze allowance: 14-30 days

#### Platinum Tier
- All Gold features
- **FREE access to ALL classes**
- Priority booking
- Extended freeze allowance: 30-45 days

### PT Package Expiry Rules
- 1 session: Same day only
- 5 sessions: 30 days from purchase
- 10 sessions: 60 days from purchase
- 20 sessions: 120 days from purchase

### Class Package Expiry Rules
- 5 sessions: 30 days from purchase
- 10 sessions: 60 days from purchase
- 20 sessions: 90 days from purchase

### Booking Rules
1. Must have active membership to book
2. Membership cannot be frozen
3. For classes:
   - Check if class is free for membership tier
   - If not free, must have active class package
4. For PT:
   - Must have active PT package
   - Must book available time slot
5. Cannot book if class/session is full
6. Cannot double-book same time slot

### Check-in Validation
- User must have active membership
- Membership must not be frozen
- Membership must not be expired
- One check-in per person at a time

## 🔒 Security Features

- Password hashing with bcryptjs
- JWT token authentication
- Role-based access control (RBAC)
- Request rate limiting
- CORS protection
- Helmet security headers
- Input validation with Joi
- SQL injection prevention

## 🧪 Sample Data

After migration, you can populate sample data following the scenarios in `instruction.txt`:
- Admin, Staff, Trainers
- Member users
- Membership plans
- PT and Class schedules
- Sample bookings and orders

## 📝 License

This project is private and proprietary.

## 👨‍💻 Developer

Built with ❤️ for BornFit Gym Management System

## 📞 Support

For any questions or issues, please contact:
- Email: info@bornfit.com
- Phone: 021-12345678
