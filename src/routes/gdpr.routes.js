import express from 'express';
import { GDPRController } from '../controllers/GDPRController.js';
import { authMiddleware } from '../middleware/auth.js';
import { strictLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

/**
 * @swagger
 * /gdpr/export:
 *   get:
 *     tags: [GDPR]
 *     summary: Export all user data
 *     description: Export all personal data (GDPR Right to Access - Article 15)
 *     responses:
 *       200:
 *         description: User data exported successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *                 receipts:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Receipt'
 *                 subscription:
 *                   $ref: '#/components/schemas/Subscription'
 *                 exportDate:
 *                   type: string
 *                   format: date-time
 *                   description: Timestamp of data export
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       429:
 *         description: Too many requests
 */
router.get('/export', authMiddleware, strictLimiter, GDPRController.exportData);

/**
 * @swagger
 * /gdpr/delete-account:
 *   delete:
 *     tags: [GDPR]
 *     summary: Delete account and all data
 *     description: Permanently delete user account and all associated data (GDPR Right to Erasure - Article 17)
 *     responses:
 *       200:
 *         description: Account and all data deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: All data has been permanently deleted
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       429:
 *         description: Too many requests
 */
router.delete('/delete-account', authMiddleware, strictLimiter, GDPRController.deleteAccount);

/**
 * @swagger
 * /gdpr/consent-history:
 *   get:
 *     tags: [GDPR]
 *     summary: Get consent history
 *     description: Retrieve the history of user consent preferences
 *     responses:
 *       200:
 *         description: Consent history retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 consents:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       type:
 *                         type: string
 *                         description: Type of consent
 *                       granted:
 *                         type: boolean
 *                         description: Whether consent was granted
 *                       timestamp:
 *                         type: string
 *                         format: date-time
 *                         description: When consent was given/revoked
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/consent-history', authMiddleware, GDPRController.getConsentHistory);

/**
 * @swagger
 * /gdpr/update-consent:
 *   put:
 *     tags: [GDPR]
 *     summary: Update consent preferences
 *     description: Update user consent preferences for data processing
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               marketing:
 *                 type: boolean
 *                 description: Consent for marketing communications
 *               analytics:
 *                 type: boolean
 *                 description: Consent for analytics and usage data
 *               dataSharing:
 *                 type: boolean
 *                 description: Consent for data sharing with third parties
 *     responses:
 *       200:
 *         description: Consent preferences updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Consent preferences updated successfully
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.put('/update-consent', authMiddleware, GDPRController.updateConsent);

export default router;
