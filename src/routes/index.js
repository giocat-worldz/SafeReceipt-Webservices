import express from 'express';
import authRoutes from './auth.routes.js';
import receiptsRoutes from './receipts.routes.js';
import syncRoutes from './sync.routes.js';
import subscriptionRoutes from './subscription.routes.js';
import gdprRoutes from './gdpr.routes.js';

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/receipts', receiptsRoutes);
router.use('/sync', syncRoutes);
router.use('/subscription', subscriptionRoutes);
router.use('/gdpr', gdprRoutes);

export default router;
