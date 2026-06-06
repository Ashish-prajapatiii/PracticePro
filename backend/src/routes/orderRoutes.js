import express from 'express';
import {
  createOrderHandler,
  cancelOrderHandler,
  getUserOrdersHandler,
  getAllOrdersHandler,
  getOrderDetailsHandler,
} from '../controllers/orderController.js';
import { authenticateToken } from '../middleware/auth.js';
import { orderRateLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

router.use(authenticateToken);
router.post('/', orderRateLimiter, createOrderHandler);
router.patch('/:id/cancel', cancelOrderHandler);
router.get('/my-orders', getUserOrdersHandler);
router.get('/:id', getOrderDetailsHandler);
router.get('/', getAllOrdersHandler);

export default router;
