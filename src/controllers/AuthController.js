import bcrypt from 'bcryptjs';
import { validationResult } from 'express-validator';
import pool from '../config/database.js';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../config/jwt.js';
import { EncryptionService } from '../services/EncryptionService.js';
import { AppError } from '../middleware/errorHandler.js';
import { logger } from '../config/logger.js';

export class AuthController {
  // Register new user
  static async register(req, res, next) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { email, password } = req.body;
      let conn;

      try {
        conn = await pool.getConnection();

        // Check if user already exists
        const existingUser = await conn.query(
          'SELECT id FROM users WHERE email = ?',
          [email]
        );

        if (existingUser.length > 0) {
          return res.status(409).json({ error: 'User already exists' });
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 12);
        const encryptionSalt = EncryptionService.generateSalt();

        // Create user
        const result = await conn.query(
          `INSERT INTO users (email, password_hash, encryption_salt, subscription_tier, created_at) 
           VALUES (?, ?, ?, 'free', NOW())`,
          [email, passwordHash, encryptionSalt]
        );

        const userId = result.insertId.toString();

        // Generate tokens
        const accessToken = generateAccessToken({ 
          sub: userId, 
          email, 
          tier: 'free' 
        });
        const refreshToken = generateRefreshToken({ sub: userId });

        // Save refresh token
        await conn.query(
          'INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 30 DAY))',
          [userId, refreshToken]
        );

        logger.info(`User registered: ${email}`);

        res.status(201).json({
          accessToken,
          refreshToken,
          expiresIn: 900, // 15 minutes
          user: {
            id: userId,
            email,
            tier: 'free'
          }
        });
      } finally {
        if (conn) conn.release();
      }
    } catch (error) {
      next(error);
    }
  }

  // Login
  static async login(req, res, next) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { email, password } = req.body;
      let conn;

      try {
        conn = await pool.getConnection();

        // Find user
        const users = await conn.query(
          'SELECT id, email, password_hash, subscription_tier, subscription_expires_at FROM users WHERE email = ?',
          [email]
        );

        if (users.length === 0) {
          return res.status(401).json({ error: 'Invalid credentials' });
        }

        const user = users[0];

        // Verify password
        const isValid = await bcrypt.compare(password, user.password_hash);
        if (!isValid) {
          return res.status(401).json({ error: 'Invalid credentials' });
        }

        // Check subscription status
        const tier = user.subscription_expires_at && new Date(user.subscription_expires_at) > new Date()
          ? user.subscription_tier
          : 'free';

        // Generate tokens
        const accessToken = generateAccessToken({ 
          sub: user.id.toString(), 
          email: user.email, 
          tier 
        });
        const refreshToken = generateRefreshToken({ sub: user.id.toString() });

        // Save refresh token
        await conn.query(
          'INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 30 DAY))',
          [user.id, refreshToken]
        );

        logger.info(`User logged in: ${email}`);

        res.json({
          accessToken,
          refreshToken,
          expiresIn: 900,
          user: {
            id: user.id.toString(),
            email: user.email,
            tier
          }
        });
      } finally {
        if (conn) conn.release();
      }
    } catch (error) {
      next(error);
    }
  }

  // Refresh token
  static async refreshToken(req, res, next) {
    try {
      const { refreshToken } = req.body;

      if (!refreshToken) {
        return res.status(400).json({ error: 'Refresh token required' });
      }

      // Verify refresh token
      const decoded = verifyRefreshToken(refreshToken);
      let conn;

      try {
        conn = await pool.getConnection();

        // Check if refresh token exists and is valid
        const tokens = await conn.query(
          'SELECT user_id FROM refresh_tokens WHERE token = ? AND expires_at > NOW()',
          [refreshToken]
        );

        if (tokens.length === 0) {
          return res.status(401).json({ error: 'Invalid refresh token' });
        }

        // Get user info
        const users = await conn.query(
          'SELECT id, email, subscription_tier FROM users WHERE id = ?',
          [decoded.sub]
        );

        if (users.length === 0) {
          return res.status(401).json({ error: 'User not found' });
        }

        const user = users[0];

        // Generate new tokens
        const newAccessToken = generateAccessToken({ 
          sub: user.id.toString(), 
          email: user.email, 
          tier: user.subscription_tier 
        });
        const newRefreshToken = generateRefreshToken({ sub: user.id.toString() });

        // Delete old refresh token
        await conn.query('DELETE FROM refresh_tokens WHERE token = ?', [refreshToken]);

        // Save new refresh token
        await conn.query(
          'INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 30 DAY))',
          [user.id, newRefreshToken]
        );

        res.json({
          accessToken: newAccessToken,
          refreshToken: newRefreshToken,
          expiresIn: 900
        });
      } finally {
        if (conn) conn.release();
      }
    } catch (error) {
      next(error);
    }
  }

  // Logout
  static async logout(req, res, next) {
    try {
      const { refreshToken } = req.body;
      let conn;

      try {
        conn = await pool.getConnection();
        
        if (refreshToken) {
          await conn.query('DELETE FROM refresh_tokens WHERE token = ?', [refreshToken]);
        }

        res.json({ message: 'Logged out successfully' });
      } finally {
        if (conn) conn.release();
      }
    } catch (error) {
      next(error);
    }
  }

  // Delete account
  static async deleteAccount(req, res, next) {
    try {
      const userId = req.user.userId;
      let conn;

      try {
        conn = await pool.getConnection();
        await conn.beginTransaction();

        // Delete all user data
        await conn.query('DELETE FROM receipts WHERE user_id = ?', [userId]);
        await conn.query('DELETE FROM refresh_tokens WHERE user_id = ?', [userId]);
        await conn.query('DELETE FROM gdpr_consent WHERE user_id = ?', [userId]);
        await conn.query('DELETE FROM users WHERE id = ?', [userId]);

        await conn.commit();

        logger.info(`Account deleted: User ID ${userId}`);

        res.status(204).send();
      } catch (error) {
        if (conn) await conn.rollback();
        throw error;
      } finally {
        if (conn) conn.release();
      }
    } catch (error) {
      next(error);
    }
  }
}
