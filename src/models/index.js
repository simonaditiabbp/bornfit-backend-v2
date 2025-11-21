/**
 * Models Index
 * Central export point for all database models
 */

const User = require('./User');
const Membership = require('./Membership');
const PTPackage = require('./PTPackage');
const ClassPackage = require('./ClassPackage');
const Booking = require('./Booking');
const Order = require('./Order');

module.exports = {
  User,
  Membership,
  PTPackage,
  ClassPackage,
  Booking,
  Order
};
