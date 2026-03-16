/**
 * Statistics Service
 * Handles dashboard statistics and reporting
 */

const db = require('../config/db/connect');
const util = require('util');
const query = util.promisify(db.query).bind(db);

class StatisticsService {
  /**
   * Get dashboard summary statistics
   */
  async getDashboardSummary(startDate = null, endDate = null) {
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
    
    // Total orders
    const ordersSQL = `SELECT COUNT(*) as total FROM orders WHERE 1=1 ${dateFilter}`;
    const ordersResult = await query(ordersSQL, params);
    
    // Total revenue (completed orders)
    const revenueSQL = `
      SELECT COALESCE(SUM(od.order_detail_quantity * pv.product_variant_price), 0) as total
      FROM orders o
      JOIN order_details od ON o.order_id = od.order_id
      JOIN product_variants pv ON od.product_variant_id = pv.product_variant_id
      WHERE o.order_status = 'Hoàn thành' ${dateFilter}
    `;
    const revenueResult = await query(revenueSQL, params);
    
    // Total customers
    const customersSQL = `SELECT COUNT(DISTINCT customer_id) as total FROM orders WHERE 1=1 ${dateFilter}`;
    const customersResult = await query(customersSQL, params);
    
    // Total products sold
    const productsSoldSQL = `
      SELECT COALESCE(SUM(od.order_detail_quantity), 0) as total
      FROM orders o
      JOIN order_details od ON o.order_id = od.order_id
      WHERE o.order_status = 'Hoàn thành' ${dateFilter}
    `;
    const productsSoldResult = await query(productsSoldSQL, params);
    
    return {
      totalOrders: ordersResult[0].total,
      totalRevenue: revenueResult[0].total,
      totalCustomers: customersResult[0].total,
      totalProductsSold: productsSoldResult[0].total
    };
  }

  /**
   * Get top selling products
   */
  async getTopProducts(limit = 10, startDate = null, endDate = null) {
    let dateFilter = '';
    const params = [];
    
    if (startDate) {
      dateFilter += ` AND o.order_date >= ?`;
      params.push(startDate);
    }
    if (endDate) {
      dateFilter += ` AND o.order_date <= ?`;
      params.push(endDate);
    }
    
    params.push(limit);
    
    const sql = `
      SELECT 
        p.product_id,
        p.product_name,
        p.product_avt_img,
        SUM(od.order_detail_quantity) as total_sold,
        SUM(od.order_detail_quantity * pv.product_variant_price) as total_revenue
      FROM orders o
      JOIN order_details od ON o.order_id = od.order_id
      JOIN product_variants pv ON od.product_variant_id = pv.product_variant_id
      JOIN products p ON pv.product_id = p.product_id
      WHERE o.order_status = 'Hoàn thành' ${dateFilter}
      GROUP BY p.product_id, p.product_name, p.product_avt_img
      ORDER BY total_sold DESC
      LIMIT ?
    `;
    
    return await query(sql, params);
  }


  /**
   * Get revenue by date range (for charts)
   */
  async getRevenueByDate(startDate, endDate, groupBy = 'day') {
    let dateFormat;
    switch (groupBy) {
      case 'month':
        dateFormat = '%Y-%m';
        break;
      case 'week':
        dateFormat = '%Y-%u';
        break;
      default:
        dateFormat = '%Y-%m-%d';
    }
    
    const sql = `
      SELECT 
        DATE_FORMAT(o.order_date, '${dateFormat}') as period,
        COUNT(DISTINCT o.order_id) as order_count,
        COALESCE(SUM(od.order_detail_quantity * pv.product_variant_price), 0) as revenue
      FROM orders o
      JOIN order_details od ON o.order_id = od.order_id
      JOIN product_variants pv ON od.product_variant_id = pv.product_variant_id
      WHERE o.order_status = 'Hoàn thành'
        AND o.order_date >= ?
        AND o.order_date <= ?
      GROUP BY period
      ORDER BY period
    `;
    
    return await query(sql, [startDate, endDate]);
  }

  /**
   * Export data to CSV format
   */
  async exportToCSV(type, startDate = null, endDate = null) {
    let data;
    let headers;
    let rowMapper;
    
    switch (type) {
      case 'orders':
        data = await this.getOrdersForExport(startDate, endDate);
        headers = ['Mã đơn', 'Khách hàng', 'SĐT', 'Địa chỉ', 'Ngày đặt', 'Trạng thái', 'Tổng tiền'];
        rowMapper = (row) => [
          row.order_id,
          row.order_name,
          row.order_phone,
          row.order_delivery_address,
          this.formatDate(row.order_date),
          row.order_status,
          this.formatCurrency(row.total)
        ];
        break;
      case 'products':
        data = await this.getTopProducts(100, startDate, endDate);
        headers = ['Mã SP', 'Tên sản phẩm', 'Số lượng bán', 'Doanh thu'];
        rowMapper = (row) => [
          row.product_id,
          row.product_name,
          row.total_sold,
          this.formatCurrency(row.total_revenue)
        ];
        break;
      case 'revenue':
        data = await this.getRevenueByDate(startDate, endDate, 'day');
        headers = ['Ngày', 'Số đơn', 'Doanh thu'];
        rowMapper = (row) => [
          row.period,
          row.order_count,
          this.formatCurrency(row.revenue)
        ];
        break;
      default:
        return null;
    }
    
    // Convert to CSV with proper formatting
    let csv = headers.join(',') + '\r\n';
    data.forEach(row => {
      const values = rowMapper(row).map(v => {
        // Escape quotes and wrap in quotes
        const escaped = String(v).replace(/"/g, '""');
        return `"${escaped}"`;
      });
      csv += values.join(',') + '\r\n';
    });
    
    return csv;
  }

  /**
   * Format date for CSV
   */
  formatDate(date) {
    if (!date) return '';
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${day}/${month}/${year} ${hours}:${minutes}`;
  }

  /**
   * Format currency for CSV
   */
  formatCurrency(amount) {
    if (!amount) return '0';
    return new Intl.NumberFormat('vi-VN').format(amount) + ' VNĐ';
  }

  /**
   * Get orders for export
   */
  async getOrdersForExport(startDate = null, endDate = null) {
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
    
    const sql = `
      SELECT 
        o.order_id,
        o.order_name,
        o.order_phone,
        o.order_delivery_address,
        o.order_date,
        o.order_status,
        COALESCE(SUM(od.order_detail_quantity * pv.product_variant_price), 0) as total
      FROM orders o
      LEFT JOIN order_details od ON o.order_id = od.order_id
      LEFT JOIN product_variants pv ON od.product_variant_id = pv.product_variant_id
      WHERE 1=1 ${dateFilter}
      GROUP BY o.order_id
      ORDER BY o.order_date DESC
    `;
    
    return await query(sql, params);
  }

  /**
   * Get order status distribution
   */
  async getOrderStatusDistribution(startDate = null, endDate = null) {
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
    
    const sql = `
      SELECT order_status, COUNT(*) as count
      FROM orders
      WHERE 1=1 ${dateFilter}
      GROUP BY order_status
    `;
    
    return await query(sql, params);
  }
}

module.exports = new StatisticsService();
