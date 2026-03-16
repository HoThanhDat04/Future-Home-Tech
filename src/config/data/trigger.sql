USE ie104_group2;

DROP TRIGGER IF EXISTS trg_auto_update_price;
DROP TRIGGER IF EXISTS trg_update_order_total;
DROP TRIGGER IF EXISTS trg_delete_order_total;
DROP TRIGGER IF EXISTS trg_auto_insert_customer;
DROP TRIGGER IF EXISTS trg_auto_update_rate;

-- ✅ 1. Tự động tính giá sau giảm
CREATE TRIGGER trg_auto_update_price
BEFORE INSERT ON order_details
FOR EACH ROW
SET NEW.order_detail_price_after = (
  SELECT pv.product_variant_price * (1 - IFNULL(d.discount_amount, 0)/100)
  FROM product_variants pv
  LEFT JOIN discounts d ON pv.discount_id = d.discount_id
  WHERE pv.product_variant_id = NEW.product_variant_id
);

-- ✅ 2. Cập nhật tổng tiền sau khi thêm chi tiết
CREATE TRIGGER trg_update_order_total
AFTER INSERT ON order_details
FOR EACH ROW
UPDATE orders 
SET order_total_before = (SELECT IFNULL(SUM(order_detail_price_before * order_detail_quantity), 0)
                          FROM order_details WHERE order_id = NEW.order_id),
    order_total_after = (SELECT IFNULL(SUM(order_detail_price_after * order_detail_quantity), 0)
                         FROM order_details WHERE order_id = NEW.order_id)
WHERE order_id = NEW.order_id;

-- ✅ 3. Cập nhật tổng tiền sau khi xóa chi tiết
CREATE TRIGGER trg_delete_order_total
AFTER DELETE ON order_details
FOR EACH ROW
UPDATE orders 
SET order_total_before = (SELECT IFNULL(SUM(order_detail_price_before * order_detail_quantity), 0)
                          FROM order_details WHERE order_id = OLD.order_id),
    order_total_after = (SELECT IFNULL(SUM(order_detail_price_after * order_detail_quantity), 0)
                         FROM order_details WHERE order_id = OLD.order_id)
WHERE order_id = OLD.order_id;

-- ✅ 4. Tự động thêm khách hàng mới khi có user mới
C-- Tạo trigger mới
CREATE TRIGGER trg_auto_insert_customer
AFTER INSERT ON users
FOR EACH ROW
BEGIN
  DECLARE last_id INT DEFAULT 0;

  -- Dùng biến tạm để lấy ID cuối (không gây lỗi truy cập bảng chính)
  SELECT IFNULL(MAX(CAST(SUBSTRING(customer_id, 4) AS UNSIGNED)), 0) + 1
  INTO last_id
  FROM (SELECT customer_id FROM customers) AS temp_table;

  -- Tạo ID mới và thêm khách hàng
  INSERT INTO customers (customer_id, user_id)
  VALUES (CONCAT('CUS', LPAD(last_id, 3, '0')), NEW.user_id);
END //

-- ✅ 5. Tự động cập nhật điểm trung bình sản phẩm khi có feedback
CREATE TRIGGER trg_auto_update_rate
AFTER INSERT ON feedbacks
FOR EACH ROW
UPDATE products 
SET product_rate = (SELECT AVG(f.feedback_rate)
                    FROM feedbacks f
                    JOIN product_variants pv ON f.product_variant_id = pv.product_variant_id
                    WHERE pv.product_id = (SELECT product_id FROM product_variants WHERE product_variant_id = NEW.product_variant_id))
WHERE product_id = (SELECT product_id FROM product_variants WHERE product_variant_id = NEW.product_variant_id);
