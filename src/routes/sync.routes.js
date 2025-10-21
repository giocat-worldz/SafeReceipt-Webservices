import express from 'express';
import { SyncController } from '../controllers/SyncController.js';
import { authMiddleware, requirePremium } from '../middleware/auth.js';
import { limiter } from '../middleware/rateLimiter.js';

const router = express.Router();

// Pull changes from server
router.post('/pull', authMiddleware, requirePremium, limiter, SyncController.pull);

// Push changes to server
router.post('/push', authMiddleware, requirePremium, limiter, SyncController.push);

// Get sync status
router.get('/status', authMiddleware, SyncController.getStatus);

export default router;
