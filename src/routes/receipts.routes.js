import express from 'express';
import { body, param } from 'express-validator';
import { ReceiptsController } from '../controllers/ReceiptsController.js';
import { authMiddleware, requirePremium } from '../middleware/auth.js';
import { limiter } from '../middleware/rateLimiter.js';

const router = express.Router();

/**
 * @swagger
 * /receipts:
 *   get:
 *     tags: [Receipts]
 *     summary: Get all receipts
 *     description: Retrieve all receipts for the authenticated user
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Number of items per page
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *           enum: [electronics, appliances, furniture, clothing, automotive, healthcare, groceries, entertainment, travel, other]
 *         description: Filter by category
 *     responses:
 *       200:
 *         description: List of receipts
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 receipts:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Receipt'
 *                 total:
 *                   type: integer
 *                   description: Total number of receipts
 *                 page:
 *                   type: integer
 *                   description: Current page
 *                 pages:
 *                   type: integer
 *                   description: Total number of pages
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/', authMiddleware, limiter, ReceiptsController.getReceipts);

/**
 * @swagger
 * /receipts/{id}:
 *   get:
 *     tags: [Receipts]
 *     summary: Get single receipt
 *     description: Retrieve a specific receipt by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Receipt ID
 *     responses:
 *       200:
 *         description: Receipt details
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Receipt'
 *       404:
 *         description: Receipt not found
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
router.get('/:id', 
  authMiddleware, 
  param('id').isUUID(),
  ReceiptsController.getReceipt
);

/**
 * @swagger
 * /receipts:
 *   post:
 *     tags: [Receipts]
 *     summary: Create new receipt
 *     description: Create a new receipt (Premium subscription required)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - merchantName
 *               - category
 *               - amount
 *               - purchaseDate
 *             properties:
 *               merchantName:
 *                 type: string
 *                 description: Name of the merchant
 *                 example: Apple Store
 *               category:
 *                 type: string
 *                 enum: [electronics, appliances, furniture, clothing, automotive, healthcare, groceries, entertainment, travel, other]
 *                 example: electronics
 *               amount:
 *                 type: number
 *                 format: decimal
 *                 description: Purchase amount
 *                 example: 1299.99
 *               currency:
 *                 type: string
 *                 description: Currency code (ISO 4217)
 *                 example: USD
 *               purchaseDate:
 *                 type: string
 *                 format: date-time
 *                 description: Date of purchase
 *                 example: 2025-10-21T10:30:00Z
 *               warrantyEndDate:
 *                 type: string
 *                 format: date-time
 *                 description: Warranty expiration date
 *                 example: 2026-10-21T10:30:00Z
 *               notes:
 *                 type: string
 *                 description: Additional notes
 *                 example: MacBook Pro 16" M3
 *     responses:
 *       201:
 *         description: Receipt created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Receipt created successfully
 *                 receiptId:
 *                   type: string
 *                   format: uuid
 *                 receipt:
 *                   $ref: '#/components/schemas/Receipt'
 *       400:
 *         description: Invalid input
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Premium subscription required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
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

/**
 * @swagger
 * /receipts/{id}:
 *   put:
 *     tags: [Receipts]
 *     summary: Update receipt
 *     description: Update an existing receipt
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Receipt ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               merchantName:
 *                 type: string
 *               category:
 *                 type: string
 *                 enum: [electronics, appliances, furniture, clothing, automotive, healthcare, groceries, entertainment, travel, other]
 *               amount:
 *                 type: number
 *                 format: decimal
 *               currency:
 *                 type: string
 *               purchaseDate:
 *                 type: string
 *                 format: date-time
 *               warrantyEndDate:
 *                 type: string
 *                 format: date-time
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Receipt updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Receipt updated successfully
 *                 receipt:
 *                   $ref: '#/components/schemas/Receipt'
 *       400:
 *         description: Invalid input
 *       404:
 *         description: Receipt not found
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.put('/:id',
  authMiddleware,
  param('id').isUUID(),
  ReceiptsController.updateReceipt
);

/**
 * @swagger
 * /receipts/{id}:
 *   delete:
 *     tags: [Receipts]
 *     summary: Delete receipt
 *     description: Delete a receipt permanently
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Receipt ID
 *     responses:
 *       200:
 *         description: Receipt deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Receipt deleted successfully
 *       404:
 *         description: Receipt not found
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.delete('/:id',
  authMiddleware,
  param('id').isUUID(),
  ReceiptsController.deleteReceipt
);

/**
 * @swagger
 * /receipts/{id}/image:
 *   post:
 *     tags: [Receipts]
 *     summary: Upload receipt image
 *     description: Upload an image for a receipt (Premium subscription required)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Receipt ID
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - image
 *             properties:
 *               image:
 *                 type: string
 *                 format: binary
 *                 description: Receipt image file
 *     responses:
 *       200:
 *         description: Image uploaded successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Image uploaded successfully
 *                 imageUrl:
 *                   type: string
 *                   description: URL of the uploaded image
 *       400:
 *         description: Invalid file format
 *       404:
 *         description: Receipt not found
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Premium subscription required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/:id/image',
  authMiddleware,
  requirePremium,
  param('id').isUUID(),
  ReceiptsController.uploadImage
);

export default router;
