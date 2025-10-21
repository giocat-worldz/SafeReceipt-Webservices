import express from 'express';
import { body } from 'express-validator';
import { SubscriptionController } from '../controllers/SubscriptionController.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

// Validate Apple In-App Purchase receipt
router.post('/validate',
  authMiddleware,
  body('receipt').notEmpty(),
  SubscriptionController.validateReceipt
);

// Get subscription status
router.get('/status', authMiddleware, SubscriptionController.getStatus);

// Apple Server Notifications V2 webhook
router.post('/webhook', SubscriptionController.handleWebhook);

export default router;
