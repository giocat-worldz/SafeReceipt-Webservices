import crypto from 'crypto';
import { config } from '../config/env.js';

const ALGORITHM = 'aes-256-gcm';
const KEY = config.encryption.key 
  ? Buffer.from(config.encryption.key, 'hex') 
  : crypto.randomBytes(32);

export class EncryptionService {
  // Encrypt data (receipts, sensitive info)
  static encrypt(data) {
    try {
      const iv = crypto.randomBytes(16);
      const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);
      
      const encrypted = Buffer.concat([
        cipher.update(JSON.stringify(data), 'utf8'),
        cipher.final()
      ]);
      
      const authTag = cipher.getAuthTag();
      
      // Combine IV + authTag + encrypted data
      return Buffer.concat([iv, authTag, encrypted]).toString('base64');
    } catch (error) {
      throw new Error('Encryption failed: ' + error.message);
    }
  }

  // Decrypt data
  static decrypt(encryptedData) {
    try {
      const buffer = Buffer.from(encryptedData, 'base64');
      
      const iv = buffer.slice(0, 16);
      const authTag = buffer.slice(16, 32);
      const encrypted = buffer.slice(32);
      
      const decipher = crypto.createDecipheriv(ALGORITHM, KEY, iv);
      decipher.setAuthTag(authTag);
      
      const decrypted = Buffer.concat([
        decipher.update(encrypted),
        decipher.final()
      ]);
      
      return JSON.parse(decrypted.toString('utf8'));
    } catch (error) {
      throw new Error('Decryption failed: ' + error.message);
    }
  }

  // Hash sensitive data (for GDPR compliance)
  static hash(data) {
    return crypto.createHash('sha256').update(data).digest('hex');
  }

  // Generate random salt
  static generateSalt() {
    return crypto.randomBytes(32).toString('hex');
  }
}
