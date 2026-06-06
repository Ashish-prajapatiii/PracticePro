import {
  createOrder,
  cancelOrder,
  getUserOrders,
  getAllOrders,
  getOrderById,
} from '../services/orderService.js';
import { validateOrder } from '../utils/validation.js';

export const createOrderHandler = async (req, res, next) => {
  try {
    const { error } = validateOrder(req.body);
    if (error) {
      return res.status(400).json({
        error: 'Validation failed',
        details: error.details.map((d) => d.message),
      });
    }

    const userId = req.user.userId;
    const { items } = req.body;

    const order = await createOrder(userId, items);
    res.status(201).json(order);
  } catch (error) {
    if (error.message.includes('Insufficient stock')) {
      return res.status(400).json({
        error: error.message,
        code: 'INSUFFICIENT_STOCK',
      });
    }
    next(error);
  }
};

export const cancelOrderHandler = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const orderId = parseInt(req.params.id);

    const result = await cancelOrder(orderId, userId);
    res.json(result);
  } catch (error) {
    if (error.message === 'Order not found') {
      return res.status(404).json({ error: error.message });
    }
    if (error.message === 'You can only cancel your own orders') {
      return res.status(403).json({ error: error.message });
    }
    if (error.message.includes('Cannot cancel')) {
      return res.status(400).json({ error: error.message });
    }
    next(error);
  }
};

export const getUserOrdersHandler = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 10, 100);

    const result = await getUserOrders(userId, page, limit);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const getAllOrdersHandler = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 10, 100);

    const result = await getAllOrders(page, limit);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const getOrderDetailsHandler = async (req, res, next) => {
  try {
    const orderId = parseInt(req.params.id);
    const order = await getOrderById(orderId);

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.user_id !== req.user.userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json(order);
  } catch (error) {
    next(error);
  }
};
