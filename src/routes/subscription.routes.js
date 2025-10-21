import express from 'express';
import { body } from 'express-validator';
import { SubscriptionController } from '../controllers/SubscriptionController.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

/**
 * @swagger
 * /subscription/validate:
 *   post:
 *     tags: [Subscription]
 *     summary: Validate Apple In-App Purchase
 *     description: Validate an Apple In-App Purchase receipt and activate premium subscription
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - receipt
 *             properties:
 *               receipt:
 *                 type: string
 *                 description: Base64 encoded Apple receipt data
 *                 example: MIITtgYJKoZIhvcNAQcCoIITpzCCE6MCAQExCzAJ...
 *     responses:
 *       200:
 *         description: Receipt validated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Subscription activated successfully
 *                 subscription:
 *                   $ref: '#/components/schemas/Subscription'
 *       400:
 *         description: Invalid or expired receipt
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/validate',
  authMiddleware,
  body('receipt').notEmpty(),
  SubscriptionController.validateReceipt
);

/**
 * @swagger
 * /subscription/status:
 *   get:
 *     tags: [Subscription]
 *     summary: Get subscription status
 *     description: Retrieve the current subscription status for the authenticated user
 *     responses:
 *       200:
 *         description: Subscription status retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Subscription'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/status', authMiddleware, SubscriptionController.getStatus);

/**
 * @swagger
 * /subscription/webhook:
 *   post:
 *     tags: [Subscription]
 *     summary: Apple Server Notifications webhook
 *     description: Webhook endpoint for Apple Server Notifications V2 (for internal use only)
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             description: Apple Server Notification payload
 *     responses:
 *       200:
 *         description: Webhook processed successfully
 *       400:
 *         description: Invalid webhook data
 */
router.post('/webhook', SubscriptionController.handleWebhook);

export default router;
