import express from 'express';
import { body } from 'express-validator';
import { AuthController } from '../controllers/AuthController.js';
import { strictLimiter } from '../middleware/rateLimiter.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

// Register
router.post('/register', 
  strictLimiter,
  [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
  ],
  AuthController.register
);

// Login
router.post('/login',
  strictLimiter,
  [
    body('email').isEmail().normalizeEmail(),
    body('password').notEmpty()
  ],
  AuthController.login
);

// Refresh token
router.post('/refresh-token',
  body('refreshToken').notEmpty(),
  AuthController.refreshToken
);

// Logout
router.post('/logout', authMiddleware, AuthController.logout);

// Delete account
router.delete('/account', authMiddleware, AuthController.deleteAccount);

export default router;
