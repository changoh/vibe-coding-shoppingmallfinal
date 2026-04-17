const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const adminOnly = require('../middleware/admin');
const {
  createOrder,
  getMyOrders,
  getOrderById,
  cancelOrder,
  getAllOrders,
  updateOrderStatus,
} = require('../controllers/orderController');

router.use(authenticate);

router.post('/',            createOrder);
router.get('/',             getMyOrders);
router.get('/admin',        adminOnly, getAllOrders);
router.get('/:id',          getOrderById);
router.patch('/:id/cancel', cancelOrder);
router.patch('/:id/status', adminOnly, updateOrderStatus);

module.exports = router;
