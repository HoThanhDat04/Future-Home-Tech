/**
 * Order Admin Service
 * Handles order management for admin panel
 */

const db = require('../config/db/connect');
const util = require('util');
const query = util.promisify(db.query).bind(db);

class OrderAdminService {
  /**
   * Get orders with filters
   * @param {Object} filters - { status, searchKey, dateRange }
   * @param {Object} pagination
   * @returns {Promise<{orders: Array, total: number}>}
   */
  async getOrders(filters = {}, pagination = { page: 1, limit: 20 }) {
    const { status, searchKey, startDate, endDate } = filters;
    const { page, limit } = pagination;
    
    let countSQL = `SELECT COUNT(*) as total FROM view_orders WHERE 1=1`;
    let ordersSQL = `SELECT * FROM view_orders WHERE 1=1`;
    const params = [];
    
    // Status filter
    if (status) {
      countSQL += ` AND order_status = ?`;
      ordersSQL += ` AND order_status = ?`;
      params.push(status);
    }
    
    // Search by order_id or customer name
    if (searchKey) {
      countSQL += ` AND (order_id LIKE ? OR order_name LIKE ? OR order_phone LIKE ?)`;
      ordersSQL += ` AND (order_id LIKE ? OR order_name LIKE ? OR order_phone LIKE ?)`;
      params.push(`%${searchKey}%`, `%${searchKey}%`, `%${searchKey}%`);
    }
    
    // Date range filter
    if (startDate) {
      countSQL += ` AND order_date >= ?`;
      ordersSQL += ` AND order_date >= ?`;
      params.push(startDate);
    }
    if (endDate) {
      countSQL += ` AND order_date <= ?`;
      ordersSQL += ` AND order_date <= ?`;
      params.push(endDate);
    }
    
    // Get total count
    const countResult = await query(countSQL, params);
    const total = countResult[0].total;
    const totalPages = Math.ceil(total / limit);
    const offset = (page - 1) * limit;
    
    // Add pagination
    ordersSQL += ` ORDER BY order_date DESC LIMIT ? OFFSET ?`;
    params.push(limit, offset);
    
    const orders = await query(ordersSQL, params);
    
    return { orders, total, page, totalPages, limit };
  }

  /**
   * Update order status
   * @param {string} orderId
   * @param {string} newStatus
   * @param {string} changedBy - Admin ID
   * @returns {Promise<boolean>}
   */
  async updateOrderStatus(orderId, newStatus, changedBy = null) {
    try {
      // Get current status
      const currentSQL = `SELECT order_status FROM orders WHERE order_id = ?`;
      const current = await query(currentSQL, [orderId]);
      const oldStatus = current[0]?.order_status;
      
      // Update status
      const updateSQL = `UPDATE orders SET order_status = ? WHERE order_id = ?`;
      await query(updateSQL, [newStatus, orderId]);
      
      // Try to record history (optional - don't fail if table doesn't exist)
      try {
        const historySQL = `
          INSERT INTO order_status_history (order_id, old_status, new_status, changed_by)
          VALUES (?, ?, ?, ?)
        `;
        await query(historySQL, [orderId, oldStatus, newStatus, changedBy]);
      } catch (historyError) {
        console.log('⚠️ Status history not recorded (table may not exist):', historyError.message);
      }
      
      // Try to create notification (optional)
      try {
        await this.createStatusNotification(orderId, newStatus);
      } catch (notifError) {
        console.log('⚠️ Notification not created:', notifError.message);
      }
      
      console.log(`✅ Order ${orderId} status updated: ${oldStatus} → ${newStatus}`);
      return true;
    } catch (error) {
      console.error('❌ updateOrderStatus error:', error);
      throw error;
    }
  }

  /**
   * Create notification when order status changes
   */
  async createStatusNotification(orderId, newStatus) {
    try {
      // Get customer user_id
      const orderSQL = `
        SELECT o.customer_id, c.user_id 
        FROM orders o 
        JOIN customers c ON o.customer_id = c.customer_id 
        WHERE o.order_id = ?
      `;
      const orders = await query(orderSQL, [orderId]);
      
      if (orders.length === 0) return;
      
      const userId = orders[0].user_id;
      
      // Create notification
      const notificationSQL = `
        INSERT INTO notifications (user_id, notification_type_id, notification_content)
        VALUES (?, 1, ?)
      `;
      const content = `Đơn hàng #${orderId} đã được cập nhật trạng thái: ${newStatus}`;
      await query(notificationSQL, [userId, content]);
    } catch (error) {
      console.error('❌ createStatusNotification error:', error);
    }
  }

  /**
   * Get order status options
   */
  getStatusOptions() {
    return [
      'Chờ xác nhận',
      'Đã xác nhận',
      'Đang giao hàng',
      'Hoàn thành',
      'Đã hủy'
    ];
  }

  /**
   * Get order details
   */
  async getOrderDetails(orderId) {
    const orderSQL = `SELECT * FROM view_orders WHERE order_id = ?`;
    const orders = await query(orderSQL, [orderId]);
    
    if (orders.length === 0) return null;
    
    const order = orders[0];
    
    // Get order items
    const itemsSQL = `SELECT * FROM view_order_detail WHERE order_id = ?`;
    order.items = await query(itemsSQL, [orderId]);
    
    // Get status history
    const historySQL = `
      SELECT * FROM order_status_history 
      WHERE order_id = ? 
      ORDER BY changed_at DESC
    `;
    order.statusHistory = await query(historySQL, [orderId]);
    
    return order;
  }
}

module.exports = new OrderAdminService();
