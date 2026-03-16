/**
 * Discount Code Service
 * Handles discount code validation and application
 */

const db = require('../config/db/connect');
const util = require('util');
const query = util.promisify(db.query).bind(db);

class DiscountService {
  /**
   * Validate and apply discount code
   * @param {string} code - Discount code
   * @param {number} orderTotal - Order total before discount
   * @param {string} customerId - Customer ID
   * @returns {Promise<{valid: boolean, discount: number, message: string}>}
   */
  async applyDiscount(code, orderTotal, customerId) {
    try {
      // Find discount code
      const codeSQL = `
        SELECT * FROM discount_codes 
        WHERE code = ? 
        AND is_active = 1 
        AND start_date <= NOW() 
        AND end_date >= NOW()
      `;
      const codes = await query(codeSQL, [code.toUpperCase()]);
      
      if (codes.length === 0) {
        return { valid: false, discount: 0, message: 'Mã giảm giá không hợp lệ hoặc đã hết hạn' };
      }
      
      const discountCode = codes[0];
      
      // Check usage limit
      if (discountCode.max_uses !== null && discountCode.current_uses >= discountCode.max_uses) {
        return { valid: false, discount: 0, message: 'Mã giảm giá đã hết lượt sử dụng' };
      }
      
      // Check minimum order value
      if (orderTotal < discountCode.min_order_value) {
        return { 
          valid: false, 
          discount: 0, 
          message: `Đơn hàng tối thiểu ${this.formatCurrency(discountCode.min_order_value)} để sử dụng mã này` 
        };
      }
      
      // Check if customer already used this code
      const usageSQL = `
        SELECT * FROM discount_code_usage 
        WHERE code_id = ? AND customer_id = ?
      `;
      const usages = await query(usageSQL, [discountCode.code_id, customerId]);
      
      if (usages.length > 0) {
        return { valid: false, discount: 0, message: 'Bạn đã sử dụng mã giảm giá này rồi' };
      }
      
      // Calculate discount
      let discountAmount = 0;
      if (discountCode.discount_type === 'percentage') {
        discountAmount = Math.floor(orderTotal * discountCode.discount_value / 100);
      } else {
        discountAmount = discountCode.discount_value;
      }
      
      // Ensure discount doesn't exceed order total
      discountAmount = Math.min(discountAmount, orderTotal);
      
      return {
        valid: true,
        discount: discountAmount,
        discountCode: discountCode,
        finalTotal: orderTotal - discountAmount,
        message: `Áp dụng mã giảm giá thành công! Giảm ${this.formatCurrency(discountAmount)}`
      };
    } catch (error) {
      console.error('❌ applyDiscount error:', error);
      return { valid: false, discount: 0, message: 'Lỗi khi áp dụng mã giảm giá' };
    }
  }

  /**
   * Record discount code usage
   */
  async recordUsage(codeId, customerId, orderId) {
    try {
      // Insert usage record
      const insertSQL = `
        INSERT INTO discount_code_usage (code_id, customer_id, order_id)
        VALUES (?, ?, ?)
      `;
      await query(insertSQL, [codeId, customerId, orderId]);
      
      // Increment usage count
      const updateSQL = `
        UPDATE discount_codes SET current_uses = current_uses + 1 WHERE code_id = ?
      `;
      await query(updateSQL, [codeId]);
      
      return true;
    } catch (error) {
      console.error('❌ recordUsage error:', error);
      return false;
    }
  }

  /**
   * Get all active discount codes (for admin)
   */
  async getActiveCodes() {
    const sql = `
      SELECT * FROM discount_codes 
      WHERE is_active = 1 
      ORDER BY created_at DESC
    `;
    return await query(sql);
  }

  /**
   * Create new discount code (admin)
   */
  async createCode(codeData) {
    const insertSQL = `
      INSERT INTO discount_codes (code, discount_type, discount_value, min_order_value, max_uses, start_date, end_date, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    `;
    
    const result = await query(insertSQL, [
      codeData.code.toUpperCase(),
      codeData.discount_type,
      codeData.discount_value,
      codeData.min_order_value || 0,
      codeData.max_uses || null,
      codeData.start_date,
      codeData.end_date
    ]);
    
    return result.insertId;
  }

  /**
   * Deactivate discount code
   */
  async deactivateCode(codeId) {
    const updateSQL = `UPDATE discount_codes SET is_active = 0 WHERE code_id = ?`;
    await query(updateSQL, [codeId]);
    return true;
  }

  /**
   * Check if customer has used a specific code
   */
  async hasCustomerUsedCode(codeId, customerId) {
    if (!customerId) return false;
    const sql = `SELECT * FROM discount_code_usage WHERE code_id = ? AND customer_id = ?`;
    const results = await query(sql, [codeId, customerId]);
    return results.length > 0;
  }

  /**
   * Format currency helper
   */
  formatCurrency(amount) {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  }
}

module.exports = new DiscountService();
