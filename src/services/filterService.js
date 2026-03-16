/**
 * Filter Service
 * Handles product filtering by price range, brand, and other criteria
 */

const db = require('../config/db/connect');
const util = require('util');
const query = util.promisify(db.query).bind(db);

class FilterService {
  /**
   * Filter products by multiple criteria
   * @param {Object} filters - { minPrice, maxPrice, brandId, categoryId }
   * @param {Object} pagination - { page, limit }
   * @returns {Promise<{products: Array, total: number}>}
   */
  async filterProducts(filters, pagination = { page: 1, limit: 24 }) {
    const { minPrice, maxPrice, brandId, categoryId, searchKey, discount } = filters;
    const { page, limit } = pagination;
    
    let whereConditions = [];
    let params = [];
    
    // Base query
    let countSQL = `SELECT COUNT(DISTINCT p.product_id) as total FROM products p
                    LEFT JOIN product_variants pv ON p.product_id = pv.product_id
                    LEFT JOIN suppliers s ON p.supplier_id = s.supplier_id
                    LEFT JOIN categories c ON p.category_id = c.category_id
                    LEFT JOIN discounts d ON pv.discount_id = d.discount_id
                    WHERE p.product_is_display = 1`;
    
    let productsSQL = `SELECT DISTINCT
                        p.product_id,
                        p.product_name,
                        p.product_avt_img,
                        p.product_rate,
                        p.product_view_count,
                        c.category_id,
                        c.category_name,
                        s.supplier_id,
                        s.supplier_name,
                        MIN(pv.product_variant_price) as min_price,
                        MAX(pv.product_variant_added_date) as product_lastdate_added,
                        MAX(IFNULL(d.discount_amount, 0)) as discount_amount,
                        MAX(pv.product_variant_is_bestseller) as product_variant_is_bestseller
                      FROM products p
                      LEFT JOIN product_variants pv ON p.product_id = pv.product_id
                      LEFT JOIN suppliers s ON p.supplier_id = s.supplier_id
                      LEFT JOIN categories c ON p.category_id = c.category_id
                      LEFT JOIN discounts d ON pv.discount_id = d.discount_id
                      WHERE p.product_is_display = 1`;
    
    // Price range filter
    if (minPrice !== undefined && minPrice !== null) {
      whereConditions.push('pv.product_variant_price >= ?');
      params.push(minPrice);
    }
    
    if (maxPrice !== undefined && maxPrice !== null) {
      whereConditions.push('pv.product_variant_price <= ?');
      params.push(maxPrice);
    }
    
    // Brand/Supplier filter
    if (brandId) {
      whereConditions.push('s.supplier_id = ?');
      params.push(brandId);
    }
    
    // Category filter
    if (categoryId) {
      whereConditions.push('c.category_id = ?');
      params.push(categoryId);
    }
    
    // Search keyword
    if (searchKey) {
      whereConditions.push('(p.product_name LIKE ? OR c.category_name LIKE ?)');
      params.push(`%${searchKey}%`, `%${searchKey}%`);
    }
    
    // Discount filter
    if (discount) {
      whereConditions.push('d.discount_amount IS NOT NULL AND d.discount_amount > 0');
    }
    
    // Add WHERE conditions
    if (whereConditions.length > 0) {
      const whereClause = ' AND ' + whereConditions.join(' AND ');
      countSQL += whereClause;
      productsSQL += whereClause;
    }
    
    // Group by for products query
    productsSQL += ` GROUP BY p.product_id, p.product_name, p.product_avt_img, p.product_rate, 
                     p.product_view_count, c.category_id, c.category_name, s.supplier_id, s.supplier_name`;
    
    // Get total count
    const countResult = await query(countSQL, params);
    const total = countResult[0].total;
    
    // Calculate pagination
    const totalPages = Math.ceil(total / limit);
    const currentPage = Math.min(Math.max(1, page), totalPages || 1);
    const offset = (currentPage - 1) * limit;
    
    // Add pagination
    productsSQL += ` ORDER BY product_variant_is_bestseller DESC, product_view_count DESC LIMIT ? OFFSET ?`;
    params.push(limit, offset);
    
    // Get products
    const products = await query(productsSQL, params);
    
    return {
      products,
      total,
      page: currentPage,
      totalPages,
      limit
    };
  }
  
  /**
   * Get available filter options (brands, price ranges)
   * @returns {Promise<{brands: Array, priceRanges: Array}>}
   */
  async getFilterOptions() {
    // Get all brands/suppliers
    const brandsSQL = `SELECT DISTINCT s.supplier_id, s.supplier_name 
                       FROM suppliers s
                       INNER JOIN products p ON s.supplier_id = p.supplier_id
                       WHERE p.product_is_display = 1
                       ORDER BY s.supplier_name`;
    
    const brands = await query(brandsSQL);
    
    // Define price ranges
    const priceRanges = [
      { label: 'Dưới 5 triệu', min: 0, max: 5000000 },
      { label: 'Từ 5tr - 10tr', min: 5000000, max: 10000000 },
      { label: 'Từ 10tr - 15tr', min: 10000000, max: 15000000 },
      { label: 'Từ 15tr - 20tr', min: 15000000, max: 20000000 },
      { label: 'Trên 20 triệu', min: 20000000, max: null }
    ];
    
    return {
      brands,
      priceRanges
    };
  }
}

module.exports = new FilterService();
