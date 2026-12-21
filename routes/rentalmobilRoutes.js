const express = require('express');
const router = express.Router();
const rentalmobilController = require('../controllers/rentalmobilController');
const verifyToken = require('../middlewares/verifyToken');
const requireRole = require('../middlewares/requireRole');

router.get('/', rentalmobilController.getAll);
router.get('/:id', rentalmobilController.getById);
router.post('/', verifyToken, requireRole('admin'), rentalmobilController.create);
router.put('/:id', verifyToken, requireRole('admin'), rentalmobilController.update);
router.delete('/:id', verifyToken, requireRole('admin'), rentalmobilController.remove);

module.exports = router;