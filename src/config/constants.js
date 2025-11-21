// App constants
module.exports = {
  USER_ROLES: {
    MEMBER: 'member',
    STAFF: 'staff',
    TRAINER: 'trainer',
    ADMIN: 'admin',
  },
  
  MEMBERSHIP_STATUS: {
    ACTIVE: 'active',
    FROZEN: 'frozen',
    EXPIRED: 'expired',
    CANCELLED: 'cancelled',
    TRANSFERRED: 'transferred',
  },
  
  BOOKING_STATUS: {
    BOOKED: 'booked',
    COMPLETED: 'completed',
    CANCELLED: 'cancelled',
    NO_SHOW: 'no_show',
  },
  
  ORDER_STATUS: {
    PENDING: 'pending',
    PAID: 'paid',
    CANCELLED: 'cancelled',
    REFUNDED: 'refunded',
  },
  
  PRODUCT_TYPES: {
    MEMBERSHIP: 'membership',
    PT_PACKAGE: 'pt_package',
    CLASS_PACKAGE: 'class_package',
    MERCHANDISE: 'merchandise',
  },
  
  BOOKING_TYPES: {
    PT_SESSION: 'pt_session',
    CLASS: 'class',
  },
};