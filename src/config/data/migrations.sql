-- ============================
-- Database Migrations for E-commerce Completion
-- ============================

USE ie104_group2;

-- Drop existing tables if they exist (for clean migration)
DROP TABLE IF EXISTS discount_code_usage;
DROP TABLE IF EXISTS discount_codes;
DROP TABLE IF EXISTS email_verifications;
DROP TABLE IF EXISTS password_resets;
DROP TABLE IF EXISTS order_status_history;

-- ============================
-- 1. Discount Codes Table
-- ============================
CREATE TABLE discount_codes (
  code_id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(50) UNIQUE NOT NULL,
  discount_type ENUM('percentage', 'fixed') NOT NULL,
  discount_value DECIMAL(10,2) NOT NULL,
  min_order_value DECIMAL(10,2) DEFAULT 0,
  max_uses INT DEFAULT NULL,
  current_uses INT DEFAULT 0,
  start_date DATETIME NOT NULL,
  end_date DATETIME NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_code (code),
  INDEX idx_active_dates (is_active, start_date, end_date)
);

-- ============================
-- 2. Discount Code Usage Tracking
-- ============================
CREATE TABLE discount_code_usage (
  usage_id INT AUTO_INCREMENT PRIMARY KEY,
  code_id INT NOT NULL,
  customer_id VARCHAR(20) NOT NULL,
  order_id INT NOT NULL,
  used_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_code_customer (code_id, customer_id),
  INDEX idx_order (order_id)
);

-- ============================
-- 3. Email Verification Tokens
-- ============================
CREATE TABLE email_verifications (
  verification_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id VARCHAR(20) NOT NULL,
  token VARCHAR(255) UNIQUE NOT NULL,
  expires_at DATETIME NOT NULL,
  verified_at DATETIME DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_token (token),
  INDEX idx_user_verified (user_id, verified_at)
);

-- ============================
-- 4. Password Reset Tokens
-- ============================
CREATE TABLE password_resets (
  reset_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id VARCHAR(20) NOT NULL,
  token VARCHAR(255) UNIQUE NOT NULL,
  expires_at DATETIME NOT NULL,
  used_at DATETIME DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_token (token),
  INDEX idx_user_used (user_id, used_at)
);

-- ============================
-- 5. Order Status History
-- ============================
CREATE TABLE order_status_history (
  history_id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  old_status VARCHAR(50),
  new_status VARCHAR(50) NOT NULL,
  changed_by VARCHAR(20),
  changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_order (order_id),
  INDEX idx_changed_at (changed_at)
);

-- ============================
-- 6. Add email_verified column to users table
-- ============================
SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
  WHERE TABLE_SCHEMA = 'ie104_group2' AND TABLE_NAME = 'users' AND COLUMN_NAME = 'email_verified');
SET @sql = IF(@col_exists = 0, 'ALTER TABLE users ADD COLUMN email_verified BOOLEAN DEFAULT FALSE', 'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- ============================
-- 7. Add stripe_session_id column to orders table
-- ============================
SET @col_exists2 = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
  WHERE TABLE_SCHEMA = 'ie104_group2' AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'stripe_session_id');
SET @sql2 = IF(@col_exists2 = 0, 'ALTER TABLE orders ADD COLUMN stripe_session_id VARCHAR(255)', 'SELECT 1');
PREPARE stmt2 FROM @sql2;
EXECUTE stmt2;
DEALLOCATE PREPARE stmt2;

-- ============================
-- Sample Discount Codes for Testing
-- ============================
INSERT INTO discount_codes (code, discount_type, discount_value, min_order_value, max_uses, start_date, end_date, is_active)
VALUES 
  ('WELCOME10', 'percentage', 10.00, 100000, 100, NOW(), DATE_ADD(NOW(), INTERVAL 30 DAY), TRUE),
  ('SAVE50K', 'fixed', 50000, 500000, 50, NOW(), DATE_ADD(NOW(), INTERVAL 60 DAY), TRUE),
  ('FREESHIP', 'fixed', 30000, 200000, NULL, NOW(), DATE_ADD(NOW(), INTERVAL 90 DAY), TRUE);


-- ============================
-- 8. Admin Table
-- ============================
CREATE TABLE IF NOT EXISTS admin (
  admin_id INT AUTO_INCREMENT PRIMARY KEY,
  admin_login_name VARCHAR(100) UNIQUE NOT NULL,
  admin_password VARCHAR(255) NOT NULL,
  admin_name VARCHAR(100),
  admin_email VARCHAR(100),
  admin_phone VARCHAR(20),
  admin_role ENUM('super_admin', 'admin', 'moderator') DEFAULT 'admin',
  admin_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_login (admin_login_name)
);

-- Insert default admin account (password: admin123)
INSERT INTO admin (admin_login_name, admin_password, admin_name, admin_role)
SELECT 'admin', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'Administrator', 'super_admin'
WHERE NOT EXISTS (SELECT 1 FROM admin WHERE admin_login_name = 'admin');

-- ============================
-- 9. Add FULLTEXT index for search (if not exists)
-- ============================
-- Note: Run manually if needed
-- ALTER TABLE products ADD FULLTEXT INDEX ft_product_search (product_name, product_description);


-- ============================
-- MOMO PAYMENT COLUMNS
-- ============================
ALTER TABLE orders ADD COLUMN IF NOT EXISTS momo_order_id VARCHAR(100) NULL;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS momo_transaction_id VARCHAR(100) NULL;
