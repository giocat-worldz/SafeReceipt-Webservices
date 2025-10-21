import pool from '../config/database.js';
import { EncryptionService } from '../services/EncryptionService.js';
import { logger } from '../config/logger.js';

export class GDPRController {
  // Export all user data (GDPR Right to Access)
  static async exportData(req, res, next) {
    try {
      const userId = req.user.userId;
      let conn;

      try {
        conn = await pool.getConnection();

        // Get user data
        const users = await conn.query(
          'SELECT id, email, subscription_tier, created_at, last_sync_at FROM users WHERE id = ?',
          [userId]
        );

        if (users.length === 0) {
          return res.status(404).json({ error: 'User not found' });
        }

        // Get all receipts
        const receipts = await conn.query(
          'SELECT * FROM receipts WHERE user_id = ?',
          [userId]
        );

        // Decrypt receipts
        const decryptedReceipts = receipts.map(receipt => {
          try {
            const decryptedData = EncryptionService.decrypt(receipt.encrypted_data);
            return {
              id: receipt.id,
              ...decryptedData,
              createdAt: receipt.created_at,
              updatedAt: receipt.updated_at
            };
          } catch (error) {
            return null;
          }
        }).filter(r => r !== null);

        // Get consent history
        const consents = await conn.query(
          'SELECT * FROM gdpr_consent WHERE user_id = ? ORDER BY created_at DESC',
          [userId]
        );

        // Build export data
        const exportData = {
          exportDate: new Date().toISOString(),
          user: users[0],
          receipts: decryptedReceipts,
          consentHistory: consents,
          statistics: {
            totalReceipts: receipts.length,
            totalSpending: decryptedReceipts.reduce((sum, r) => sum + (parseFloat(r.amount) || 0), 0)
          }
        };

        logger.info(`Data export requested by user ${userId}`);

        // Set headers for file download
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename="safereceipt-data-${userId}-${Date.now()}.json"`);
        
        res.json(exportData);
      } finally {
        if (conn) conn.release();
      }
    } catch (error) {
      next(error);
    }
  }

  // Delete account and all data (GDPR Right to Erasure)
  static async deleteAccount(req, res, next) {
    try {
      const userId = req.user.userId;
      let conn;

      try {
        conn = await pool.getConnection();
        await conn.beginTransaction();

        // Log deletion for audit
        await conn.query(
          `INSERT INTO audit_log (action, user_id, timestamp) VALUES ('ACCOUNT_DELETED', ?, NOW())`,
          [userId]
        );

        // Delete all user data
        await conn.query('DELETE FROM receipts WHERE user_id = ?', [userId]);
        await conn.query('DELETE FROM refresh_tokens WHERE user_id = ?', [userId]);
        await conn.query('DELETE FROM gdpr_consent WHERE user_id = ?', [userId]);
        await conn.query('DELETE FROM subscription_transactions WHERE user_id = ?', [userId]);
        await conn.query('DELETE FROM users WHERE id = ?', [userId]);

        await conn.commit();

        logger.info(`GDPR account deletion completed for user ${userId}`);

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

  // Get consent history
  static async getConsentHistory(req, res, next) {
    try {
      const userId = req.user.userId;
      let conn;

      try {
        conn = await pool.getConnection();
        
        const consents = await conn.query(
          'SELECT * FROM gdpr_consent WHERE user_id = ? ORDER BY created_at DESC',
          [userId]
        );

        res.json({ consents });
      } finally {
        if (conn) conn.release();
      }
    } catch (error) {
      next(error);
    }
  }

  // Update consent preferences
  static async updateConsent(req, res, next) {
    try {
      const userId = req.user.userId;
      const { cloudSync, analytics, marketing } = req.body;
      let conn;

      try {
        conn = await pool.getConnection();

        // Insert new consent record
        await conn.query(
          `INSERT INTO gdpr_consent 
          (user_id, essential, cloud_sync, analytics, marketing, ip_address_hash, created_at)
          VALUES (?, 1, ?, ?, ?, ?, NOW())`,
          [
            userId,
            cloudSync || false,
            analytics || false,
            marketing || false,
            EncryptionService.hash(req.ip)
          ]
        );

        logger.info(`Consent updated for user ${userId}`);

        res.json({ message: 'Consent updated successfully' });
      } finally {
        if (conn) conn.release();
      }
    } catch (error) {
      next(error);
    }
  }
}
