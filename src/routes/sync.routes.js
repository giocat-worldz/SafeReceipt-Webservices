import express from 'express';
import { SyncController } from '../controllers/SyncController.js';
import { authMiddleware, requirePremium } from '../middleware/auth.js';
import { limiter } from '../middleware/rateLimiter.js';

const router = express.Router();

/**
 * @swagger
 * /sync/pull:
 *   post:
 *     tags: [Sync]
 *     summary: Pull changes from server
 *     description: Retrieve all changes from the server since last sync (Premium subscription required)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               lastSyncTimestamp:
 *                 type: string
 *                 format: date-time
 *                 description: Timestamp of the last successful sync
 *                 example: 2025-10-20T10:30:00Z
 *     responses:
 *       200:
 *         description: Changes retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 changes:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Receipt'
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *                   description: Server timestamp
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Premium subscription required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/pull', authMiddleware, requirePremium, limiter, SyncController.pull);

/**
 * @swagger
 * /sync/push:
 *   post:
 *     tags: [Sync]
 *     summary: Push changes to server
 *     description: Send local changes to the server (Premium subscription required)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - changes
 *             properties:
 *               changes:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     action:
 *                       type: string
 *                       enum: [create, update, delete]
 *                       description: Type of change
 *                     receipt:
 *                       $ref: '#/components/schemas/Receipt'
 *     responses:
 *       200:
 *         description: Changes pushed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Changes synced successfully
 *                 conflicts:
 *                   type: array
 *                   items:
 *                     type: object
 *                   description: Any conflicts that need resolution
 *       400:
 *         description: Invalid data
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Premium subscription required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/push', authMiddleware, requirePremium, limiter, SyncController.push);

/**
 * @swagger
 * /sync/status:
 *   get:
 *     tags: [Sync]
 *     summary: Get sync status
 *     description: Retrieve the current synchronization status
 *     responses:
 *       200:
 *         description: Sync status retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SyncStatus'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/status', authMiddleware, SyncController.getStatus);

export default router;
