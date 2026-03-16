USE ie104_group2;

-- ==========================
-- INSERT SAMPLE DATA (FIXED)
-- ==========================

-- Categories
INSERT INTO categories (category_id, category_name, category_img, categorry_type) VALUES
('CAT001', 'Tivi & Thiết bị giải trí', 'tv.png', 'Điện tử'),
('CAT002', 'Tủ lạnh & Máy giặt', 'fridge.png', 'Gia dụng'),
('CAT003', 'Điện thoại & Laptop', 'phone.png', 'Công nghệ');

-- Suppliers
INSERT INTO suppliers (supplier_id, supplier_name, supplier_logo) VALUES
('SUP001', 'Sony Việt Nam', 'sony.png'),
('SUP002', 'Samsung Electronics', 'samsung.png'),
('SUP003', 'LG Electronics', 'lg.png');

-- Discounts
INSERT INTO discounts (discount_id, discount_name, discount_description, discount_amount, discount_img)
VALUES
('DIS001', 'Khuyến mãi mùa hè', 'Giảm giá sản phẩm điện tử mùa hè', 10, 'summer_sale.png'),
('DIS002', 'Siêu sale cuối năm', 'Giảm mạnh cho tất cả mặt hàng', 25, 'year_end.png');

-- Paying Methods
INSERT INTO paying_methods (paying_method_id, paying_method_name, paying_method_description)
VALUES
('PM001', 'Thanh toán tiền mặt', 'Khách hàng thanh toán khi nhận hàng'),
('PM002', 'Chuyển khoản ngân hàng', 'Thanh toán qua ngân hàng trực tuyến'),
('PM003', 'Ví Momo', 'Thanh toán qua ứng dụng ví điện tử');

-- Users
INSERT INTO users (user_id, user_login_name, user_password, user_name, user_email, user_phone, user_address, user_sex)
VALUES
('USR001', 'lamtv', '2504', 'Trần Văn Lâm', 'lam@example.com', '0912345678', 'Q1, TP.HCM', 'Nam'),
('USR002', 'ngochk', '2504', 'Huỳnh Khánh Ngọc', 'ngoc@example.com', '0988123456', 'Q5, TP.HCM', 'Nữ'),
('USR003', 'admin', '2504', 'Admin', 'admin@example.com', '0900000000', 'Q10, TP.HCM', 'Nam');

-- Customers
INSERT INTO customers (customer_id, user_id)
VALUES
('CUS001', 'USR001'),
('CUS002', 'USR002');

-- Staffs
INSERT INTO staffs (staff_id, user_id, staff_role)
VALUES
('STF001', 'USR003', 'Admin');

-- Products
INSERT INTO products (product_id, category_id, supplier_id, product_name, product_avt_img, product_rate, product_description, product_period)
VALUES
('PRO001000', 'CAT001', 'SUP001', 'Tivi Sony Bravia 55 inch', 'tv_sony.jpg', 4.5, 'Màn hình 4K, loa Dolby Atmos, Android TV', 24),
('PRO002000', 'CAT002', 'SUP002', 'Tủ lạnh Samsung Inverter 450L', 'fridge_samsung.jpg', 4.7, 'Công nghệ làm lạnh đa chiều, tiết kiệm điện', 36),
('PRO003000', 'CAT003', 'SUP003', 'Laptop LG Gram 16', 'lg_gram.jpg', 4.9, 'Siêu nhẹ, pin 22h, hiệu năng cao', 12);

-- Product Details
INSERT INTO product_details (product_detail_id, product_id, detail_name, detail_value)
VALUES
('DET001001', 'PRO001000', 'Độ phân giải', '4K Ultra HD'),
('DET001002', 'PRO001000', 'Kích thước', '55 inch'),
('DET002001', 'PRO002000', 'Dung tích', '450 lít'),
('DET002002', 'PRO002000', 'Công nghệ', 'Inverter tiết kiệm điện'),
('DET003001', 'PRO003000', 'CPU', 'Intel Core i7 Gen 13th'),
('DET003002', 'PRO003000', 'RAM', '16GB DDR5');

-- Product Variants
INSERT INTO product_variants (product_variant_id, product_id, discount_id, product_variant_name, product_variant_price, product_variant_available, product_variant_is_stock, product_variant_is_bestseller)
VALUES
('VAR001001', 'PRO001000', 'DIS001', 'Tivi Sony Bravia 55 inch Model 2025', 15000000, 30, 1, 1),
('VAR002001', 'PRO002000', 'DIS002', 'Tủ lạnh Samsung Inverter 450L bản cao cấp', 12000000, 20, 1, 1),
('VAR003001', 'PRO003000', NULL, 'Laptop LG Gram 16 2025 i7 16GB RAM', 32000000, 15, 1, 1);

-- Product Images
INSERT INTO images (image_id, product_variant_id, image_url)
VALUES
('IMG001', 'VAR001001', 'tv_sony_side.jpg'),
('IMG002', 'VAR002001', 'fridge_samsung_inside.jpg'),
('IMG003', 'VAR003001', 'lg_gram_open.jpg');

-- Orders
INSERT INTO orders (order_id, customer_id, staff_id, order_name, order_phone, order_delivery_address, order_note, order_total_before, order_total_after, paying_method_id, order_is_paid, order_status)
VALUES
('ORD001', 'CUS001', 'STF001', 'Trần Văn Lâm', '0912345678', 'Q1, TP.HCM', 'Giao trong ngày', 15000000, 13500000, 'PM001', 1, 'Hoàn thành');

-- Order Details
INSERT INTO order_details (order_id, product_variant_id, order_detail_quantity, order_detail_price_before, order_detail_price_after, order_detail_unit_price)
VALUES
('ORD001', 'VAR001001', 1, 15000000, 13500000, 15000000);

-- Payments
INSERT INTO payments (payment_id, order_id, paying_method_id, payment_amount, payment_status)
VALUES
('PAY001', 'ORD001', 'PM001', 13500000, 'Thành công');

-- Feedbacks
INSERT INTO feedbacks (feedback_id, product_variant_id, customer_id, order_id, feedback_rate, feedback_content)
VALUES
('FB001', 'VAR001001', 'CUS001', 'ORD001', 5, 'Sản phẩm tuyệt vời, hình ảnh sắc nét!');

-- Feedback Images
INSERT INTO feedback_imgs (feedback_img_id, feedback_id, feedback_img_name)
VALUES
('FBIMG001', 'FB001', 'tv_review.jpg');

-- Notifications types
INSERT INTO notification_types (notification_type_id, notification_type_name)
VALUES
('NT001', 'Đơn hàng'),
('NT002', 'Khuyến mãi');

-- Notifications
INSERT INTO notifications (notification_id, user_id, notification_type_id, notification_content)
VALUES
('N001', 'USR001', 'NT001', 'Đơn hàng ORD001 của bạn đã được giao thành công!');

-- User Notifications
INSERT INTO user_notifications (user_id, notification_id)
VALUES
('USR001', 'N001');

-- Carts
INSERT INTO carts (cart_id, customer_id, product_variant_id, cart_quantity)
VALUES
('CRT001', 'CUS002', 'VAR003001', 1);


INSERT INTO users (user_id, user_login_name, user_password, user_name, user_email, user_phone, user_address, user_sex)
VALUES
('USR004', 'minhph', '2504', 'Phạm Hữu Minh', 'minh@example.com', '0912349999', 'Q3, TP.HCM', 'Nam'),
('USR005', 'linhtr', '2504', 'Trần Ngọc Linh', 'linh@example.com', '0931123456', 'Q7, TP.HCM', 'Nữ');

INSERT INTO customers (customer_id, user_id)
VALUES
('CUS003', 'USR004'),
('CUS004', 'USR005');
INSERT INTO products (product_id, category_id, supplier_id, product_name, product_avt_img, product_rate, product_description, product_period)
VALUES
('PRO004000', 'CAT001', 'SUP002', 'Tivi Samsung Crystal UHD 65 inch', 'tv_samsung.jpg', 4.6, 'Màn hình lớn 4K, HDR, TizenOS', 24),
('PRO005000', 'CAT002', 'SUP003', 'Máy giặt LG AI DD 10.5kg', 'lg_washer.jpg', 4.8, 'Công nghệ giặt thông minh AI DD, tiết kiệm nước', 36),
('PRO006000', 'CAT003', 'SUP001', 'Sony Xperia 5 V', 'xperia5v.jpg', 4.7, 'Chip Snapdragon 8 Gen 2, camera ZEISS', 18);
INSERT INTO product_variants (product_variant_id, product_id, discount_id, product_variant_name, product_variant_price, product_variant_available, product_variant_is_stock, product_variant_is_bestseller)
VALUES
('VAR004001', 'PRO004000', 'DIS001', 'Tivi Samsung 65 inch UHD bản 2025', 20000000, 25, 1, 1),
('VAR005001', 'PRO005000', 'DIS002', 'Máy giặt LG AI DD bản cao cấp', 13500000, 15, 1, 0),
('VAR006001', 'PRO006000', NULL, 'Sony Xperia 5 V 256GB', 23000000, 12, 1, 0);
INSERT INTO orders (order_id, customer_id, staff_id, order_name, order_phone, order_delivery_address, order_note, order_total_before, order_total_after, paying_method_id, order_is_paid, order_status)
VALUES
('ORD002', 'CUS003', 'STF001', 'Phạm Hữu Minh', '0912349999', 'Q3, TP.HCM', 'Giao buổi chiều', 20000000, 18000000, 'PM002', 1, 'Hoàn thành'),
('ORD003', 'CUS004', 'STF001', 'Trần Ngọc Linh', '0931123456', 'Q7, TP.HCM', 'Liên hệ trước khi giao', 32000000, 32000000, 'PM003', 0, 'Chờ thanh toán');
INSERT INTO order_details (order_id, product_variant_id, order_detail_quantity, order_detail_price_before, order_detail_price_after, order_detail_unit_price)
VALUES
('ORD002', 'VAR004001', 1, 20000000, 18000000, 20000000),
('ORD003', 'VAR006001', 1, 23000000, 23000000, 23000000);
INSERT INTO feedbacks (feedback_id, product_variant_id, customer_id, order_id, feedback_rate, feedback_content)
VALUES
('FB002', 'VAR004001', 'CUS003', 'ORD002', 4, 'Hình ảnh sắc nét, giao hàng nhanh!'),
('FB003', 'VAR006001', 'CUS004', 'ORD003', 5, 'Điện thoại rất mượt, pin trâu!');
INSERT INTO feedback_imgs (feedback_img_id, feedback_id, feedback_img_name)
VALUES
('FBIMG002', 'FB002', 'samsung_tv_review.jpg'),
('FBIMG003', 'FB003', 'xperia5v_review.jpg');
INSERT INTO notifications (notification_id, user_id, notification_type_id, notification_content)
VALUES
('N002', 'USR004', 'NT001', 'Đơn hàng ORD002 của bạn đã hoàn thành!'),
('N003', 'USR005', 'NT002', 'Giảm giá 25% cho đơn hàng tiếp theo!');

INSERT INTO user_notifications (user_id, notification_id)
VALUES
('USR004', 'N002'),
('USR005', 'N003');
INSERT INTO carts (cart_id, customer_id, product_variant_id, cart_quantity)
VALUES
('CRT002', 'CUS001', 'VAR002001', 1),
('CRT003', 'CUS003', 'VAR005001', 1);
