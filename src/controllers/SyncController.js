import pool from '../config/database.js';
import { EncryptionService } from '../services/EncryptionService.js';
import { logger } from '../config/logger.js';

export class SyncController {
  // Pull changes from server
  static async pull(req, res, next) {
    try {
      const userId = req.user.userId;
      const { since } = req.body; // ISO date string
      let conn;

      try {
        conn = await pool.getConnection();
        
        let query = 'SELECT * FROM receipts WHERE user_id = ?';
        const params = [userId];

        if (since) {
          query += ' AND updated_at > ?';
          params.push(since);
        }

        query += ' ORDER BY updated_at DESC';

        const receipts = await conn.query(query, params);

        // Decrypt receipts
        const decryptedReceipts = receipts.map(receipt => {
          try {
            const decryptedData = EncryptionService.decrypt(receipt.encrypted_data);
            return {
              id: receipt.id,
              ...decryptedData,
              updatedAt: receipt.updated_at,
              isDeleted: receipt.is_deleted === 1
            };
          } catch (error) {
            logger.error(`Failed to decrypt receipt ${receipt.id}`);
            return null;
          }
        }).filter(r => r !== null);

        await conn.query(
          'UPDATE users SET last_sync_at = NOW() WHERE id = ?',
          [userId]
        );

        res.json({
          receipts: decryptedReceipts,
          syncedAt: new Date().toISOString()
        });
      } finally {
        if (conn) conn.release();
      }
    } catch (error) {
      next(error);
    }
  }

  // Push changes to server
  static async push(req, res, next) {
    try {
      const userId = req.user.userId;
      const { receipts } = req.body;
      let conn;

      try {
        conn = await pool.getConnection();
        await conn.beginTransaction();

        for (const receipt of receipts) {
          const encryptedData = EncryptionService.encrypt(receipt);

          // Upsert receipt
          await conn.query(
            `INSERT INTO receipts (
              id, user_id, encrypted_data, category, merchant_name,
              amount, purchase_date, has_warranty, warranty_expiry_date,
              is_deleted, created_at, updated_at, synced_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
            ON DUPLICATE KEY UPDATE
              encrypted_data = VALUES(encrypted_data),
              category = VALUES(category),
              merchant_name = VALUES(merchant_name),
              amount = VALUES(amount),
              is_deleted = VALUES(is_deleted),
              updated_at = VALUES(updated_at),
              synced_at = NOW()`,
            [
              receipt.id,
              userId,
              encryptedData,
              receipt.category,
              receipt.merchantName,
              receipt.amount,
              receipt.purchaseDate,
              receipt.hasWarranty || false,
              receipt.warrantyExpiryDate || null,
              receipt.isDeleted || false,
              receipt.createdAt,
              receipt.updatedAt
            ]
          );
        }

        await conn.query(
          'UPDATE users SET last_sync_at = NOW() WHERE id = ?',
          [userId]
        );

        await conn.commit();

        logger.info(`Synced ${receipts.length} receipts for user ${userId}`);

        res.json({
          message: 'Sync successful',
          synced: receipts.length,
          syncedAt: new Date().toISOString()
        });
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

  // Get sync status
  static async getStatus(req, res, next) {
    try {
      const userId = req.user.userId;
      let conn;

      try {
        conn = await pool.getConnection();
        
        const users = await conn.query(
          'SELECT last_sync_at FROM users WHERE id = ?',
          [userId]
        );

        if (users.length === 0) {
          return res.status(404).json({ error: 'User not found' });
        }

        res.json({
          lastSyncAt: users[0].last_sync_at,
          status: 'idle'
        });
      } finally {
        if (conn) conn.release();
      }
    } catch (error) {
      next(error);
    }
  }
}
