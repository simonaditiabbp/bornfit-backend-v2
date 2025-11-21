# 🚀 Setup Guide - BornFit Gym Management System

Panduan lengkap untuk setup dan menjalankan sistem backend BornFit Gym.

## 📋 Prerequisites

Pastikan sudah terinstall:
- **Node.js** (v14 atau lebih tinggi) - [Download](https://nodejs.org/)
- **PostgreSQL** (v12 atau lebih tinggi) - [Download](https://www.postgresql.org/download/)
- **Git** - [Download](https://git-scm.com/)
- **Postman** (optional, untuk testing API) - [Download](https://www.postman.com/)

## 🔧 Installation Steps

### 1. Clone Repository

```bash
git clone <repository-url>
cd bornfit-backend
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Setup Database

#### A. Buat Database PostgreSQL

Buka PostgreSQL terminal atau pgAdmin:

```sql
CREATE DATABASE gym_master_db;
```

#### B. Verifikasi Database

```sql
\c gym_master_db
\dt
```

### 4. Environment Configuration

Copy file `.env.example` menjadi `.env`:

```bash
cp .env.example .env
```

Edit file `.env` sesuai konfigurasi Anda:

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=gym_master_db
DB_USER=postgres
DB_PASSWORD=your_password_here

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_change_this
JWT_EXPIRE=7d

# Server
PORT=3000
NODE_ENV=development
```

**⚠️ PENTING:** Ganti `DB_PASSWORD` dan `JWT_SECRET` dengan nilai Anda sendiri!

### 5. Run Database Migration

Jalankan migration untuk membuat semua tabel:

```bash
npm run migrate
```

Output yang diharapkan:
```
🚀 Starting database migration...
✅ Migration completed successfully!
```

### 6. Seed Sample Data (Optional)

Untuk mengisi database dengan data sample:

```bash
npm run seed
```

Atau jalankan migration dan seed sekaligus:

```bash
npm run migrate:seed
```

Data sample yang dibuat:
- **Admin:** admin@bornfit.com / password123
- **Staff:** siti@bornfit.com / password123
- **Trainer:** raka@bornfit.com / password123
- **Member:** john.doe@gmail.com / password123

### 7. Jalankan Server

#### Development Mode (dengan auto-reload):
```bash
npm run dev
```

#### Production Mode:
```bash
npm start
```

Server akan berjalan di `http://localhost:3000`

## ✅ Verifikasi Installation

### 1. Health Check

Buka browser atau Postman:
```
GET http://localhost:3000/health
```

Response:
```json
{
  "status": "OK",
  "timestamp": "2025-11-21T10:30:00.000Z"
}
```

### 2. Test Login

```bash
POST http://localhost:3000/api/auth/login
Content-Type: application/json

{
  "email": "admin@bornfit.com",
  "password": "password123"
}
```

Response akan berisi JWT token yang bisa digunakan untuk request selanjutnya.

## 📦 Import Postman Collection

1. Buka Postman
2. Click **Import**
3. Pilih file `postman_collection.json`
4. Collection "BornFit Gym API" akan muncul
5. Set environment variable `baseUrl` = `http://localhost:3000/api`
6. Setelah login, copy token ke variable `token`

## 🗂️ Database Structure

Setelah migration, database akan memiliki tabel:

**Core Tables:**
- `users` - User accounts (admin, staff, trainer, member)
- `trainers` - Trainer details

**Membership:**
- `membership_tiers` - Silver, Gold, Platinum
- `membership_plans` - Plan variants (1M, 3M, 6M, 12M)
- `memberships` - User memberships
- `membership_freezes` - Freeze history
- `membership_transfers` - Transfer history

**PT System:**
- `pt_plans` - PT package plans
- `pt_packages` - User PT packages
- `pt_sessions` - PT schedule slots
- `pt_package_sessions` - Usage tracking

**Class System:**
- `class_types` - Yoga, Zumba, etc
- `class_plans` - Class package plans
- `class_packages` - User class packages
- `classes` - Class schedule
- `class_package_sessions` - Usage tracking

**Operations:**
- `bookings` - PT & Class bookings
- `checkins` - Check-in/out records
- `orders` - Sales transactions
- `order_items` - Order details
- `products` - Products catalog

## 🎯 Testing Scenarios

### Scenario 1: Register & Login

1. **Register new member:**
```bash
POST /api/auth/register
{
  "name": "Test User",
  "email": "test@example.com",
  "phone": "08123456789",
  "password": "password123",
  "role": "member"
}
```

2. **Login:**
```bash
POST /api/auth/login
{
  "email": "test@example.com",
  "password": "password123"
}
```

### Scenario 2: Buy Membership

```bash
POST /api/orders
Authorization: Bearer {token}
{
  "customerId": 1,
  "items": [
    { "productId": 2, "quantity": 1 }  // Silver 6 Months
  ],
  "paymentMethodId": 1,
  "notes": "Silver 6 Months Membership"
}
```

### Scenario 3: Check-in

```bash
POST /api/checkins/checkin
Authorization: Bearer {token}
{
  "barcode": "MEM001"
}
```

### Scenario 4: Book Class

```bash
POST /api/bookings/class
Authorization: Bearer {token}
{
  "classId": 1
}
```

## 🔄 Automated Tasks

Jalankan scheduler untuk auto-update:

```bash
npm run scheduler
```

Task yang dijalankan:
- ✅ Update expired memberships
- ✅ Update expired PT packages
- ✅ Update expired class packages
- ✅ Unfreeze memberships
- ✅ Mark exhausted packages
- ✅ Send expiry notifications

**Recommendation:** Setup cron job untuk menjalankan scheduler setiap hari.

### Linux/Mac Cron:
```bash
crontab -e
```

Tambahkan:
```
0 1 * * * cd /path/to/bornfit-backend && npm run scheduler
```

### Windows Task Scheduler:
1. Buka Task Scheduler
2. Create Basic Task
3. Action: Start a program
4. Program: `node`
5. Arguments: `C:\path\to\bornfit-backend\src\utils\scheduler.js`
6. Trigger: Daily at 1:00 AM

## 🐛 Troubleshooting

### Error: Database connection failed

**Problem:** Tidak bisa connect ke PostgreSQL

**Solution:**
1. Cek PostgreSQL service sudah jalan
2. Verifikasi credentials di `.env`
3. Cek port PostgreSQL (default: 5432)

```bash
# Windows
services.msc -> PostgreSQL

# Linux/Mac
sudo service postgresql status
```

### Error: Port already in use

**Problem:** Port 3000 sudah digunakan

**Solution:** Ganti port di `.env`:
```env
PORT=3001
```

### Error: Migration failed

**Problem:** SQL error saat migration

**Solution:**
1. Drop database dan buat ulang:
```sql
DROP DATABASE gym_master_db;
CREATE DATABASE gym_master_db;
```
2. Jalankan migration lagi

### Error: JWT malformed

**Problem:** Token tidak valid

**Solution:**
1. Login ulang untuk mendapatkan token baru
2. Pastikan format header: `Authorization: Bearer {token}`

## 📚 Additional Resources

- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Express.js Guide](https://expressjs.com/en/guide/routing.html)
- [JWT.io](https://jwt.io/) - JWT debugger
- [Postman Learning](https://learning.postman.com/)

## 🔒 Security Notes

**PRODUCTION DEPLOYMENT:**

1. ✅ Ganti `JWT_SECRET` dengan random string yang kuat
2. ✅ Set `NODE_ENV=production`
3. ✅ Gunakan HTTPS
4. ✅ Setup firewall untuk database
5. ✅ Jangan expose database ke public
6. ✅ Regular backup database
7. ✅ Rate limiting sudah aktif
8. ✅ Helmet security headers sudah aktif

## 📞 Support

Jika ada masalah atau pertanyaan:
- Email: info@bornfit.com
- Phone: 021-12345678

## 📝 Next Steps

Setelah setup berhasil:
1. ✅ Test semua API endpoints
2. ✅ Setup frontend application
3. ✅ Configure automated backup
4. ✅ Setup monitoring & logging
5. ✅ Deploy to production server

---

**Happy Coding! 🚀**
