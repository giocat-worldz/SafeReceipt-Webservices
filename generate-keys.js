#!/usr/bin/env node

/**
 * Generate secure keys for SafeReceipt Backend
 * Run: node generate-keys.js
 */

import crypto from 'crypto';

console.log('\n🔐 SafeReceipt - Security Keys Generator\n');
console.log('Copy these values to your backend/src/.env file:\n');
console.log('═'.repeat(70));

// JWT Secrets (256 bits = 32 bytes)
const jwtSecret = crypto.randomBytes(32).toString('hex');
const jwtRefreshSecret = crypto.randomBytes(32).toString('hex');

console.log('\n# JWT Configuration');
console.log(`JWT_SECRET=${jwtSecret}`);
console.log(`JWT_REFRESH_SECRET=${jwtRefreshSecret}`);

// Encryption Key (256 bits for AES-256)
const encryptionKey = crypto.randomBytes(32).toString('hex');
const encryptionIV = crypto.randomBytes(16).toString('hex');

console.log('\n# Encryption Configuration');
console.log(`ENCRYPTION_KEY=${encryptionKey}`);
console.log(`ENCRYPTION_IV=${encryptionIV}`);

console.log('\n' + '═'.repeat(70));
console.log('\n✅ Keys generated successfully!');
console.log('⚠️  IMPORTANT: Keep these keys secret and never commit them to Git!\n');
