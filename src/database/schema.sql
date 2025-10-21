-- SafeReceipt Database Schema for MariaDB
-- Version: 1.0.0
-- Created: 2025-10-20

-- Create database
CREATE DATABASE IF NOT EXISTS safereceipt_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE safereceipt_db;

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    apple_id VARCHAR(255) NULL UNIQUE,
    encryption_salt VARCHAR(64) NOT NULL,
    subscription_tier ENUM('free', 'monthly', 'yearly') DEFAULT 'free',
    subscription_expires_at DATETIME NULL,
    apple_transaction_id VARCHAR(255) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    last_sync_at DATETIME NULL,
    INDEX idx_email (email),
    INDEX idx_subscription (subscription_tier, subscription_expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Receipts table (encrypted data)
CREATE TABLE IF NOT EXISTS receipts (
    id CHAR(36) PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    encrypted_data TEXT NOT NULL,
    -- Metadata for querying (not encrypted)
    category VARCHAR(50) NOT NULL,
    merchant_name VARCHAR(255) NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    purchase_date DATE NOT NULL,
    has_warranty BOOLEAN DEFAULT FALSE,
    warranty_expiry_date DATE NULL,
    is_deleted BOOLEAN DEFAULT FALSE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    synced_at DATETIME NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_category (category),
    INDEX idx_purchase_date (purchase_date),
    INDEX idx_warranty (has_warranty, warranty_expiry_date),
    INDEX idx_deleted (is_deleted)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Refresh tokens table
CREATE TABLE IF NOT EXISTS refresh_tokens (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    token TEXT NOT NULL,
    expires_at DATETIME NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- GDPR consent history
CREATE TABLE IF NOT EXISTS gdpr_consent (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    essential BOOLEAN DEFAULT TRUE,
    cloud_sync BOOLEAN DEFAULT FALSE,
    analytics BOOLEAN DEFAULT FALSE,
    marketing BOOLEAN DEFAULT FALSE,
    ip_address_hash VARCHAR(64) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Subscription transactions (for audit)
CREATE TABLE IF NOT EXISTS subscription_transactions (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    transaction_id VARCHAR(255) NOT NULL,
    product_id VARCHAR(255) NOT NULL,
    expires_at DATETIME NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_transaction_id (transaction_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Audit log (for GDPR compliance)
CREATE TABLE IF NOT EXISTS audit_log (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    action VARCHAR(100) NOT NULL,
    user_id BIGINT UNSIGNED NULL,
    metadata JSON NULL,
    timestamp DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_user_id (user_id),
    INDEX idx_timestamp (timestamp)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Create a view for active premium users
CREATE OR REPLACE VIEW active_premium_users AS
SELECT 
    u.id,
    u.email,
    u.subscription_tier,
    u.subscription_expires_at
FROM users u
WHERE u.subscription_tier IN ('monthly', 'yearly')
  AND u.subscription_expires_at > NOW();

-- Create stored procedure for cleanup expired tokens
DELIMITER //
CREATE PROCEDURE cleanup_expired_tokens()
BEGIN
    DELETE FROM refresh_tokens WHERE expires_at < NOW();
END //
DELIMITER ;

-- Create event for automatic cleanup (runs daily)
CREATE EVENT IF NOT EXISTS daily_token_cleanup
ON SCHEDULE EVERY 1 DAY
STARTS CURRENT_TIMESTAMP
DO CALL cleanup_expired_tokens();

-- Insert default admin user (for testing - REMOVE IN PRODUCTION)
-- Password: Admin123!
INSERT INTO users (email, password_hash, encryption_salt, subscription_tier)
VALUES (
    'admin@safereceipt.com',
    '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYIpNVWVpDu',
    'default_salt_change_in_production',
    'yearly'
) ON DUPLICATE KEY UPDATE id=id;
