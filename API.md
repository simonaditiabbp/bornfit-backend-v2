# 📖 API Documentation - BornFit Gym Management System

Complete API reference for all endpoints.

## 🔐 Authentication

All authenticated endpoints require JWT token in header:
```
Authorization: Bearer {your-jwt-token}
```

### Response Format

Success Response:
```json
{
  "success": true,
  "data": {
    // Response data
  }
}
```

Error Response:
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Error message"
  }
}
```

---

## 📑 Endpoints

### Authentication

#### POST /api/auth/register
Register new user account.

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "phone": "08123456789",
  "password": "password123",
  "role": "member"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "barcode": "GYM123ABC456",
    "role": "member"
  }
}
```

#### POST /api/auth/login
Login user.

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "John Doe",
      "email": "john@example.com",
      "role": "member"
    }
  }
}
```

#### GET /api/auth/profile
Get current user profile.

**Headers:** Authorization required

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "08123456789",
    "barcode": "GYM123ABC456",
    "role": "member"
  }
}
```

---

### Memberships

#### GET /api/memberships/plans
Get all membership plans.

**Query Parameters:**
- `is_active` (optional): Filter by active status (true/false)

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "tier_id": 1,
      "tier_name": "Silver",
      "level": 1,
      "name": "Silver 1 Month",
      "duration_months": 1,
      "price": 400000,
      "freeze_days_allowed": 0,
      "description": "Basic 1 month membership",
      "is_active": true
    }
  ]
}
```

#### GET /api/memberships/plans/:id
Get single membership plan by ID.

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "tier_id": 1,
    "tier_name": "Silver",
    "level": 1,
    "name": "Silver 1 Month",
    "duration_months": 1,
    "price": 400000,
    "freeze_days_allowed": 0,
    "description": "Basic 1 month membership",
    "is_active": true
  }
}
```

#### POST /api/memberships/plans
Create new membership plan.

**Headers:** Authorization required (Admin only)

**Request Body:**
```json
{
  "tier_id": 1,
  "name": "Silver 3 Months",
  "duration_months": 3,
  "price": 1100000,
  "freeze_days_allowed": 7,
  "description": "Basic 3 months membership"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 10,
    "tier_id": 1,
    "name": "Silver 3 Months",
    "duration_months": 3,
    "price": 1100000,
    "freeze_days_allowed": 7,
    "description": "Basic 3 months membership",
    "is_active": true
  },
  "message": "Membership plan created successfully"
}
```

#### PUT /api/memberships/plans/:id
Update membership plan.

**Headers:** Authorization required (Admin only)

**Request Body:**
```json
{
  "price": 1200000,
  "freeze_days_allowed": 10,
  "is_active": true
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 10,
    "tier_id": 1,
    "name": "Silver 3 Months",
    "duration_months": 3,
    "price": 1200000,
    "freeze_days_allowed": 10,
    "is_active": true
  },
  "message": "Membership plan updated successfully"
}
```

#### DELETE /api/memberships/plans/:id
Delete (soft delete) membership plan.

**Headers:** Authorization required (Admin only)

**Response:**
```json
{
  "success": true,
  "data": null,
  "message": "Membership plan deleted successfully"
}
```

#### GET /api/memberships/tiers
Get all membership tiers.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Silver",
      "level": 1,
      "description": "Basic gym access with limited class access"
    },
    {
      "id": 2,
      "name": "Gold",
      "level": 2,
      "description": "Enhanced access with more class options"
    },
    {
      "id": 3,
      "name": "Platinum",
      "level": 3,
      "description": "Premium access with all classes included"
    }
  ]
}
```

#### POST /api/memberships/tiers
Create new membership tier.

**Headers:** Authorization required (Admin only)

**Request Body:**
```json
{
  "name": "Diamond",
  "level": 4,
  "description": "VIP tier with exclusive benefits"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 4,
    "name": "Diamond",
    "level": 4,
    "description": "VIP tier with exclusive benefits"
  },
  "message": "Membership tier created successfully"
}
```

#### PUT /api/memberships/tiers/:id
Update membership tier.

**Headers:** Authorization required (Admin only)

**Request Body:**
```json
{
  "description": "VIP tier with all-inclusive benefits"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 4,
    "name": "Diamond",
    "level": 4,
    "description": "VIP tier with all-inclusive benefits"
  },
  "message": "Membership tier updated successfully"
}
```

#### DELETE /api/memberships/tiers/:id
Delete membership tier.

**Headers:** Authorization required (Admin only)

**Response:**
```json
{
  "success": true,
  "data": null,
  "message": "Membership tier deleted successfully"
}
```

#### GET /api/memberships
Get all memberships.

**Headers:** Authorization required (Admin/Staff only)

**Query Parameters:**
- `status` (optional): Filter by status
- `user_id` (optional): Filter by user
- `page` (optional): Page number (default: 1)
- `pageSize` (optional): Items per page (default: 20)

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "user_name": "John Doe",
      "email": "john@example.com",
      "barcode": "MEM001",
      "tier_name": "Silver",
      "plan_name": "Silver 6 Months",
      "start_date": "2025-11-21",
      "end_date": "2026-05-21",
      "expiry_date": "2026-05-21",
      "status": "active",
      "freeze_days_used": 0,
      "freeze_days_allowed": 14
    }
  ],
  "pagination": {
    "currentPage": 1,
    "pageSize": 20,
    "totalItems": 50,
    "totalPages": 3
  }
}
```

#### GET /api/memberships/:id
Get membership by ID.

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "user_name": "John Doe",
    "email": "john@example.com",
    "plan_name": "Silver 6 Months",
    "duration_months": 6,
    "tier_name": "Silver",
    "start_date": "2025-11-21",
    "end_date": "2026-05-21",
    "expiry_date": "2026-05-21",
    "status": "active"
  }
}
```

#### PUT /api/memberships/:id/freeze
Freeze a membership.

**Headers:** Authorization required (Admin/Staff only)

**Request Body:**
```json
{
  "freeze_start": "2025-12-01",
  "freeze_end": "2025-12-10",
  "reason": "Traveling abroad"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "membership_id": 1,
    "days_frozen": 10,
    "new_expiry_date": "2026-05-31"
  },
  "message": "Membership frozen successfully"
}
```

#### POST /api/memberships/:id/transfer
Transfer membership to another user.

**Headers:** Authorization required (Admin only)

**Request Body:**
```json
{
  "to_user_id": 10,
  "reason": "Health issue - transfer to family member"
}
```

**Response:**
```json
{
  "success": true,
  "data": null,
  "message": "Membership transferred successfully"
}
```

---

### Personal Training (PT)

#### GET /api/pt/plans
Get all PT plans.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "PT Single Session",
      "sessions": 1,
      "price": 250000,
      "validity_days": 0
    }
  ]
}
```

#### GET /api/pt/sessions
Get available PT sessions.

**Query Parameters:**
- `date` (optional): Filter by date (YYYY-MM-DD)
- `trainerId` (optional): Filter by trainer

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "trainer_name": "Trainer Raka",
      "specialization": "Strength Training & HIIT",
      "start_time": "2025-11-25 08:00:00",
      "end_time": "2025-11-25 09:00:00",
      "status": "available"
    }
  ]
}
```

#### POST /api/pt/sessions
Create PT session (Trainer/Admin only).

**Headers:** Authorization required

**Request Body:**
```json
{
  "trainerId": 1,
  "startTime": "2025-11-25 08:00:00",
  "endTime": "2025-11-25 09:00:00"
}
```

#### GET /api/pt/packages/:userId
Get user's PT packages.

**Headers:** Authorization required

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "plan": "PT 20 Sessions",
      "total_sessions": 20,
      "used_sessions": 5,
      "remaining_sessions": 15,
      "expiry_date": "2026-03-21",
      "status": "active"
    }
  ]
}
```

---

### Classes

#### GET /api/classes/types
Get all class types.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Yoga",
      "description": "Relaxation and flexibility training",
      "duration_minutes": 60,
      "is_free_for_all": true
    }
  ]
}
```

#### GET /api/classes/schedule
Get class schedule.

**Query Parameters:**
- `date` (optional): Date (YYYY-MM-DD)
- `classTypeId` (optional): Filter by class type

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "class_type": "Yoga",
      "trainer_name": "Trainer Dina",
      "start_time": "2025-11-25 06:00:00",
      "end_time": "2025-11-25 07:00:00",
      "max_participants": 20,
      "current_participants": 5,
      "status": "scheduled"
    }
  ]
}
```

#### POST /api/classes
Create new class (Admin/Trainer only).

**Headers:** Authorization required

**Request Body:**
```json
{
  "classTypeId": 1,
  "trainerId": 2,
  "startTime": "2025-11-25 06:00:00",
  "endTime": "2025-11-25 07:00:00",
  "maxParticipants": 20
}
```

---

### Bookings

#### POST /api/bookings/class
Book a class.

**Headers:** Authorization required

**Request Body:**
```json
{
  "classId": 1
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "booking_type": "class",
    "class_name": "Yoga",
    "start_time": "2025-11-25 06:00:00",
    "status": "booked"
  }
}
```

#### POST /api/bookings/pt
Book a PT session.

**Headers:** Authorization required

**Request Body:**
```json
{
  "ptSessionId": 1
}
```

#### GET /api/bookings
Get user's bookings.

**Headers:** Authorization required

**Query Parameters:**
- `status` (optional): Filter by status
- `type` (optional): Filter by type (class/pt_session)

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "booking_type": "class",
      "class_name": "Yoga",
      "trainer_name": "Trainer Dina",
      "start_time": "2025-11-25 06:00:00",
      "status": "booked"
    }
  ]
}
```

#### DELETE /api/bookings/:id
Cancel a booking.

**Headers:** Authorization required

---

### Check-ins

#### POST /api/checkins/checkin
Check-in to gym.

**Headers:** Authorization required

**Request Body:**
```json
{
  "barcode": "MEM001"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "user_name": "John Doe",
    "checkin_time": "2025-11-25 06:00:00",
    "message": "Welcome to BornFit Gym, John Doe!"
  }
}
```

#### POST /api/checkins/checkout
Check-out from gym.

**Headers:** Authorization required

**Request Body:**
```json
{
  "barcode": "MEM001"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "checkin_time": "2025-11-25 06:00:00",
    "checkout_time": "2025-11-25 20:30:00",
    "duration_minutes": 870,
    "message": "Thank you for visiting!"
  }
}
```

#### GET /api/checkins/active
Get currently checked-in members.

**Headers:** Authorization required (Staff/Admin only)

---

### Orders

#### POST /api/orders
Create new order.

**Headers:** Authorization required (Staff/Admin only)

**Request Body:**
```json
{
  "customerId": 7,
  "items": [
    {
      "productId": 2,
      "quantity": 1
    }
  ],
  "paymentMethodId": 1,
  "discount": 0,
  "notes": "Silver 6 Months Membership"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "order_number": "ORD-20251121-001",
    "total": 2200000,
    "status": "paid",
    "created_memberships": [
      {
        "user_id": 7,
        "plan": "Silver 6 Months",
        "expiry_date": "2026-05-21"
      }
    ]
  }
}
```

#### GET /api/orders
Get all orders.

**Headers:** Authorization required

**Query Parameters:**
- `status` (optional): Filter by status
- `customerId` (optional): Filter by customer
- `page` (optional): Page number
- `pageSize` (optional): Items per page

---

### Reports

#### GET /api/reports/revenue
Revenue report.

**Headers:** Authorization required (Admin only)

**Query Parameters:**
- `period`: daily/monthly/yearly
- `date`: Date in YYYY-MM-DD or YYYY-MM format

**Response:**
```json
{
  "success": true,
  "data": {
    "period": "monthly",
    "date": "2025-11",
    "total_revenue": 30350000,
    "total_transactions": 7,
    "breakdown": {
      "memberships": 26350000,
      "pt_packages": 3450000,
      "class_packages": 0,
      "merchandise": 550000
    }
  }
}
```

#### GET /api/reports/members
Member statistics.

**Headers:** Authorization required (Admin only)

**Response:**
```json
{
  "success": true,
  "data": {
    "total_members": 150,
    "active_memberships": 120,
    "by_tier": {
      "silver": 60,
      "gold": 40,
      "platinum": 20
    },
    "new_members_this_month": 15
  }
}
```

#### GET /api/reports/popular-classes
Popular classes report.

**Headers:** Authorization required (Admin only)

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "class_type": "Yoga",
      "total_bookings": 150,
      "average_attendance": 18,
      "max_capacity": 20,
      "occupancy_rate": 90
    }
  ]
}
```

---

## 🔒 Role-Based Access Control

| Endpoint | Admin | Staff | Trainer | Member |
|----------|-------|-------|---------|--------|
| Auth (Register, Login) | ✅ | ✅ | ✅ | ✅ |
| Get Profile | ✅ | ✅ | ✅ | ✅ |
| Manage Users | ✅ | ❌ | ❌ | ❌ |
| View All Memberships | ✅ | ✅ | ❌ | ❌ |
| Freeze/Transfer Membership | ✅ | ❌ | ❌ | ❌ |
| Create Orders | ✅ | ✅ | ❌ | ❌ |
| Create Classes | ✅ | ❌ | ✅ | ❌ |
| Create PT Sessions | ✅ | ❌ | ✅ | ❌ |
| Book Class/PT | ✅ | ✅ | ✅ | ✅ |
| Check-in/Check-out | ✅ | ✅ | ❌ | ✅ |
| Reports | ✅ | ❌ | ❌ | ❌ |

---

## 📊 Status Codes

- `200 OK` - Success
- `201 Created` - Resource created
- `400 Bad Request` - Invalid input
- `401 Unauthorized` - Missing or invalid token
- `403 Forbidden` - No permission
- `404 Not Found` - Resource not found
- `409 Conflict` - Duplicate or conflict
- `500 Internal Server Error` - Server error

---

## 🧪 Testing Tips

1. **Always login first** to get JWT token
2. **Use Postman collection** for quick testing
3. **Test scenarios in order**: Register → Login → Buy Membership → Check-in → Book → Check-out
4. **Check database** after each operation to verify data
5. **Test error cases**: expired membership, full class, etc.

---

## 📞 Support

For API issues or questions:
- Email: dev@bornfit.com
- Documentation: /docs
- Health Check: /health
