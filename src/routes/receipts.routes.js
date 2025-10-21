import express from 'express';
import { body, param } from 'express-validator';
import { ReceiptsController } from '../controllers/ReceiptsController.js';
import { authMiddleware, requirePremium } from '../middleware/auth.js';
import { limiter } from '../middleware/rateLimiter.js';

const router = express.Router();

// Get all receipts
router.get('/', authMiddleware, limiter, ReceiptsController.getReceipts);

// Get single receipt
router.get('/:id', 
  authMiddleware, 
  param('id').isUUID(),
  ReceiptsController.getReceipt
);

// Create receipt
router.post('/',
  authMiddleware,
  requirePremium,
  [
    body('merchantName').notEmpty().trim(),
    body('category').isIn(['electronics', 'appliances', 'furniture', 'clothing', 'automotive', 'healthcare', 'groceries', 'entertainment', 'travel', 'other']),
    body('amount').isDecimal(),
    body('currency').optional().isISO4217(),
    body('purchaseDate').isISO8601()
  ],
  ReceiptsController.createReceipt
);

// Update receipt
router.put('/:id',
  authMiddleware,
  param('id').isUUID(),
  ReceiptsController.updateReceipt
);

// Delete receipt
router.delete('/:id',
  authMiddleware,
  param('id').isUUID(),
  ReceiptsController.deleteReceipt
);

// Upload image
router.post('/:id/image',
  authMiddleware,
  requirePremium,
  param('id').isUUID(),
  ReceiptsController.uploadImage
);

export default router;
