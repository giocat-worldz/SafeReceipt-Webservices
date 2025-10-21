import https from 'https';
import { URL } from 'url';
import pool from '../config/database.js';
import { logger } from '../config/logger.js';
import { config } from '../config/env.js';

export class SubscriptionController {
  // Helper method to make HTTPS POST requests
  static async makeHttpsRequest(url, data) {
    return new Promise((resolve, reject) => {
      const parsedUrl = new URL(url);
      const postData = JSON.stringify(data);

      const options = {
        hostname: parsedUrl.hostname,
        port: parsedUrl.port || 443,
        path: parsedUrl.pathname,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(postData)
        }
      };

      const req = https.request(options, (res) => {
        let responseData = '';

        res.on('data', (chunk) => {
          responseData += chunk;
        });

        res.on('end', () => {
          try {
            const parsedData = JSON.parse(responseData);
            resolve({
              status: res.statusCode,
              data: parsedData
            });
          } catch (error) {
            reject(new Error(`Failed to parse response: ${error.message}`));
          }
        });
      });

      req.on('error', (error) => {
        reject(new Error(`Request failed: ${error.message}`));
      });

      req.write(postData);
      req.end();
    });
  }
  // Validate Apple In-App Purchase receipt
  static async validateReceipt(req, res, next) {
    try {
      const { receipt } = req.body;
      const userId = req.user.userId;

      // Determine environment (sandbox or production)
      const endpoint = config.nodeEnv === 'production'
        ? 'https://buy.itunes.apple.com/verifyReceipt'
        : 'https://sandbox.itunes.apple.com/verifyReceipt';

      // Verify with Apple
      const response = await this.makeHttpsRequest(endpoint, {
        'receipt-data': receipt,
        'password': config.apple.sharedSecret,
        'exclude-old-transactions': true
      });

      const { status, latest_receipt_info } = response.data;

      if (status !== 0) {
        return res.status(400).json({ 
          error: 'Invalid receipt',
          appleStatus: status 
        });
      }

      // Extract subscription info
      const latestReceipt = latest_receipt_info[0];
      const productId = latestReceipt.product_id;
      const expiresDate = new Date(parseInt(latestReceipt.expires_date_ms));
      const transactionId = latestReceipt.transaction_id;

      // Determine tier
      let tier = 'free';
      if (productId.includes('monthly')) tier = 'monthly';
      if (productId.includes('yearly')) tier = 'yearly';

      let conn;
      try {
        conn = await pool.getConnection();

        // Update user subscription
        await conn.query(
          `UPDATE users SET 
            subscription_tier = ?,
            subscription_expires_at = ?,
            apple_transaction_id = ?,
            updated_at = NOW()
          WHERE id = ?`,
          [tier, expiresDate, transactionId, userId]
        );

        // Log transaction
        await conn.query(
          `INSERT INTO subscription_transactions 
          (user_id, transaction_id, product_id, expires_at, created_at)
          VALUES (?, ?, ?, ?, NOW())`,
          [userId, transactionId, productId, expiresDate]
        );

        logger.info(`Subscription validated for user ${userId}: ${tier}`);

        res.json({
          success: true,
          tier,
          expiresAt: expiresDate
        });
      } finally {
        if (conn) conn.release();
      }
    } catch (error) {
      next(error);
    }
  }

  // Get subscription status
  static async getStatus(req, res, next) {
    try {
      const userId = req.user.userId;
      let conn;

      try {
        conn = await pool.getConnection();
        
        const users = await conn.query(
          `SELECT subscription_tier, subscription_expires_at, apple_transaction_id 
           FROM users WHERE id = ?`,
          [userId]
        );

        if (users.length === 0) {
          return res.status(404).json({ error: 'User not found' });
        }

        const user = users[0];
        const isActive = user.subscription_expires_at && 
                        new Date(user.subscription_expires_at) > new Date();

        res.json({
          tier: isActive ? user.subscription_tier : 'free',
          expiresAt: user.subscription_expires_at,
          isActive
        });
      } finally {
        if (conn) conn.release();
      }
    } catch (error) {
      next(error);
    }
  }

  // Handle Apple Server Notifications V2
  static async handleWebhook(req, res, next) {
    try {
      const notification = req.body;
      const { notification_type, data } = notification;

      logger.info(`Apple webhook received: ${notification_type}`);

      let conn;
      try {
        conn = await pool.getConnection();

        switch (notification_type) {
          case 'DID_RENEW':
            // Subscription renewed
            await conn.query(
              `UPDATE users SET subscription_expires_at = ? 
               WHERE apple_transaction_id = ?`,
              [new Date(data.expires_date_ms), data.transaction_id]
            );
            break;

          case 'DID_FAIL_TO_RENEW':
            // Mark as expiring
            logger.warn(`Subscription renewal failed: ${data.transaction_id}`);
            break;

          case 'REFUND':
            // Revoke access
            await conn.query(
              `UPDATE users SET subscription_tier = 'free', subscription_expires_at = NOW()
               WHERE apple_transaction_id = ?`,
              [data.transaction_id]
            );
            break;

          case 'DID_CHANGE_RENEWAL_STATUS':
            // Handle auto-renewal changes
            break;
        }

        res.status(200).send();
      } finally {
        if (conn) conn.release();
      }
    } catch (error) {
      logger.error('Webhook error:', error);
      res.status(200).send(); // Always return 200 to Apple
    }
  }
}
