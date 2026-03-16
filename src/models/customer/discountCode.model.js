/**
 * Discount Code Model
 * Database queries for discount code operations
 */

const db = require('../../config/db/connect');
const util = require('util');
const query = util.promisify(db.query).bind(db);

const discountCode = {};

/**
 * Get discount code by code string
 */
discountCode.getByCode = async (code) => {
  const sql = `
    SELECT * FROM discount_codes 
    WHERE code = ? 
    AND is_active = 1 
    AND start_date <= NOW() 
    AND end_date >= NOW()
  `;
  const results = await query(sql, [code.toUpperCase()]);
  return results[0] || null;
};

/**
 * Check if customer has used this code
 */
discountCode.hasCustomerUsed = async (codeId, customerId) => {
  const sql = `SELECT * FROM discount_code_usage WHERE code_id = ? AND customer_id = ?`;
  const results = await query(sql, [codeId, customerId]);
  return results.length > 0;
};

/**
 * Record discount code usage
 */
discountCode.recordUsage = async (codeId, customerId, orderId) => {
  const insertSQL = `INSERT INTO discount_code_usage (code_id, customer_id, order_id) VALUES (?, ?, ?)`;
  await query(insertSQL, [codeId, customerId, orderId]);
  
  const updateSQL = `UPDATE discount_codes SET current_uses = current_uses + 1 WHERE code_id = ?`;
  await query(updateSQL, [codeId]);
};

/**
 * Get all discount codes (for admin)
 */
discountCode.getAll = async (page = 1, limit = 20) => {
  const countSQL = `SELECT COUNT(*) as total FROM discount_codes`;
  const countResult = await query(countSQL);
  const total = countResult[0].total;
  const totalPages = Math.ceil(total / limit) || 1;
  const offset = (page - 1) * limit;
  
  const sql = `SELECT * FROM discount_codes ORDER BY created_at DESC LIMIT ? OFFSET ?`;
  const codes = await query(sql, [limit, offset]);
  
  return { codes, total, page, totalPages, limit };
};

/**
 * Create new discount code
 */
discountCode.create = async (data) => {
  const sql = `
    INSERT INTO discount_codes (code, discount_type, discount_value, min_order_value, max_uses, start_date, end_date, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1)
  `;
  const result = await query(sql, [
    data.code.toUpperCase(),
    data.discount_type,
    data.discount_value,
    data.min_order_value || 0,
    data.max_uses || null,
    data.start_date,
    data.end_date
  ]);
  return result.insertId;
};

/**
 * Update discount code
 */
discountCode.update = async (codeId, data) => {
  const fields = [];
  const values = [];
  
  if (data.discount_value !== undefined) { fields.push('discount_value = ?'); values.push(data.discount_value); }
  if (data.min_order_value !== undefined) { fields.push('min_order_value = ?'); values.push(data.min_order_value); }
  if (data.max_uses !== undefined) { fields.push('max_uses = ?'); values.push(data.max_uses); }
  if (data.end_date !== undefined) { fields.push('end_date = ?'); values.push(data.end_date); }
  if (data.is_active !== undefined) { fields.push('is_active = ?'); values.push(data.is_active); }
  
  if (fields.length === 0) return false;
  
  values.push(codeId);
  const sql = `UPDATE discount_codes SET ${fields.join(', ')} WHERE code_id = ?`;
  await query(sql, values);
  return true;
};

/**
 * Deactivate discount code
 */
discountCode.deactivate = async (codeId) => {
  const sql = `UPDATE discount_codes SET is_active = 0 WHERE code_id = ?`;
  await query(sql, [codeId]);
};

module.exports = discountCode;
