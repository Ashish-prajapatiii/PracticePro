import { query } from '../config/database.js';
import logger from '../utils/logger.js';

export const createProduct = async (productData) => {
  const { name, price, stock } = productData;

  // Convert rupees to paise (multiply by 100)
  const priceInPaise = Math.round(parseFloat(price) * 100);
  const productStock = parseInt(stock);

  console.log(
    `Creating product: ${name}, Price: ₹${price} (${priceInPaise} paise), Stock: ${productStock}`,
  );

  const result = await query(
    `INSERT INTO products (name, price, stock) 
         VALUES ($1, $2, $3) 
         RETURNING id, name, price, stock, created_at, updated_at`,
    [name.trim(), priceInPaise, productStock],
  );

  // Convert back to rupees for response
  const product = result.rows[0];
  product.price = (product.price / 100).toFixed(2);

  logger.info(`Product created: ${name} (ID: ${product.id})`);
  return product;
};

export const getProducts = async (
  page = 1,
  limit = 10,
  includeOutOfStock = false,
) => {
  const offset = (page - 1) * limit;

  let stockCondition = '';
  if (!includeOutOfStock) {
    stockCondition = 'AND stock > 0 AND is_deleted = false';
  } else {
    stockCondition = 'AND is_deleted = false';
  }

  const dataQuery = `
        SELECT id, name, price, stock, created_at, updated_at
        FROM products 
        WHERE is_deleted = false ${includeOutOfStock ? '' : 'AND stock > 0'}
        ORDER BY created_at DESC
        LIMIT $1 OFFSET $2
    `;

  const countQuery = `
        SELECT COUNT(*) 
        FROM products 
        WHERE is_deleted = false ${includeOutOfStock ? '' : 'AND stock > 0'}
    `;

  const [dataResult, countResult] = await Promise.all([
    query(dataQuery, [limit, offset]),
    query(countQuery),
  ]);

  // Convert prices from paise to rupees
  const products = dataResult.rows.map((product) => ({
    ...product,
    price: (product.price / 100).toFixed(2),
  }));

  return {
    products: products,
    pagination: {
      page,
      limit,
      total: parseInt(countResult.rows[0].count),
      totalPages: Math.ceil(parseInt(countResult.rows[0].count) / limit),
    },
  };
};

export const getProductById = async (id) => {
  const result = await query(
    'SELECT id, name, price, stock FROM products WHERE id = $1 AND is_deleted = false',
    [id],
  );

  if (result.rows[0]) {
    // Convert price from paise to rupees
    result.rows[0].price = (result.rows[0].price / 100).toFixed(2);
  }

  return result.rows[0];
};

export const updateProductStock = async (productId, quantity, client) => {
  // Use row-level locking to prevent race conditions
  const result = await client.query(
    `SELECT id, name, price, stock FROM products 
         WHERE id = $1 AND is_deleted = false 
         FOR UPDATE`,
    [productId],
  );

  if (result.rows.length === 0) {
    throw new Error(`Product ${productId} not found`);
  }

  const product = result.rows[0];
  const requestedQty = parseInt(quantity);
  const currentStock = parseInt(product.stock);
  const newStock = currentStock - requestedQty;

  console.log(`Product ${product.name}:`, {
    priceInPaise: product.price,
    currentStock: currentStock,
    requestedQty: requestedQty,
    newStock: newStock,
  });

  if (newStock < 0) {
    throw new Error(
      `Insufficient stock for product ${product.name}. Available: ${currentStock}, Requested: ${requestedQty}`,
    );
  }

  await client.query('UPDATE products SET stock = $1 WHERE id = $2', [
    newStock,
    productId,
  ]);

  // Return product with price in paise (for calculation)
  return {
    ...product,
    price: parseInt(product.price), // Keep as integer for calculation
  };
};

export const restoreProductStock = async (productId, quantity, client) => {
  const requestedQty = parseInt(quantity);
  await client.query(
    'UPDATE products SET stock = stock + $1 WHERE id = $2 AND is_deleted = false',
    [requestedQty, productId],
  );
};

export const softDeleteProduct = async (id) => {
  const result = await query(
    'UPDATE products SET is_deleted = true WHERE id = $1 RETURNING id, name',
    [id],
  );

  if (result.rows.length > 0) {
    logger.info(`Product soft deleted: ${result.rows[0].name} (ID: ${id})`);
    return result.rows[0];
  }
  return null;
};
