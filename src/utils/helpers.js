// Helper functions
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const moment = require('moment');
const { jwtSecret, jwtExpiresIn, bcryptRounds } = require('../config/auth');

const helpers = {
  // Password hashing
  hashPassword: async (password) => {
    return await bcrypt.hash(password, bcryptRounds);
  },
  
  comparePassword: async (password, hash) => {
    return await bcrypt.compare(password, hash);
  },
  
  // JWT
  generateToken: (userId) => {
    return jwt.sign({ userId }, jwtSecret, { expiresIn: jwtExpiresIn });
  },
  
  // Barcode generation
  generateBarcode: (prefix = 'GYM') => {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `${prefix}${timestamp}${random}`;
  },
  
  // Order number generation
  generateOrderNumber: () => {
    const date = moment().format('YYYYMMDD');
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `ORD-${date}-${random}`;
  },
  
  // Date calculations
  addDays: (date, days) => {
    return moment(date).add(days, 'days').toDate();
  },
  
  addMonths: (date, months) => {
    return moment(date).add(months, 'months').toDate();
  },
  
  isExpired: (date) => {
    return moment(date).isBefore(moment());
  },
  
  // Pagination
  getPagination: (page = 1, pageSize = 20) => {
    const limit = Math.min(pageSize, parseInt(process.env.MAX_PAGE_SIZE) || 100);
    const offset = (page - 1) * limit;
    return { limit, offset };
  },
  
  getPaginationMeta: (page, pageSize, totalItems) => {
    return {
      page: parseInt(page),
      pageSize: parseInt(pageSize),
      totalItems: parseInt(totalItems),
      totalPages: Math.ceil(totalItems / pageSize)
    };
  },
};

module.exports = helpers;
