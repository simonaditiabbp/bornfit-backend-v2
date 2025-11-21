// Bookings routes
const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const { authenticate } = require('../middlewares/auth');
const { validate } = require('../middlewares/validator');
const schemas = require('../utils/validators');

router.use(authenticate);

router.post('/pt', validate(schemas.bookPT), bookingController.bookPT);
router.post('/class', validate(schemas.bookClass), bookingController.bookClass);
router.get('/', bookingController.getMyBookings);
router.delete('/:id', bookingController.cancel);

module.exports = router;
