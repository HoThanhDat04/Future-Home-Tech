/**
 * Product Admin Model
 * Database queries for product CRUD operations in admin panel
 */

const db = require('../../config/db/connect');
const util = require('util');
const query = util.promisify(db.query).bind(db);

const productAdmin = {};

/**
 * Get all products with pagination and search
 */
productAdmin.getProducts = async (searchKey = '', page = 1, limit = 10) => {
  let countSQL = `SELECT COUNT(*) as total FROM products WHERE product_is_display = 1`;
  let productsSQL = `
    SELECT p.*, c.category_name, s.supplier_name,
           MIN(pv.product_variant_price) as min_price,
           SUM(pv.product_variant_available) as total_stock
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.category_id
    LEFT JOIN suppliers s ON p.supplier_id = s.supplier_id
    LEFT JOIN product_variants pv ON p.product_id = pv.product_id
    WHERE p.product_is_display = 1
  `;
  const params = [];
  const countParams = [];

  if (searchKey) {
    countSQL += ` AND product_name LIKE ?`;
    productsSQL += ` AND p.product_name LIKE ?`;
    params.push(`%${searchKey}%`);
    countParams.push(`%${searchKey}%`);
  }

  productsSQL += ` GROUP BY p.product_id ORDER BY p.product_id DESC`;

  const countResult = await query(countSQL, countParams);
  const total = countResult[0].total;
  const totalPages = Math.ceil(total / limit) || 1;
  const offset = (page - 1) * limit;

  productsSQL += ` LIMIT ? OFFSET ?`;
  params.push(limit, offset);

  const products = await query(productsSQL, params);

  return { products, total, page, totalPages, limit };
};

/**
 * Get product by ID with full details
 */
productAdmin.getProductById = async (productId) => {
  const productSQL = `
    SELECT p.*, c.category_name, s.supplier_name
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.category_id
    LEFT JOIN suppliers s ON p.supplier_id = s.supplier_id
    WHERE p.product_id = ?
  `;
  const products = await query(productSQL, [productId]);
  
  if (products.length === 0) return null;
  
  const product = products[0];
  
  // Get variants
  const variantsSQL = `
    SELECT pv.*, d.discount_amount
    FROM product_variants pv
    LEFT JOIN discounts d ON pv.discount_id = d.discount_id
    WHERE pv.product_id = ? AND pv.product_variant_is_display = 1
  `;
  product.variants = await query(variantsSQL, [productId]);
  
  // Get images
  const imagesSQL = `SELECT * FROM product_imgs WHERE product_id = ?`;
  product.images = await query(imagesSQL, [productId]);
  
  return product;
};


/**
 * Create new product
 */
productAdmin.createProduct = async (productData) => {
  const productId = `PRD${Date.now()}${Math.floor(Math.random() * 1000)}`;
  
  const insertSQL = `
    INSERT INTO products (
      product_id, category_id, supplier_id, product_name,
      product_avt_img, product_description, product_period, product_is_display
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 1)
  `;
  
  await query(insertSQL, [
    productId,
    productData.category_id,
    productData.supplier_id,
    productData.product_name,
    productData.product_avt_img || null,
    productData.product_description || null,
    productData.product_period || 12
  ]);
  
  return productId;
};

/**
 * Update product
 */
productAdmin.updateProduct = async (productId, updates) => {
  const updateFields = [];
  const values = [];

  const allowedFields = ['product_name', 'category_id', 'supplier_id', 
                         'product_avt_img', 'product_description', 'product_period'];
  
  for (const field of allowedFields) {
    if (updates[field] !== undefined) {
      updateFields.push(`${field} = ?`);
      values.push(updates[field]);
    }
  }

  if (updateFields.length === 0) return false;

  values.push(productId);
  const updateSQL = `UPDATE products SET ${updateFields.join(', ')} WHERE product_id = ?`;
  
  await query(updateSQL, values);
  return true;
};

/**
 * Soft delete product
 */
productAdmin.deleteProduct = async (productId) => {
  // Soft delete - mark as not displayed
  await query(`UPDATE products SET product_is_display = 0 WHERE product_id = ?`, [productId]);
  await query(`UPDATE product_variants SET product_variant_is_display = 0 WHERE product_id = ?`, [productId]);
  return true;
};

/**
 * Get all categories for dropdown
 */
productAdmin.getCategories = async () => {
  return await query(`SELECT category_id, category_name FROM categories ORDER BY category_name`);
};

/**
 * Get all suppliers for dropdown
 */
productAdmin.getSuppliers = async () => {
  return await query(`SELECT supplier_id, supplier_name FROM suppliers ORDER BY supplier_name`);
};

/**
 * Create product variant
 */
productAdmin.createVariant = async (productId, variantData) => {
  const variantId = `VAR${Date.now()}${Math.floor(Math.random() * 1000)}`;
  
  const insertSQL = `
    INSERT INTO product_variants (
      product_variant_id, product_id, discount_id, product_variant_name,
      product_variant_price, product_variant_available, product_variant_is_stock,
      product_variant_is_bestseller, product_variant_is_display
    ) VALUES (?, ?, ?, ?, ?, ?, 1, ?, 1)
  `;
  
  await query(insertSQL, [
    variantId,
    productId,
    variantData.discount_id || null,
    variantData.variant_name,
    variantData.price,
    variantData.available || 100,
    variantData.is_bestseller ? 1 : 0
  ]);
  
  return variantId;
};

/**
 * Update product variant
 */
productAdmin.updateVariant = async (variantId, updates) => {
  const updateFields = [];
  const values = [];

  const allowedFields = ['product_variant_name', 'product_variant_price', 
                         'product_variant_available', 'discount_id', 'product_variant_is_bestseller'];
  
  for (const field of allowedFields) {
    if (updates[field] !== undefined) {
      updateFields.push(`${field} = ?`);
      values.push(updates[field]);
    }
  }

  if (updateFields.length === 0) return false;

  values.push(variantId);
  const updateSQL = `UPDATE product_variants SET ${updateFields.join(', ')} WHERE product_variant_id = ?`;
  
  await query(updateSQL, values);
  return true;
};

/**
 * Delete product variant (soft delete)
 */
productAdmin.deleteVariant = async (variantId) => {
  await query(`UPDATE product_variants SET product_variant_is_display = 0 WHERE product_variant_id = ?`, [variantId]);
  return true;
};

module.exports = productAdmin;
