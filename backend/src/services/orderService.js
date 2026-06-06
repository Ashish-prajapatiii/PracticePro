import { query, transaction } from '../config/database.js';
import { updateProductStock, restoreProductStock } from './productService.js';
import logger from '../utils/logger.js';

export const createOrder = async (userId, items) => {
  return await transaction(async (client) => {
    let totalAmountInPaise = 0;
    const orderItems = [];

    console.log('=== Creating Order ===');
    console.log('User ID:', userId);
    console.log('Items:', JSON.stringify(items, null, 2));

    // First, validate and lock products
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const product = await updateProductStock(
        item.product_id,
        item.quantity,
        client,
      );

      const productPriceInPaise = parseInt(product.price);
      const quantity = parseInt(item.quantity);
      const itemTotalInPaise = productPriceInPaise * quantity;
      totalAmountInPaise = totalAmountInPaise + itemTotalInPaise;

      orderItems.push({
        product_id: parseInt(item.product_id),
        quantity: quantity,
        unit_price: productPriceInPaise,
        total_price: itemTotalInPaise,
      });
    }

    // Create order
    const orderResult = await client.query(
      `INSERT INTO orders (user_id, total_amount, status) 
             VALUES ($1, $2, 'COMPLETED') 
             RETURNING id, user_id, total_amount, status, created_at`,
      [userId, totalAmountInPaise],
    );

    const order = orderResult.rows[0];

    // Create order items
    for (const item of orderItems) {
      await client.query(
        `INSERT INTO order_items (order_id, product_id, quantity, unit_price, total_price) 
                 VALUES ($1, $2, $3, $4, $5)`,
        [
          order.id,
          item.product_id,
          item.quantity,
          item.unit_price,
          item.total_price,
        ],
      );
    }

    logger.info(
      `Order created: ID ${order.id} by User ${userId}, Total: ₹${(totalAmountInPaise / 100).toFixed(2)}`,
    );

    // Return complete order with items
    return {
      id: order.id,
      user_id: order.user_id,
      total_amount: (order.total_amount / 100).toFixed(2),
      status: order.status,
      created_at: order.created_at,
      items: orderItems.map((item) => ({
        product_id: item.product_id,
        quantity: item.quantity,
        unit_price: (item.unit_price / 100).toFixed(2),
        total_price: (item.total_price / 100).toFixed(2),
      })),
    };
  });
};

export const cancelOrder = async (orderId, userId) => {
  return await transaction(async (client) => {
    const orderResult = await client.query(
      `SELECT id, user_id, status, total_amount 
             FROM orders 
             WHERE id = $1 
             FOR UPDATE`,
      [orderId],
    );

    if (orderResult.rows.length === 0) {
      throw new Error('Order not found');
    }

    const order = orderResult.rows[0];

    if (order.user_id !== userId) {
      throw new Error('You can only cancel your own orders');
    }

    if (order.status === 'CANCELLED') {
      throw new Error('Order is already cancelled');
    }

    if (order.status !== 'COMPLETED') {
      throw new Error(`Cannot cancel order with status: ${order.status}`);
    }

    const itemsResult = await client.query(
      'SELECT product_id, quantity FROM order_items WHERE order_id = $1',
      [orderId],
    );

    for (const item of itemsResult.rows) {
      await restoreProductStock(item.product_id, item.quantity, client);
    }

    await client.query(
      `UPDATE orders 
             SET status = 'CANCELLED', cancelled_at = CURRENT_TIMESTAMP 
             WHERE id = $1`,
      [orderId],
    );

    logger.info(`Order cancelled: ID ${orderId} by User ${userId}`);

    return {
      id: order.id,
      status: 'CANCELLED',
      cancelled_at: new Date().toISOString(),
      message: 'Order cancelled successfully',
    };
  });
};

export const getOrderById = async (orderId, client = null) => {
  try {
    let order;
    let items;

    if (client) {
      const orderResult = await client.query(
        `SELECT o.*, u.name as user_name, u.email as user_email
                 FROM orders o
                 JOIN users u ON o.user_id = u.id
                 WHERE o.id = $1`,
        [orderId],
      );

      if (orderResult.rows.length === 0) {
        return null;
      }

      order = orderResult.rows[0];

      const itemsResult = await client.query(
        `SELECT oi.*, p.name as product_name
                 FROM order_items oi
                 JOIN products p ON oi.product_id = p.id
                 WHERE oi.order_id = $1`,
        [orderId],
      );
      items = itemsResult.rows;
    } else {
      const orderResult = await query(
        `SELECT o.*, u.name as user_name, u.email as user_email
                 FROM orders o
                 JOIN users u ON o.user_id = u.id
                 WHERE o.id = $1`,
        [orderId],
      );

      if (orderResult.rows.length === 0) {
        return null;
      }

      order = orderResult.rows[0];

      const itemsResult = await query(
        `SELECT oi.*, p.name as product_name
                 FROM order_items oi
                 JOIN products p ON oi.product_id = p.id
                 WHERE oi.order_id = $1`,
        [orderId],
      );
      items = itemsResult.rows;
    }

    return {
      ...order,
      total_amount: (order.total_amount / 100).toFixed(2),
      items: items.map((item) => ({
        id: item.id,
        product_id: item.product_id,
        product_name: item.product_name,
        quantity: item.quantity,
        unit_price: (item.unit_price / 100).toFixed(2),
        total_price: (item.total_price / 100).toFixed(2),
      })),
    };
  } catch (error) {
    console.error('Error in getOrderById:', error);
    throw error;
  }
};

export const getUserOrders = async (userId, page = 1, limit = 10) => {
  const offset = (page - 1) * limit;

  // Get orders with pagination
  const ordersQuery = `
        SELECT id, total_amount, status, created_at, cancelled_at
        FROM orders
        WHERE user_id = $1
        ORDER BY created_at DESC
        LIMIT $2 OFFSET $3
    `;

  const countQuery = `
        SELECT COUNT(*) 
        FROM orders 
        WHERE user_id = $1
    `;

  const [ordersResult, countResult] = await Promise.all([
    query(ordersQuery, [userId, limit, offset]),
    query(countQuery, [userId]),
  ]);

  // For each order, fetch its items
  const orders = await Promise.all(
    ordersResult.rows.map(async (order) => {
      const itemsResult = await query(
        `SELECT oi.*, p.name as product_name
                 FROM order_items oi
                 JOIN products p ON oi.product_id = p.id
                 WHERE oi.order_id = $1`,
        [order.id],
      );

      return {
        id: order.id,
        total_amount: (order.total_amount / 100).toFixed(2),
        status: order.status,
        created_at: order.created_at,
        cancelled_at: order.cancelled_at,
        item_count: itemsResult.rows.length,
        items: itemsResult.rows.map((item) => ({
          product_id: item.product_id,
          product_name: item.product_name,
          quantity: item.quantity,
          unit_price: (item.unit_price / 100).toFixed(2),
          total_price: (item.total_price / 100).toFixed(2),
        })),
      };
    }),
  );

  return {
    orders: orders,
    pagination: {
      page,
      limit,
      total: parseInt(countResult.rows[0].count),
      totalPages: Math.ceil(parseInt(countResult.rows[0].count) / limit),
    },
  };
};

export const getAllOrders = async (page = 1, limit = 10) => {
  const offset = (page - 1) * limit;

  const ordersQuery = `
        SELECT o.id, o.user_id, o.total_amount, o.status, o.created_at, 
               o.cancelled_at, u.name as user_name, u.email as user_email
        FROM orders o
        JOIN users u ON o.user_id = u.id
        ORDER BY o.created_at DESC
        LIMIT $1 OFFSET $2
    `;

  const countQuery = `SELECT COUNT(*) FROM orders`;

  const [ordersResult, countResult] = await Promise.all([
    query(ordersQuery, [limit, offset]),
    query(countQuery),
  ]);

  const orders = await Promise.all(
    ordersResult.rows.map(async (order) => {
      const itemsResult = await query(
        `SELECT oi.*, p.name as product_name
                 FROM order_items oi
                 JOIN products p ON oi.product_id = p.id
                 WHERE oi.order_id = $1`,
        [order.id],
      );

      return {
        ...order,
        total_amount: (order.total_amount / 100).toFixed(2),
        items: itemsResult.rows.map((item) => ({
          product_id: item.product_id,
          product_name: item.product_name,
          quantity: item.quantity,
          unit_price: (item.unit_price / 100).toFixed(2),
          total_price: (item.total_price / 100).toFixed(2),
        })),
      };
    }),
  );

  return {
    orders: orders,
    pagination: {
      page,
      limit,
      total: parseInt(countResult.rows[0].count),
      totalPages: Math.ceil(parseInt(countResult.rows[0].count) / limit),
    },
  };
};
