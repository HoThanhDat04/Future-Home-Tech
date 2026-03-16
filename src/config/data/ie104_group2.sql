-- ============================
-- 1. CREATE DATABASE & TABLES
-- Compatible with MySQL 8.0.44
-- ============================

DROP DATABASE IF EXISTS ie104_group2;
CREATE DATABASE ie104_group2;
USE ie104_group2;

-- ============================
-- USER & ROLE STRUCTURE
-- ============================
CREATE TABLE users (
  user_id VARCHAR(20) PRIMARY KEY,
  user_login_name VARCHAR(100) NOT NULL,
  user_password VARCHAR(100) NOT NULL,
  user_name VARCHAR(100),
  user_avt_img VARCHAR(255),
  user_birth DATE,
  user_sex ENUM('Nam','Nữ'),
  user_email VARCHAR(100),
  user_phone VARCHAR(15),
  user_address VARCHAR(255),
  user_register_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  user_active TINYINT(1) DEFAULT 1
);

CREATE TABLE customers (
  customer_id VARCHAR(20) PRIMARY KEY,
  user_id VARCHAR(20),
  FOREIGN KEY (user_id) REFERENCES users(user_id)
);

CREATE TABLE staffs (
  staff_id VARCHAR(20) PRIMARY KEY,
  user_id VARCHAR(20),
  staff_role VARCHAR(100),
  staff_description TEXT,
  staff_added_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(user_id)
);

-- ============================
-- PRODUCT STRUCTURE
-- ============================
CREATE TABLE categories (
  category_id VARCHAR(20) PRIMARY KEY,
  category_name VARCHAR(100) NOT NULL,
  category_img VARCHAR(255),
  categorry_type VARCHAR(50) DEFAULT 'Điện máy',
  category_added_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  category_is_display TINYINT(1) DEFAULT 1
);

CREATE TABLE suppliers (
  supplier_id VARCHAR(20) PRIMARY KEY,
  supplier_name VARCHAR(100),
  supplier_logo VARCHAR(255)
);

CREATE TABLE discounts (
  discount_id VARCHAR(20) PRIMARY KEY,
  discount_name VARCHAR(100),
  discount_description TEXT,
  discount_start_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  discount_end_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  discount_amount FLOAT,
  discount_is_display TINYINT(1) DEFAULT 1,
  discount_img VARCHAR(255)
);

CREATE TABLE products (
  product_id VARCHAR(20) PRIMARY KEY,
  category_id VARCHAR(20),
  supplier_id VARCHAR(20),
  product_name VARCHAR(100),
  product_avt_img VARCHAR(255),
  product_rate FLOAT DEFAULT 0,
  product_description TEXT,
  product_period INT,
  product_view_count INT DEFAULT 0,
  product_is_display TINYINT(1) DEFAULT 1,
  FOREIGN KEY (category_id) REFERENCES categories(category_id),
  FOREIGN KEY (supplier_id) REFERENCES suppliers(supplier_id)
);

CREATE TABLE product_variants (
  product_variant_id VARCHAR(20) PRIMARY KEY,
  product_id VARCHAR(20),
  discount_id VARCHAR(20),
  product_variant_name VARCHAR(100),
  product_variant_price FLOAT,
  product_variant_available INT,
  product_variant_is_stock TINYINT(1) DEFAULT 1,
  product_variant_is_bestseller TINYINT(1) DEFAULT 0,
  product_variant_added_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  product_variant_is_display TINYINT(1) DEFAULT 1,
  FOREIGN KEY (product_id) REFERENCES products(product_id),
  FOREIGN KEY (discount_id) REFERENCES discounts(discount_id)
);

CREATE TABLE product_details (
  product_detail_id VARCHAR(20) PRIMARY KEY,
  product_id VARCHAR(20),
  detail_name VARCHAR(100),
  detail_value TEXT,
  FOREIGN KEY (product_id) REFERENCES products(product_id)
);

CREATE TABLE images (
  image_id VARCHAR(20) PRIMARY KEY,
  product_variant_id VARCHAR(20),
  image_url VARCHAR(255),
  image_is_display TINYINT(1) DEFAULT 1,
  FOREIGN KEY (product_variant_id) REFERENCES product_variants(product_variant_id)
);

-- ============================
-- ORDER & PAYMENT STRUCTURE
-- ============================
CREATE TABLE orders (
  order_id VARCHAR(20) PRIMARY KEY,
  customer_id VARCHAR(20),
  staff_id VARCHAR(20),
  order_name VARCHAR(100),
  order_phone VARCHAR(15),
  order_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  order_delivery_date DATETIME,
  order_delivery_address VARCHAR(255),
  order_note TEXT,
  order_total_before FLOAT DEFAULT 0,
  order_total_after FLOAT DEFAULT 0,
  paying_method_id VARCHAR(20),
  order_paying_date DATETIME,
  order_is_paid TINYINT(1) DEFAULT 0,
  order_status ENUM('Chờ thanh toán','Đang giao hàng','Hoàn thành','Đã hủy') DEFAULT 'Chờ thanh toán',
  order_is_payment TINYINT(1) DEFAULT 0,
  FOREIGN KEY (customer_id) REFERENCES customers(customer_id),
  FOREIGN KEY (staff_id) REFERENCES staffs(staff_id)
);

CREATE TABLE order_details (
  order_id VARCHAR(20),
  product_variant_id VARCHAR(20),
  order_detail_quantity INT,
  order_detail_price_before FLOAT DEFAULT 0,
  order_detail_price_after FLOAT DEFAULT 0,
  order_detail_unit_price FLOAT DEFAULT 0,
  PRIMARY KEY (order_id, product_variant_id),
  FOREIGN KEY (order_id) REFERENCES orders(order_id),
  FOREIGN KEY (product_variant_id) REFERENCES product_variants(product_variant_id)
);

CREATE TABLE paying_methods (
  paying_method_id VARCHAR(20) PRIMARY KEY,
  paying_method_name VARCHAR(100) NOT NULL,
  paying_method_description TEXT,
  paying_method_is_display TINYINT(1) DEFAULT 1
);

CREATE TABLE payments (
  payment_id VARCHAR(20) PRIMARY KEY,
  order_id VARCHAR(20),
  paying_method_id VARCHAR(20),
  payment_amount FLOAT,
  payment_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  payment_status ENUM('Thành công','Thất bại','Đang xử lý') DEFAULT 'Đang xử lý',
  FOREIGN KEY (order_id) REFERENCES orders(order_id),
  FOREIGN KEY (paying_method_id) REFERENCES paying_methods(paying_method_id)
);

CREATE TABLE carts (
  cart_id VARCHAR(20) PRIMARY KEY,
  customer_id VARCHAR(20),
  product_variant_id VARCHAR(20),
  cart_quantity INT DEFAULT 1,
  FOREIGN KEY (customer_id) REFERENCES customers(customer_id),
  FOREIGN KEY (product_variant_id) REFERENCES product_variants(product_variant_id)
);

-- ============================
-- FEEDBACK & NOTIFICATION STRUCTURE
-- ============================
CREATE TABLE feedbacks (
  feedback_id VARCHAR(20) PRIMARY KEY,
  product_variant_id VARCHAR(20),
  customer_id VARCHAR(20),
  order_id VARCHAR(20),
  feedback_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  feedback_rate INT DEFAULT 5,
  feedback_content TEXT,
  feedback_is_display TINYINT(1) DEFAULT 1,
  FOREIGN KEY (order_id) REFERENCES orders(order_id),
  FOREIGN KEY (product_variant_id) REFERENCES product_variants(product_variant_id)
);

CREATE TABLE feedback_imgs (
  feedback_img_id VARCHAR(20) PRIMARY KEY,
  feedback_id VARCHAR(20),
  feedback_img_name VARCHAR(255),
  feedback_img_is_display TINYINT(1) DEFAULT 1,
  FOREIGN KEY (feedback_id) REFERENCES feedbacks(feedback_id)
);

CREATE TABLE notification_types (
  notification_type_id VARCHAR(20) PRIMARY KEY,
  notification_type_name VARCHAR(100)
);

CREATE TABLE notifications (
  notification_id VARCHAR(20) PRIMARY KEY,
  user_id VARCHAR(20),
  notification_type_id VARCHAR(20),
  notification_content TEXT,
  notification_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  notification_is_read TINYINT(1) DEFAULT 0,
  FOREIGN KEY (user_id) REFERENCES users(user_id),
  FOREIGN KEY (notification_type_id) REFERENCES notification_types(notification_type_id)
);

CREATE TABLE user_notifications (
  user_id VARCHAR(20),
  notification_id VARCHAR(20),
  PRIMARY KEY (user_id, notification_id),
  FOREIGN KEY (user_id) REFERENCES users(user_id),
  FOREIGN KEY (notification_id) REFERENCES notifications(notification_id)
);
