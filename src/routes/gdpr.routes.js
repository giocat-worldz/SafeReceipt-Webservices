import express from 'express';
import { GDPRController } from '../controllers/GDPRController.js';
import { authMiddleware } from '../middleware/auth.js';
import { strictLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

// Export all user data (GDPR Right to Access)
router.get('/export', authMiddleware, strictLimiter, GDPRController.exportData);

// Delete account and all data (GDPR Right to Erasure)
router.delete('/delete-account', authMiddleware, strictLimiter, GDPRController.deleteAccount);

// Get consent history
router.get('/consent-history', authMiddleware, GDPRController.getConsentHistory);

// Update consent preferences
router.put('/update-consent', authMiddleware, GDPRController.updateConsent);

export default router;
