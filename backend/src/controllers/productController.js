import {
  createProduct,
  getProducts,
  getProductById,
  softDeleteProduct,
} from '../services/productService.js';
import { validateProduct } from '../utils/validation.js';

export const createProductHandler = async (req, res, next) => {
  try {
    console.log('Received product data:', req.body);

    const { error } = validateProduct(req.body);
    if (error) {
      return res.status(400).json({
        error: 'Validation failed',
        details: error.details.map((d) => d.message),
      });
    }

    const product = await createProduct(req.body);

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      product,
    });
  } catch (error) {
    console.error('Create product error:', error);
    next(error);
  }
};

export const getProductsHandler = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 10, 100);
    const includeOutOfStock = req.query.include_out_of_stock === 'true';

    const result = await getProducts(page, limit, includeOutOfStock);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const getProductHandler = async (req, res, next) => {
  try {
    const product = await getProductById(req.params.id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json(product);
  } catch (error) {
    next(error);
  }
};

export const deleteProductHandler = async (req, res, next) => {
  try {
    const product = await softDeleteProduct(req.params.id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json({ message: 'Product deleted successfully', product });
  } catch (error) {
    next(error);
  }
};
