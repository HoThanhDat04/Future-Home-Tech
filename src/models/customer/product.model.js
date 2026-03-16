const db = require('../../config/db/connect');
const util = require('node:util');
const query = util.promisify(db.query).bind(db);

const product = {};

// 🟢 Lấy thông tin chi tiết một sản phẩm (theo product_variant_id)
product.getProductInfo = async (product_variant_id) => {
  try {
    const sql = `
      SELECT 
        v.product_variant_id,
        v.product_variant_name,
        v.product_variant_price,
        v.product_variant_available,
        v.product_variant_is_bestseller,
        v.product_id,
        v.product_name,
        v.product_description,
        v.product_rate,
        v.product_period,
        v.product_avt_img,
        v.category_id,
        v.category_name,
        v.supplier_id,
        v.supplier_name,
        v.discount_id,
        v.discount_name,
        v.discount_description,
        v.discount_amount,
        v.discount_end_date,
        v.product_image
      FROM view_product_variant_detail v
      WHERE v.product_variant_id = ?
      LIMIT 1
    `;
    const rows = await query(sql, [product_variant_id]);
    return rows.length > 0 ? rows[0] : null;
    
  } catch (err) {
    console.error('❌ getProductInfo error:', err);
    return null;
  }
};


// 🟢 Lấy các phiên bản (variant) khác cùng sản phẩm
product.getVariantProducts = async (product_id) => {
  try {
    const sql = `
      SELECT 
        pv.product_variant_id,
        pv.product_variant_name,
        pv.product_variant_price,
        IFNULL(d.discount_amount, 0) AS discount_amount,
        d.discount_description,
        d.discount_id
      FROM product_variants pv
      LEFT JOIN discounts d ON pv.discount_id = d.discount_id
      WHERE pv.product_id = ?
    `;
    return await query(sql, [product_id]);
  } catch (err) {
    console.error('❌ getVariantProducts error:', err);
    return [];
  }
};

// 🟢 Lấy hình ảnh theo product_variant_id
product.getProductImgs = async (product_variant_id) => {
  try {
    // Thử lấy từ bảng images trước
    const sql = `
      SELECT 
        i.image_id,
        i.image_url as image_name,
        pv.product_id
      FROM images i
      LEFT JOIN product_variants pv ON i.product_variant_id = pv.product_variant_id
      WHERE i.product_variant_id = ?
    `;
    const images = await query(sql, [product_variant_id]);
    
    // Nếu có hình ảnh trong bảng images, trả về
    if (images && images.length > 0) {
      return images;
    }
    
    // Nếu không có, fallback về product_avt_img
    const fallbackSql = `
      SELECT 
        p.product_id,
        p.product_avt_img as image_name
      FROM product_variants pv
      LEFT JOIN products p ON pv.product_id = p.product_id
      WHERE pv.product_variant_id = ?
    `;
    const fallbackImages = await query(fallbackSql, [product_variant_id]);
    
    return fallbackImages || [];
  } catch (err) {
    console.error('❌ getProductImgs error:', err);
    return [];
  }
};

// 🟢 Lấy thông số kỹ thuật sản phẩm
product.getProductDetails = async (product_variant_id) => {
  try {
    const sql = `
      SELECT 
        pd.detail_name AS product_detail_name,
        pd.detail_value AS product_detail_value
      FROM product_details pd
      JOIN product_variants pv ON pd.product_id = pv.product_id
      WHERE pv.product_variant_id = ?
    `;
    return await query(sql, [product_variant_id]);
  } catch (err) {
    console.error('❌ getProductDetails error:', err);
    return [];
  }
};

// 🟢 Lấy danh sách feedback của sản phẩm
product.getProductFeedbacks = async (product_variant_id) => {
  try {
    const sql = `
      SELECT 
        f.feedback_id,
        f.feedback_content,
        f.feedback_rate,
        f.feedback_date,
        f.product_variant_id,
        u.user_name,
        u.user_avt_img,
        pv.product_variant_name,
        fi.feedback_img_name
      FROM feedbacks f
      JOIN customers c ON f.customer_id = c.customer_id
      JOIN users u ON c.user_id = u.user_id
      LEFT JOIN product_variants pv ON f.product_variant_id = pv.product_variant_id
      LEFT JOIN feedback_imgs fi ON f.feedback_id = fi.feedback_id
      WHERE f.product_variant_id = ?
        AND f.feedback_is_display = 1
      ORDER BY f.feedback_date DESC
    `;
    return await query(sql, [product_variant_id]);
  } catch (err) {
    console.error('❌ getProductFeedbacks error:', err);
    return [];
  }
};

// 🟢 Lấy thống kê đánh giá theo số sao
product.getFeedbackStats = async (product_variant_id) => {
  try {
    const sql = `
      SELECT 
        feedback_rate,
        COUNT(*) as count
      FROM feedbacks
      WHERE product_variant_id = ?
        AND feedback_is_display = 1
      GROUP BY feedback_rate
      ORDER BY feedback_rate DESC
    `;
    const results = await query(sql, [product_variant_id]);
    
    // Tạo object với đầy đủ 5 mức sao
    const stats = {
      5: 0,
      4: 0,
      3: 0,
      2: 0,
      1: 0,
      total: 0
    };
    
    results.forEach(row => {
      stats[row.feedback_rate] = row.count;
      stats.total += row.count;
    });
    
    return stats;
  } catch (err) {
    console.error('❌ getFeedbackStats error:', err);
    return { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0, total: 0 };
  }
};

module.exports = product;
