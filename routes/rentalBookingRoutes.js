const express = require('express');
const router = express.Router();
const controller = require('../controllers/rentalBookingController');
const verifyToken = require('../middlewares/verifyToken');
const optionalToken = require('../middlewares/optionalToken');
const requireRole = require('../middlewares/requireRole');

router.post('/', optionalToken, controller.create);
router.get('/', verifyToken, requireRole('admin', 'staf'), controller.getAll);
router.patch('/:id/status', verifyToken, requireRole('admin'), controller.updateStatus);

module.exports = router;