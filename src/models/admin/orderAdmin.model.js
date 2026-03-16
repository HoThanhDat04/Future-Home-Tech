/**
 * Order Admin Model
 * Database queries for order management in admin panel
 */

const db = require('../../config/db/connect');
const util = require('util');
const query = util.promisify(db.query).bind(db);

const orderAdmin = {};

/**
 * Get all orders with pagination and filters
 */
orderAdmin.getOrders = async (filters = {}, page = 1, limit = 20) => {
  const { status, searchKey, startDate, endDate } = filters;
  
  let countSQL = `SELECT COUNT(*) as total FROM orders WHERE 1=1`;
  let ordersSQL = `
    SELECT o.*, c.user_id, u.user_name as customer_name, u.user_phone as customer_phone
    FROM orders o
    LEFT JOIN customers c ON o.customer_id = c.customer_id
    LEFT JOIN users u ON c.user_id = u.user_id
    WHERE 1=1
  `;
  const params = [];
  const countParams = [];

  if (status) {
    countSQL += ` AND order_status = ?`;
    ordersSQL += ` AND o.order_status = ?`;
    params.push(status);
    countParams.push(status);
  }

  if (searchKey) {
    countSQL += ` AND (order_id LIKE ? OR order_name LIKE ? OR order_phone LIKE ?)`;
    ordersSQL += ` AND (o.order_id LIKE ? OR o.order_name LIKE ? OR o.order_phone LIKE ?)`;
    params.push(`%${searchKey}%`, `%${searchKey}%`, `%${searchKey}%`);
    countParams.push(`%${searchKey}%`, `%${searchKey}%`, `%${searchKey}%`);
  }

  if (startDate) {
    countSQL += ` AND order_date >= ?`;
    ordersSQL += ` AND o.order_date >= ?`;
    params.push(startDate);
    countParams.push(startDate);
  }

  if (endDate) {
    countSQL += ` AND order_date <= ?`;
    ordersSQL += ` AND o.order_date <= ?`;
    params.push(endDate);
    countParams.push(endDate);
  }

  const countResult = await query(countSQL, countParams);
  const total = countResult[0].total;
  const totalPages = Math.ceil(total / limit) || 1;
  const offset = (page - 1) * limit;

  ordersSQL += ` ORDER BY o.order_date DESC LIMIT ? OFFSET ?`;
  params.push(limit, offset);

  const orders = await query(ordersSQL, params);

  return { orders, total, page, totalPages, limit };
};


/**
 * Get order by ID with details
 */
orderAdmin.getOrderById = async (orderId) => {
  const orderSQL = `
    SELECT o.*, c.user_id, u.user_name as customer_name, u.user_email as customer_email
    FROM orders o
    LEFT JOIN customers c ON o.customer_id = c.customer_id
    LEFT JOIN users u ON c.user_id = u.user_id
    WHERE o.order_id = ?
  `;
  const orders = await query(orderSQL, [orderId]);
  
  if (orders.length === 0) return null;
  
  const order = orders[0];
  
  // Get order details
  const detailsSQL = `
    SELECT od.*, pv.product_variant_name, pv.product_variant_price, p.product_id, p.product_name, p.product_avt_img
    FROM order_details od
    LEFT JOIN product_variants pv ON od.product_variant_id = pv.product_variant_id
    LEFT JOIN products p ON pv.product_id = p.product_id
    WHERE od.order_id = ?
  `;
  order.details = await query(detailsSQL, [orderId]);
  
  return order;
};

/**
 * Update order status
 */
orderAdmin.updateStatus = async (orderId, newStatus, adminId = null) => {
  // Get current status
  const currentSQL = `SELECT order_status FROM orders WHERE order_id = ?`;
  const current = await query(currentSQL, [orderId]);
  const oldStatus = current[0]?.order_status;
  
  // Update status
  const updateSQL = `UPDATE orders SET order_status = ? WHERE order_id = ?`;
  await query(updateSQL, [newStatus, orderId]);
  
  // Record history
  const historySQL = `
    INSERT INTO order_status_history (order_id, old_status, new_status, changed_by)
    VALUES (?, ?, ?, ?)
  `;
  await query(historySQL, [orderId, oldStatus, newStatus, adminId]);
  
  return true;
};

/**
 * Get order status history
 */
orderAdmin.getStatusHistory = async (orderId) => {
  const sql = `
    SELECT * FROM order_status_history 
    WHERE order_id = ? 
    ORDER BY changed_at DESC
  `;
  return await query(sql, [orderId]);
};

/**
 * Get order statistics
 */
orderAdmin.getStatistics = async (startDate = null, endDate = null) => {
  let dateFilter = '';
  const params = [];
  
  if (startDate) {
    dateFilter += ` AND order_date >= ?`;
    params.push(startDate);
  }
  if (endDate) {
    dateFilter += ` AND order_date <= ?`;
    params.push(endDate);
  }
  
  const statsSQL = `
    SELECT 
      COUNT(*) as total_orders,
      SUM(CASE WHEN order_status = 'Hoàn thành' THEN 1 ELSE 0 END) as completed_orders,
      SUM(CASE WHEN order_status = 'Đã hủy' THEN 1 ELSE 0 END) as cancelled_orders,
      SUM(CASE WHEN order_status = 'Đang giao hàng' THEN 1 ELSE 0 END) as shipping_orders
    FROM orders WHERE 1=1 ${dateFilter}
  `;
  
  const result = await query(statsSQL, params);
  return result[0];
};

module.exports = orderAdmin;
