USE ie104_group2;

-- ============================
-- ✅ FIXED VIEWS FOR PROJECT
-- ============================

-- 🔹 Dashboard summary
DROP VIEW IF EXISTS view_dashboard;
CREATE VIEW view_dashboard AS
SELECT 
    (SELECT COUNT(*) FROM customers) AS customer_count,
    (SELECT COUNT(*) FROM orders WHERE order_is_paid = 1 AND order_status = 'Hoàn thành') AS quantity_sold,
    (SELECT SUM(order_total_after) FROM orders WHERE order_is_paid = 1 AND order_status = 'Hoàn thành') AS revenue;

-- 🔹 Revenue chart by month
DROP VIEW IF EXISTS view_getchart_revenue;
CREATE VIEW view_getchart_revenue AS
SELECT 
    YEAR(order_date) AS year,
    MONTH(order_date) AS month,
    COUNT(order_id) AS order_success,
    SUM(order_total_after) AS revenue
FROM orders
WHERE order_is_paid = 1 AND order_status = 'Hoàn thành'
GROUP BY YEAR(order_date), MONTH(order_date);

-- 🔹 Top 5 best-selling products
DROP VIEW IF EXISTS view_getchart_top5_product;
CREATE VIEW view_getchart_top5_product AS
SELECT 
    pv.product_variant_id,
    p.product_name,
    SUM(od.order_detail_quantity) AS quantity_sold,
    SUM(od.order_detail_price_after * od.order_detail_quantity) AS revenue
FROM orders o
JOIN order_details od ON o.order_id = od.order_id
JOIN product_variants pv ON pv.product_variant_id = od.product_variant_id
JOIN products p ON p.product_id = pv.product_id
WHERE o.order_status = 'Hoàn thành'
GROUP BY pv.product_variant_id, p.product_name
ORDER BY revenue DESC
LIMIT 5;

-- 🔹 Active discounts
DROP VIEW IF EXISTS view_discounts;
CREATE VIEW view_discounts AS
SELECT *
FROM discounts
WHERE discount_is_display = 1
  AND DATE(discount_end_date) >= CURDATE();

-- 🔹 User view (Customer + Staff)
DROP VIEW IF EXISTS view_user;
CREATE VIEW view_user AS
SELECT 
    u.user_id,
    u.user_login_name,
    u.user_password,
    u.user_name,
    u.user_avt_img,
    DATE_FORMAT(u.user_birth, '%d/%m/%Y') AS user_birth,
    u.user_sex,
    u.user_email,
    u.user_phone,
    u.user_address,
    u.user_register_date,
    u.user_active,
    c.customer_id,
    s.staff_id,
    s.staff_role,
    s.staff_description
FROM users u
LEFT JOIN customers c ON u.user_id = c.user_id
LEFT JOIN staffs s ON u.user_id = s.user_id;

-- 🔹 Product variants (includes discounts)
DROP VIEW IF EXISTS view_product_variants;
CREATE VIEW view_product_variants AS
SELECT 
    pv.product_variant_id,
    p.product_id,
    p.product_name,
    p.product_avt_img,
    p.product_rate,
    p.product_view_count,
    p.product_period,
    c.category_id,
    c.category_name,
    s.supplier_name,
    pv.product_variant_name,
    pv.product_variant_price,
    pv.product_variant_available,
    pv.product_variant_is_bestseller,
    pv.product_variant_added_date,
    IFNULL(d.discount_amount, 0) AS discount_amount,
    d.discount_description
FROM products p
LEFT JOIN product_variants pv ON p.product_id = pv.product_id
LEFT JOIN categories c ON c.category_id = p.category_id
LEFT JOIN suppliers s ON s.supplier_id = p.supplier_id
LEFT JOIN discounts d ON pv.discount_id = d.discount_id
WHERE p.product_is_display = 1
  AND pv.product_variant_is_display = 1;

-- 🔹 Product summary (for homepage)
DROP VIEW IF EXISTS view_products_resume;
CREATE VIEW view_products_resume AS
SELECT 
    p.product_id,
    MIN(pv.product_variant_id) AS product_variant_id,
    p.product_name,
    p.product_avt_img,
    p.product_rate,
    p.product_view_count,
    c.category_id,
    c.category_name,
    MIN(pv.product_variant_price) AS min_price,
    MIN(pv.product_variant_price) AS product_variant_price,
    MAX(pv.product_variant_added_date) AS product_lastdate_added,
    MAX(IFNULL(d.discount_amount, 0)) AS discount_amount,
    MAX(d.discount_description) AS discount_description,
    MAX(pv.product_variant_is_bestseller) AS product_variant_is_bestseller
FROM products p
LEFT JOIN product_variants pv ON p.product_id = pv.product_id AND pv.product_variant_is_display = 1
LEFT JOIN categories c ON p.category_id = c.category_id
LEFT JOIN discounts d ON pv.discount_id = d.discount_id
WHERE p.product_is_display = 1
GROUP BY p.product_id, p.product_name, p.product_avt_img, p.product_rate, p.product_view_count, c.category_id, c.category_name;

-- 🔹 Order detail
DROP VIEW IF EXISTS view_order_detail;
CREATE VIEW view_order_detail AS
SELECT 
    od.order_id,
    od.product_variant_id,
    pv.product_variant_name,
    p.product_id,
    p.product_name,
    p.product_avt_img,
    od.order_detail_quantity,
    od.order_detail_price_before,
    od.order_detail_price_after
FROM order_details od
JOIN product_variants pv ON od.product_variant_id = pv.product_variant_id
JOIN products p ON pv.product_id = p.product_id;

-- 🔹 Orders with payment
DROP VIEW IF EXISTS view_orders;
CREATE VIEW view_orders AS
SELECT 
    o.order_id,
    o.customer_id,
    o.staff_id,
    o.order_name,
    o.order_phone,
    o.order_date,
    o.order_delivery_date,
    o.order_delivery_address,
    o.order_note,
    o.order_total_before,
    o.order_total_after,
    o.paying_method_id,
    o.order_paying_date,
    o.order_is_paid,
    o.order_status,
    pm.paying_method_name
FROM orders o
LEFT JOIN paying_methods pm ON o.paying_method_id = pm.paying_method_id;

-- 🔹 Feedbacks
DROP VIEW IF EXISTS view_product_feedbacks;
CREATE VIEW view_product_feedbacks AS
SELECT 
    f.feedback_id,
    f.feedback_content,
    f.feedback_rate,
    f.feedback_date,
    pv.product_variant_name,
    u.user_name,
    u.user_avt_img,
    fi.feedback_img_name
FROM feedbacks f
LEFT JOIN product_variants pv ON f.product_variant_id = pv.product_variant_id
LEFT JOIN customers c ON f.customer_id = c.customer_id
LEFT JOIN users u ON c.user_id = u.user_id
LEFT JOIN feedback_imgs fi ON fi.feedback_id = f.feedback_id
WHERE f.feedback_is_display = 1;

CREATE VIEW view_cart AS
SELECT 
    c.cart_id,
    c.customer_id,
    c.product_variant_id,
    p.product_id,
    p.product_name,
    pv.product_variant_name,
    pv.product_variant_price,
    IFNULL(d.discount_amount, 0) AS discount_amount,
    (pv.product_variant_price - (pv.product_variant_price * IFNULL(d.discount_amount, 0) / 100)) AS price_after_discount,
    c.cart_quantity,
    (c.cart_quantity * (pv.product_variant_price - (pv.product_variant_price * IFNULL(d.discount_amount, 0) / 100))) AS total_price,
    p.product_avt_img
FROM carts c
JOIN product_variants pv ON c.product_variant_id = pv.product_variant_id
JOIN products p ON pv.product_id = p.product_id
LEFT JOIN discounts d ON pv.discount_id = d.discount_id;

CREATE OR REPLACE VIEW view_notifications AS
SELECT 
    n.notification_id,
    n.user_id,
    u.user_name,
    nt.notification_type_name,
    n.notification_content,
    n.notification_date,
    n.notification_is_read
FROM notifications n
LEFT JOIN users u ON u.user_id = n.user_id
LEFT JOIN notification_types nt ON nt.notification_type_id = n.notification_type_id;

-- 🔹 Order summary (Admin)
DROP VIEW IF EXISTS view_order_summary;
CREATE VIEW view_order_summary AS
SELECT 
    o.order_id,
    o.order_date,
    o.order_total_after,
    c.customer_id,
    u.user_name AS customer_name,
    o.order_status
FROM orders o
JOIN customers c ON o.customer_id = c.customer_id
JOIN users u ON c.user_id = u.user_id;

USE ie104_group2;

CREATE OR REPLACE VIEW view_product_variant_detail AS
SELECT 
    pv.product_variant_id,
    pv.product_id,
    p.product_name,
    c.category_name,
    s.supplier_name,
    pv.discount_id,
    d.discount_name,
    d.discount_amount,
    pv.product_variant_name,
    pv.product_variant_price,
    pv.product_variant_available,
    pv.product_variant_is_stock,
    pv.product_variant_is_bestseller,
    pv.product_variant_added_date,
    pv.product_variant_is_display
FROM product_variants pv
LEFT JOIN products p ON pv.product_id = p.product_id
LEFT JOIN categories c ON p.category_id = c.category_id
LEFT JOIN suppliers s ON p.supplier_id = s.supplier_id
LEFT JOIN discounts d ON pv.discount_id = d.discount_id;

CREATE OR REPLACE VIEW view_product_variant_detail AS
SELECT 
    pv.product_variant_id,
    p.product_id,
    p.product_name,
    p.product_description,
    p.product_rate,
    p.product_period,
    p.product_avt_img,
    c.category_id,
    c.category_name,
    s.supplier_id,
    s.supplier_name,
    d.discount_id,
    d.discount_name,
    d.discount_description,
    d.discount_amount,
    d.discount_end_date,
    pv.product_variant_name,
    pv.product_variant_price,
    pv.product_variant_available,
    pv.product_variant_is_bestseller,
    img.image_url AS product_image
FROM product_variants pv
JOIN products p ON pv.product_id = p.product_id
LEFT JOIN categories c ON p.category_id = c.category_id
LEFT JOIN suppliers s ON p.supplier_id = s.supplier_id
LEFT JOIN discounts d ON pv.discount_id = d.discount_id
LEFT JOIN images img ON img.product_variant_id = pv.product_variant_id
                     AND img.image_is_display = 1;


-- ============================
-- 🔹 Category Admin View
-- ============================
DROP VIEW IF EXISTS view_cate_admin;
CREATE VIEW view_cate_admin AS
SELECT 
    c.category_id,
    c.category_name,
    c.category_img,
    c.categorry_type,
    c.category_is_display,
    COUNT(p.product_id) AS product_count,
    COUNT(CASE WHEN p.product_is_display = 1 THEN 1 END) AS active_product_count
FROM categories c
LEFT JOIN products p ON c.category_id = p.category_id
GROUP BY c.category_id, c.category_name, c.category_img, c.categorry_type, c.category_is_display;


-- ============================
-- 🔹 Products Admin View (for category admin page) - includes hidden products
-- ============================
DROP VIEW IF EXISTS view_products_admin;
CREATE VIEW view_products_admin AS
SELECT 
    p.product_id,
    p.product_name,
    p.product_avt_img,
    p.product_rate,
    p.product_view_count,
    p.product_is_display,
    c.category_id,
    c.category_name,
    s.supplier_id,
    s.supplier_name,
    MIN(pv.product_variant_price) AS min_price,
    MAX(pv.product_variant_price) AS max_price,
    SUM(pv.product_variant_available) AS total_stock,
    COUNT(pv.product_variant_id) AS product_count,
    COALESCE(SUM(od.order_detail_quantity), 0) AS quantity_sold,
    COALESCE(SUM(od.order_detail_price_after * od.order_detail_quantity), 0) AS revenue
FROM products p
LEFT JOIN categories c ON p.category_id = c.category_id
LEFT JOIN suppliers s ON p.supplier_id = s.supplier_id
LEFT JOIN product_variants pv ON p.product_id = pv.product_id
LEFT JOIN order_details od ON pv.product_variant_id = od.product_variant_id
LEFT JOIN orders o ON od.order_id = o.order_id AND o.order_status = 'Hoàn thành'
GROUP BY p.product_id, p.product_name, p.product_avt_img, p.product_rate, p.product_view_count, 
         p.product_is_display, c.category_id, c.category_name, s.supplier_id, s.supplier_name;
