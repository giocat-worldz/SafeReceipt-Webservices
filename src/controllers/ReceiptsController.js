import { validationResult } from 'express-validator';
import pool from '../config/database.js';
import { EncryptionService } from '../services/EncryptionService.js';
import { logger } from '../config/logger.js';

export class ReceiptsController {
  // Get all receipts for user
  static async getReceipts(req, res, next) {
    try {
      const userId = req.user.userId;
      const { category, startDate, endDate } = req.query;
      let conn;

      try {
        conn = await pool.getConnection();
        
        let query = 'SELECT * FROM receipts WHERE user_id = ? AND is_deleted = 0';
        const params = [userId];

        if (category) {
          query += ' AND category = ?';
          params.push(category);
        }

        if (startDate && endDate) {
          query += ' AND purchase_date BETWEEN ? AND ?';
          params.push(startDate, endDate);
        }

        query += ' ORDER BY purchase_date DESC';

        const receipts = await conn.query(query, params);

        // Decrypt receipts
        const decryptedReceipts = receipts.map(receipt => {
          try {
            const decryptedData = EncryptionService.decrypt(receipt.encrypted_data);
            return {
              id: receipt.id,
              ...decryptedData,
              createdAt: receipt.created_at,
              updatedAt: receipt.updated_at,
              syncedAt: receipt.synced_at
            };
          } catch (error) {
            logger.error(`Failed to decrypt receipt ${receipt.id}`);
            return null;
          }
        }).filter(r => r !== null);

        res.json({ receipts: decryptedReceipts });
      } finally {
        if (conn) conn.release();
      }
    } catch (error) {
      next(error);
    }
  }

  // Get single receipt
  static async getReceipt(req, res, next) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const userId = req.user.userId;
      let conn;

      try {
        conn = await pool.getConnection();
        
        const receipts = await conn.query(
          'SELECT * FROM receipts WHERE id = ? AND user_id = ? AND is_deleted = 0',
          [id, userId]
        );

        if (receipts.length === 0) {
          return res.status(404).json({ error: 'Receipt not found' });
        }

        const receipt = receipts[0];
        const decryptedData = EncryptionService.decrypt(receipt.encrypted_data);

        res.json({
          id: receipt.id,
          ...decryptedData,
          createdAt: receipt.created_at,
          updatedAt: receipt.updated_at
        });
      } finally {
        if (conn) conn.release();
      }
    } catch (error) {
      next(error);
    }
  }

  // Create receipt
  static async createReceipt(req, res, next) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const userId = req.user.userId;
      const receiptData = req.body;
      let conn;

      try {
        conn = await pool.getConnection();

        // Encrypt receipt data
        const encryptedData = EncryptionService.encrypt(receiptData);

        // Insert receipt
        const result = await conn.query(
          `INSERT INTO receipts (
            id, user_id, encrypted_data, category, merchant_name, 
            amount, purchase_date, has_warranty, warranty_expiry_date,
            created_at, updated_at
          ) VALUES (UUID(), ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
          [
            userId,
            encryptedData,
            receiptData.category,
            receiptData.merchantName,
            receiptData.amount,
            receiptData.purchaseDate,
            receiptData.hasWarranty || false,
            receiptData.warrantyExpiryDate || null
          ]
        );

        const receiptId = result.insertId;

        logger.info(`Receipt created: ${receiptId} for user ${userId}`);

        res.status(201).json({
          id: receiptId,
          ...receiptData,
          createdAt: new Date()
        });
      } finally {
        if (conn) conn.release();
      }
    } catch (error) {
      next(error);
    }
  }

  // Update receipt
  static async updateReceipt(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.user.userId;
      const receiptData = req.body;
      let conn;

      try {
        conn = await pool.getConnection();

        // Check if receipt exists
        const existing = await conn.query(
          'SELECT id FROM receipts WHERE id = ? AND user_id = ?',
          [id, userId]
        );

        if (existing.length === 0) {
          return res.status(404).json({ error: 'Receipt not found' });
        }

        // Encrypt updated data
        const encryptedData = EncryptionService.encrypt(receiptData);

        await conn.query(
          `UPDATE receipts SET 
            encrypted_data = ?,
            category = ?,
            merchant_name = ?,
            amount = ?,
            updated_at = NOW()
          WHERE id = ? AND user_id = ?`,
          [
            encryptedData,
            receiptData.category,
            receiptData.merchantName,
            receiptData.amount,
            id,
            userId
          ]
        );

        res.json({ message: 'Receipt updated successfully' });
      } finally {
        if (conn) conn.release();
      }
    } catch (error) {
      next(error);
    }
  }

  // Delete receipt (soft delete)
  static async deleteReceipt(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.user.userId;
      let conn;

      try {
        conn = await pool.getConnection();

        const result = await conn.query(
          'UPDATE receipts SET is_deleted = 1, updated_at = NOW() WHERE id = ? AND user_id = ?',
          [id, userId]
        );

        if (result.affectedRows === 0) {
          return res.status(404).json({ error: 'Receipt not found' });
        }

        logger.info(`Receipt deleted: ${id}`);

        res.status(204).send();
      } finally {
        if (conn) conn.release();
      }
    } catch (error) {
      next(error);
    }
  }

  // Upload image (placeholder - would integrate with S3)
  static async uploadImage(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.user.userId;

      // TODO: Implement S3 upload
      // For now, just return success
      res.json({
        message: 'Image upload endpoint - to be implemented with S3',
        receiptId: id
      });
    } catch (error) {
      next(error);
    }
  }
}
