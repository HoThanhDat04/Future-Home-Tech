const db = require('../../config/db/connect');
const util = require('node:util');
const jwt = require('jsonwebtoken');
const query = util.promisify(db.query).bind(db);
const general = require('../general.model');
const index = require('./index.model');

const order = function () {};

// 🛒 Thêm sản phẩm vào giỏ hàng
order.addCart = async (customer_id, product_variant_id, cart_quantity) => {
    let findCart = `SELECT * FROM carts WHERE customer_id = '${customer_id}' AND product_variant_id = '${product_variant_id}'`;
    let updateCart = `UPDATE carts SET cart_quantity = cart_quantity + ${cart_quantity}
                      WHERE customer_id = '${customer_id}' AND product_variant_id = '${product_variant_id}'`;
    
    // Tạo cart_id tự động
    const cart_id = `CRT${Date.now()}${Math.floor(Math.random() * 1000)}`;
    let addCart = `INSERT INTO carts (cart_id, customer_id, product_variant_id, cart_quantity)
                   VALUES ('${cart_id}', '${customer_id}', '${product_variant_id}', ${cart_quantity})`;

    let find = await query(findCart);
    if (find[0]) {
        await query(updateCart);
    } else {
        await query(addCart);
    }
    return 1;
};

// 🧾 Lấy chi tiết giỏ hàng
order.getDetailCart = async (customer_id) => {
    let getlistCart = `SELECT * FROM view_cart WHERE customer_id = '${customer_id}'`;
    let listCart = await query(getlistCart);

    return new Promise(async (resolve) => {
        const promises = [];
        listCart.forEach((cart) => {
            promises.push(
                general.getProductVariants(cart.product_variant_id).then((variant) => {
                    cart.cart_product_variant = variant;
                })
            );
        });
        await Promise.all(promises);
        resolve(listCart);
    });
};

// ❌ Xóa sản phẩm khỏi giỏ
order.deleteCart = function (customer_id, productsDeleteCart, callback) {
    let deleteCart = `DELETE FROM carts WHERE customer_id = '${customer_id}' AND product_variant_id = '${productsDeleteCart[0].product_variant_id}'`;

    for (let i = 1; i < productsDeleteCart.length; i++) {
        deleteCart += ` OR product_variant_id = '${productsDeleteCart[i].product_variant_id}'`;
    }

    db.query(deleteCart, (err) => {
        if (err) {
            console.error(err);
            callback(1, 0);
        } else {
            callback(0, 1);
        }
    });
};

// 🔄 Cập nhật giỏ hàng
order.updateCart = async function (customer_id, productsUpdateCart) {
    for (const product of productsUpdateCart) {
        // Set the quantity directly instead of adding to it
        const updateQuery = `UPDATE carts SET cart_quantity = ${product.cart_quantity}
                            WHERE customer_id = '${customer_id}' AND product_variant_id = '${product.product_variant_id}'`;
        await query(updateQuery);
    }
};

// 🧾 Thêm đơn hàng mới
order.insertOrder = async function (customer_id, orderInfo, orderDetails, callback) {
    try {
        // Tạo order_id tự động
        const order_id = Date.now();
        
        // 💰 Tính tổng tiền từ database (an toàn hơn)
        let totalAmount = 0;
        
        for (const item of orderDetails) {
            const itemQuantity = item.quantity || item.order_detail_quantity || 0;
            const variantId = item.product_variant_id;
            
            // Lấy giá từ database
            const priceQuery = `
                SELECT 
                    pv.product_variant_price,
                    IFNULL(d.discount_amount, 0) AS discount_amount
                FROM product_variants pv
                LEFT JOIN discounts d ON pv.discount_id = d.discount_id
                WHERE pv.product_variant_id = ?
            `;
            
            const priceResult = await query(priceQuery, [variantId]);
            
            if (priceResult && priceResult[0]) {
                const basePrice = priceResult[0].product_variant_price;
                const discount = priceResult[0].discount_amount || 0;
                const finalPrice = basePrice - parseInt(basePrice * discount / 100);
                totalAmount += finalPrice * itemQuantity;
            }
        }
        
        console.log(`💰 Tổng tiền đơn hàng ${order_id}: ${totalAmount}đ`);
        
        let insertOrder = '';
        
        // COD (paying_method_id = 5): Chưa thanh toán, chờ giao hàng
        if (orderInfo.paying_method_id == 5) {
            insertOrder = `INSERT INTO orders (order_id, customer_id, order_name, order_phone, order_delivery_address, order_note, paying_method_id, order_total_before, order_total_after)
                            VALUES (${order_id}, '${customer_id}', ?, '${orderInfo.order_phone}', ?, ?, 5, ${totalAmount}, ${totalAmount})`;
        }
        // Tiền mặt tại cửa hàng (paying_method_id = 1): Đã thanh toán
        else if (orderInfo.paying_method_id == 1) {
            insertOrder = `INSERT INTO orders (order_id, customer_id, order_name, order_phone, order_delivery_address, order_note, paying_method_id, order_is_paid, order_paying_date, order_status, order_total_before, order_total_after)
                            VALUES (${order_id}, '${customer_id}', ?, '${orderInfo.order_phone}', ?, ?, 1, 1, NOW(), 'Hoàn thành', ${totalAmount}, ${totalAmount})`;
        }
        // Các phương thức khác
        else {
            insertOrder = `INSERT INTO orders (order_id, customer_id, order_name, order_phone, order_delivery_address, order_note, paying_method_id, order_total_before, order_total_after)
                            VALUES (${order_id}, '${customer_id}', ?, '${orderInfo.order_phone}', ?, ?, ${orderInfo.paying_method_id}, ${totalAmount}, ${totalAmount})`;
        }

        db.query(insertOrder, [orderInfo.order_name, orderInfo.order_delivery_address, orderInfo.order_note], (err, result) => {
            if (err) {
                console.error(err);
                callback(1, 0, 0, 0);
            } else {
                // order_id đã được tạo ở trên
                order.insertOrderDetails(order_id, orderDetails, (error) => {
                    if (error) {
                        callback(1, 0, 0, 0);
                    } else {
                        // Trừ số lượng tồn kho cho COD và tiền mặt
                        if (orderInfo.paying_method_id == 5 || orderInfo.paying_method_id == 1) {
                            order.decreaseInventory(orderDetails, (invErr) => {
                                if (invErr) console.error('Lỗi khi trừ số lượng tồn kho:', invErr);
                            });
                        }
                        callback(0, 1, order_id);
                    }
                });
            }
        });
    } catch (error) {
        console.error('❌ insertOrder error:', error);
        callback(1, 0, 0, 0);
    }
};

// 📦 Chi tiết đơn hàng
order.insertOrderDetails = async (order_id, orderDetails, callback) => {
    try {
        // Lấy giá cho từng sản phẩm từ database
        const detailsWithPrice = [];
        
        for (const item of orderDetails) {
            const variantId = item.product_variant_id;
            const quantity = item.quantity || item.order_detail_quantity || 0;
            
            // Lấy giá từ database
            const priceQuery = `
                SELECT 
                    pv.product_variant_price,
                    IFNULL(d.discount_amount, 0) AS discount_amount
                FROM product_variants pv
                LEFT JOIN discounts d ON pv.discount_id = d.discount_id
                WHERE pv.product_variant_id = ?
            `;
            
            const priceResult = await query(priceQuery, [variantId]);
            
            if (priceResult && priceResult[0]) {
                const basePrice = priceResult[0].product_variant_price;
                const discount = priceResult[0].discount_amount || 0;
                const finalPrice = basePrice - parseInt(basePrice * discount / 100);
                
                detailsWithPrice.push({
                    product_variant_id: variantId,
                    quantity: quantity,
                    price_before: basePrice,
                    price_after: finalPrice
                });
            }
        }
        
        // Insert với giá
        let insertOrderDetails = `INSERT INTO order_details (order_id, product_variant_id, order_detail_quantity, order_detail_price_before, order_detail_price_after) VALUES `;
        
        const values = detailsWithPrice.map(item => 
            `(${order_id}, '${item.product_variant_id}', ${item.quantity}, ${item.price_before}, ${item.price_after})`
        );
        
        insertOrderDetails += values.join(', ');

        db.query(insertOrderDetails, (err) => {
            if (err) {
                console.log(err);
                callback(1, 0);
            } else {
                callback(0, 1);
            }
        });
    } catch (error) {
        console.error('❌ insertOrderDetails error:', error);
        callback(1, 0);
    }
};

// 🚫 Hủy đơn hàng
order.updateCancelOrder = async (order_id, callback) => {
    let updateCancelOrder = `UPDATE orders SET orders.order_status = 'Đã hủy' WHERE orders.order_id = ${order_id}`;
    db.query(updateCancelOrder, (err) => {
        if (err) {
            console.log(err);
            callback(1, 0);
        } else {
            callback(0, 1);
        }
    });
};

// ============================
// STRIPE PAYMENT FUNCTIONS
// ============================

// 💳 Lưu Stripe session ID vào đơn hàng
order.saveStripeSession = async (order_id, stripe_session_id) => {
    const sql = `UPDATE orders SET stripe_session_id = ? WHERE order_id = ?`;
    await query(sql, [stripe_session_id, order_id]);
};

// 💳 Cập nhật trạng thái thanh toán sau khi Stripe thành công
order.updateStripePaymentSuccess = async (stripe_session_id) => {
    const sql = `UPDATE orders 
                 SET order_is_paid = 1, 
                     order_paying_date = NOW(), 
                     order_status = 'Đang xử lý'
                 WHERE stripe_session_id = ?`;
    await query(sql, [stripe_session_id]);
    
    // Lấy thông tin đơn hàng để trừ số lượng tồn kho
    const orderData = await order.getOrderByStripeSession(stripe_session_id);
    if (orderData) {
        const orderDetailsSql = `SELECT product_variant_id, order_detail_quantity FROM order_details WHERE order_id = ?`;
        const orderDetails = await query(orderDetailsSql, [orderData.order_id]);
        
        // Trừ số lượng tồn kho
        await order.decreaseInventory(orderDetails);
    }
};

// 💳 Lấy đơn hàng theo Stripe session ID
order.getOrderByStripeSession = async (stripe_session_id) => {
    const sql = `SELECT * FROM orders WHERE stripe_session_id = ?`;
    const results = await query(sql, [stripe_session_id]);
    return results[0] || null;
};

// 💳 Tạo đơn hàng với Stripe session
order.insertOrderWithStripe = async (customer_id, orderInfo, orderDetails, stripe_session_id) => {
    const insertOrder = `INSERT INTO orders (customer_id, order_name, order_phone, order_delivery_address, order_note, paying_method_id, stripe_session_id)
                         VALUES (?, ?, ?, ?, ?, 4, ?)`;
    
    const result = await query(insertOrder, [
        customer_id,
        orderInfo.order_name,
        orderInfo.order_phone,
        orderInfo.order_delivery_address,
        orderInfo.order_note || '',
        stripe_session_id
    ]);
    
    const order_id = result.insertId;
    
    // Insert order details
    if (orderDetails.length > 0) {
        let insertDetails = `INSERT INTO order_details (order_id, product_variant_id, order_detail_quantity) VALUES `;
        const values = orderDetails.map(d => `(${order_id}, '${d.product_variant_id}', ${d.order_detail_quantity || d.quantity})`);
        insertDetails += values.join(', ');
        await query(insertDetails);
    }
    
    return order_id;
};

// ============================
// MOMO PAYMENT FUNCTIONS
// ============================

// 💳 Cập nhật trạng thái thanh toán MoMo thành công
order.updateMomoPaymentSuccess = async (order_id, momo_order_id, transaction_id) => {
    const sql = `UPDATE orders 
                 SET order_is_paid = 1, 
                     order_paying_date = NOW(), 
                     order_status = 'Đang xử lý',
                     momo_order_id = ?,
                     momo_transaction_id = ?
                 WHERE order_id = ?`;
    await query(sql, [momo_order_id, transaction_id, order_id]);
    
    // Lấy thông tin đơn hàng để trừ số lượng tồn kho
    const orderDetailsSql = `SELECT product_variant_id, order_detail_quantity FROM order_details WHERE order_id = ?`;
    const orderDetails = await query(orderDetailsSql, [order_id]);
    
    // Trừ số lượng tồn kho
    await order.decreaseInventory(orderDetails);
};

// 💳 Lấy đơn hàng theo MoMo order ID
order.getOrderByMomoId = async (momo_order_id) => {
    const sql = `SELECT * FROM orders WHERE momo_order_id = ?`;
    const results = await query(sql, [momo_order_id]);
    return results[0] || null;
};

// 📦 Trừ số lượng tồn kho sau khi thanh toán thành công
order.decreaseInventory = async (orderDetails, callback) => {
    try {
        for (const item of orderDetails) {
            const updateInventorySql = `
                UPDATE product_variants 
                SET product_variant_available = product_variant_available - ?
                WHERE product_variant_id = ? 
                AND product_variant_available >= ?`;
            
            const result = await query(updateInventorySql, [
                item.order_detail_quantity,
                item.product_variant_id,
                item.order_detail_quantity
            ]);
            
            // Kiểm tra nếu không cập nhật được (số lượng không đủ)
            if (result.affectedRows === 0) {
                console.warn(`⚠️ Không đủ số lượng tồn kho cho sản phẩm ${item.product_variant_id}`);
            }
        }
        
        if (callback) callback(null, true);
        return true;
    } catch (error) {
        console.error('❌ Lỗi khi trừ số lượng tồn kho:', error);
        if (callback) callback(error, false);
        return false;
    }
};

// 💳 Cập nhật trạng thái thanh toán thành công (dùng chung cho ATM, Credit Card)
order.updatePaymentSuccess = async (order_id) => {
    const updateSql = `UPDATE orders 
                       SET order_is_paid = 1, 
                           order_paying_date = NOW(), 
                           order_status = 'Đang xử lý'
                       WHERE order_id = ?`;
    await query(updateSql, [order_id]);
    
    // Lấy chi tiết đơn hàng và trừ số lượng tồn kho
    const orderDetailsSql = `SELECT product_variant_id, order_detail_quantity FROM order_details WHERE order_id = ?`;
    const orderDetails = await query(orderDetailsSql, [order_id]);
    
    // Trừ số lượng tồn kho
    await order.decreaseInventory(orderDetails);
};

// Cập nhật thanh toán MoMo thành công
order.updateMomoPaymentSuccess = async (order_id, momoOrderId, transactionId) => {
    const updateSql = `UPDATE orders 
                       SET order_is_paid = 1, 
                           order_paying_date = NOW(), 
                           order_status = 'Hoàn thành'
                       WHERE order_id = ?`;
    await query(updateSql, [order_id]);
    
    // Lấy chi tiết đơn hàng và trừ số lượng tồn kho
    const orderDetailsSql = `SELECT product_variant_id, order_detail_quantity FROM order_details WHERE order_id = ?`;
    const orderDetails = await query(orderDetailsSql, [order_id]);
    
    // Trừ số lượng tồn kho
    await order.decreaseInventory(orderDetails);
    
    console.log(`✅ MoMo payment success: Order ${order_id}, MoMo ${momoOrderId}, Trans ${transactionId}`);
};

module.exports = order;
