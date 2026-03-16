/**
 * Product Admin Service
 * Handles CRUD operations for products in admin panel
 */

const db = require('../config/db/connect');
const util = require('util');
const query = util.promisify(db.query).bind(db);

class ProductAdminService {
  /**
   * Generate unique product ID
   */
  generateProductId() {
    return `PRD${Date.now()}${Math.floor(Math.random() * 1000)}`;
  }

  /**
   * Generate unique variant ID
   */
  generateVariantId() {
    return `VAR${Date.now()}${Math.floor(Math.random() * 1000)}`;
  }

  /**
   * Create new product with variants
   * @param {Object} productData - Product information
   * @param {Array} variants - Product variants
   * @returns {Promise<{productId: string, success: boolean}>}
   */
  async createProduct(productData, variants = []) {
    const productId = this.generateProductId();
    
    try {
      // Get category_id from category_name if needed
      let categoryId = productData.category_id;
      if (!categoryId && productData.category_name) {
        const catResult = await query(
          'SELECT category_id FROM categories WHERE category_name = ? LIMIT 1',
          [productData.category_name]
        );
        if (catResult.length > 0) {
          categoryId = catResult[0].category_id;
        }
      }
      
      // Get first supplier if not provided
      let supplierId = productData.supplier_id;
      if (!supplierId) {
        const supResult = await query('SELECT supplier_id FROM suppliers LIMIT 1');
        if (supResult.length > 0) {
          supplierId = supResult[0].supplier_id;
        }
      }
      
      // Insert product
      const insertProductSQL = `
        INSERT INTO products (
          product_id, category_id, supplier_id, product_name, 
          product_avt_img, product_description, product_period, product_is_display
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 1)
      `;
      
      await query(insertProductSQL, [
        productId,
        categoryId,
        supplierId,
        productData.product_name,
        productData.product_avt_img || null,
        productData.product_description || null,
        productData.product_period || 12
      ]);

      // Insert variants if provided
      if (variants.length > 0) {
        for (const variant of variants) {
          const variantId = this.generateVariantId();
          await this.createVariant(productId, variantId, variant);
        }
      }

      return { productId, success: true };
    } catch (error) {
      console.error('❌ createProduct error:', error);
      throw error;
    }
  }

  /**
   * Create product variant
   */
  async createVariant(productId, variantId, variantData) {
    const insertVariantSQL = `
      INSERT INTO product_variants (
        product_variant_id, product_id, discount_id, product_variant_name,
        product_variant_price, product_variant_available, product_variant_is_stock,
        product_variant_is_bestseller, product_variant_is_display
      ) VALUES (?, ?, ?, ?, ?, ?, 1, ?, 1)
    `;
    
    await query(insertVariantSQL, [
      variantId,
      productId,
      variantData.discount_id || null,
      variantData.variant_name,
      variantData.price,
      variantData.available || 100,
      variantData.is_bestseller ? 1 : 0
    ]);
    
    return variantId;
  }

  /**
   * Update existing product
   * @param {string} productId
   * @param {Object} updates
   * @returns {Promise<boolean>}
   */
  async updateProduct(productId, updates) {
    try {
      const updateFields = [];
      const values = [];

      if (updates.product_name) {
        updateFields.push('product_name = ?');
        values.push(updates.product_name);
      }
      if (updates.category_id) {
        updateFields.push('category_id = ?');
        values.push(updates.category_id);
      }
      if (updates.supplier_id) {
        updateFields.push('supplier_id = ?');
        values.push(updates.supplier_id);
      }
      if (updates.product_avt_img) {
        updateFields.push('product_avt_img = ?');
        values.push(updates.product_avt_img);
      }
      if (updates.product_description !== undefined) {
        updateFields.push('product_description = ?');
        values.push(updates.product_description);
      }
      if (updates.product_period) {
        updateFields.push('product_period = ?');
        values.push(updates.product_period);
      }

      if (updateFields.length === 0) return false;

      values.push(productId);
      const updateSQL = `UPDATE products SET ${updateFields.join(', ')} WHERE product_id = ?`;
      
      await query(updateSQL, values);
      return true;
    } catch (error) {
      console.error('❌ updateProduct error:', error);
      throw error;
    }
  }

  /**
   * Soft delete product (mark as hidden)
   * @param {string} productId
   * @returns {Promise<boolean>}
   */
  async deleteProduct(productId) {
    try {
      // Soft delete - mark as not displayed
      const deleteSQL = `UPDATE products SET product_is_display = 0 WHERE product_id = ?`;
      await query(deleteSQL, [productId]);
      
      // Also hide all variants
      const deleteVariantsSQL = `UPDATE product_variants SET product_variant_is_display = 0 WHERE product_id = ?`;
      await query(deleteVariantsSQL, [productId]);
      
      return true;
    } catch (error) {
      console.error('❌ deleteProduct error:', error);
      throw error;
    }
  }

  /**
   * Toggle product display status (show/hide)
   * @param {string} productId
   * @returns {Promise<{isDisplay: boolean}>}
   */
  async toggleProductDisplay(productId) {
    try {
      // Get current display status
      const currentSQL = `SELECT product_is_display FROM products WHERE product_id = ?`;
      const current = await query(currentSQL, [productId]);
      
      if (current.length === 0) {
        throw new Error('Sản phẩm không tồn tại');
      }
      
      const newStatus = current[0].product_is_display === 1 ? 0 : 1;
      
      // Update product display status
      const updateSQL = `UPDATE products SET product_is_display = ? WHERE product_id = ?`;
      await query(updateSQL, [newStatus, productId]);
      
      // Also update all variants
      const updateVariantsSQL = `UPDATE product_variants SET product_variant_is_display = ? WHERE product_id = ?`;
      await query(updateVariantsSQL, [newStatus, productId]);
      
      return { isDisplay: newStatus === 1 };
    } catch (error) {
      console.error('❌ toggleProductDisplay error:', error);
      throw error;
    }
  }

  /**
   * Get product by ID
   */
  async getProductById(productId) {
    const sql = `
      SELECT p.*, c.category_name, s.supplier_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.category_id
      LEFT JOIN suppliers s ON p.supplier_id = s.supplier_id
      WHERE p.product_id = ?
    `;
    const results = await query(sql, [productId]);
    return results[0] || null;
  }

  /**
   * Get all products with pagination (including hidden products for admin)
   */
  async getProducts(searchKey = '', page = 1, limit = 10, includeHidden = true) {
    let countSQL = `SELECT COUNT(*) as total FROM products`;
    let productsSQL = `
      SELECT p.*, c.category_name, s.supplier_name,
             MIN(pv.product_variant_price) as min_price,
             SUM(pv.product_variant_available) as total_stock
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.category_id
      LEFT JOIN suppliers s ON p.supplier_id = s.supplier_id
      LEFT JOIN product_variants pv ON p.product_id = pv.product_id
    `;
    const params = [];
    const countParams = [];
    
    // For admin, show all products including hidden ones
    if (!includeHidden) {
      countSQL += ` WHERE product_is_display = 1`;
      productsSQL += ` WHERE p.product_is_display = 1`;
    }

    if (searchKey) {
      const whereOrAnd = includeHidden ? ' WHERE' : ' AND';
      countSQL += `${whereOrAnd} product_name LIKE ?`;
      productsSQL += `${whereOrAnd} p.product_name LIKE ?`;
      params.push(`%${searchKey}%`);
      countParams.push(`%${searchKey}%`);
    }

    const countResult = await query(countSQL, countParams);
    const total = countResult[0].total;
    const totalPages = Math.ceil(total / limit) || 1;
    const offset = (page - 1) * limit;

    productsSQL += ` GROUP BY p.product_id ORDER BY p.product_id DESC LIMIT ? OFFSET ?`;
    params.push(limit, offset);

    const products = await query(productsSQL, params);

    return { products, total, page, totalPages, limit };
  }

  /**
   * Validate product data
   */
  validateProduct(data) {
    const errors = [];
    
    if (!data.product_name || data.product_name.trim() === '') {
      errors.push('Tên sản phẩm không được để trống');
    }
    if (!data.category_id && !data.category_name) {
      errors.push('Vui lòng chọn danh mục');
    }
    
    return { valid: errors.length === 0, errors };
  }
}

module.exports = new ProductAdminService();
