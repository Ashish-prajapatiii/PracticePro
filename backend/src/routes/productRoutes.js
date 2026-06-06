import express from 'express';
import {
  createProductHandler,
  getProductsHandler,
  getProductHandler,
  deleteProductHandler,
} from '../controllers/productController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

router.post('/', authenticateToken, createProductHandler);
router.get('/', getProductsHandler);
router.get('/:id', getProductHandler);
router.delete('/:id', authenticateToken, deleteProductHandler);

export default router;
