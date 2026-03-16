const db = require('../config/db/connect');
const util = require('node:util');
const query = util.promisify(db.query).bind(db);

const general = function () { };

// ====================
// 🔹 HÀM XỬ LÝ DATETIME
// ====================
general.toXDDMMYYYY = function (datetime) {
    if (!datetime) return '';
    const days = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
    let day = days[datetime.getDay()];
    let date = datetime.getDate().toString().padStart(2, '0');
    let month = (datetime.getMonth() + 1).toString().padStart(2, '0');
    let year = datetime.getFullYear();
    return `${day}, ngày ${date} tháng ${month} năm ${year}`;
};

general.toDDthangMMnamYYYY = function (datetime) {
    if (!datetime) return '';
    let date = datetime.getDate().toString().padStart(2, '0');
    let month = (datetime.getMonth() + 1).toString().padStart(2, '0');
    let year = datetime.getFullYear();
    return `${date} tháng ${month} năm ${year}`;
};

general.toDDMMYYYY = function (datetime) {
    if (!datetime) return '';
    let date = datetime.getDate().toString().padStart(2, '0');
    let month = (datetime.getMonth() + 1).toString().padStart(2, '0');
    let year = datetime.getFullYear();
    return `${date}/${month}/${year}`;
};

general.toDDMMYYYYHHMM = function (datetime) {
    if (!datetime) return '';
    return `${general.toDDMMYYYY(datetime)} ${general.toHHMM(datetime)}`;
};

general.toHHMM = function (datetime) {
    if (!datetime) return '';
    let hour = datetime.getHours().toString().padStart(2, '0');
    let minute = datetime.getMinutes().toString().padStart(2, '0');
    return `${hour}:${minute}`;
};

// ====================
// 🔹 HÀM XỬ LÝ TIỀN TỆ
// ====================
general.toCurrency = function (money) {
    if (money === null || money === undefined || isNaN(money)) {
        return '0đ';
    }
    const num = Number(money);
    return num.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + 'đ';
};

// ====================
// 🔹 LẤY ID SẢN PHẨM / DANH MỤC
// ====================
general.getProductId = async (product_variant_id) => {
    const sql = `SELECT product_id FROM product_variants WHERE product_variant_id = ?`;
    const result = await query(sql, [product_variant_id]);
    return result?.[0]?.product_id || null;
};

general.getCategoryId = async (product_id) => {
    const sql = `SELECT category_id FROM view_product_variants WHERE product_id = ?`;
    const result = await query(sql, [product_id]);
    return result?.[0]?.category_id || null;
};

// ====================
// 🔹 DANH MỤC & SẢN PHẨM
// ====================
general.getCates = async () => {
    const sql = `
        SELECT c.*, COUNT(p.product_id) AS category_count
        FROM categories c
        LEFT JOIN products p ON p.category_id = c.category_id AND p.product_is_display = 1
        GROUP BY c.category_id;
    `;

    return new Promise((resolve) => {
        db.query(sql, async (err, cates) => {
            if (err) {
                console.log('❌ getCates error:', err);
                resolve([]);
                return;
            }

            const promises = cates.map(async (cate) => {
                cate.bestSellerProductsOfCates = await general.getBestSellerProductsOfCates(cate.category_id, 8);
                return cate;
            });

            resolve(await Promise.all(promises));
        });
    });
};

// ====================
// 🔹 SẢN PHẨM BÁN CHẠY
// ====================
general.getBestSellerProductsOfCates = async (category_id, limit = 8) => {
    if (!category_id) return [];
    const sql = `
        SELECT * FROM view_products_resume
        WHERE category_id = ?
        ORDER BY product_variant_is_bestseller DESC
        LIMIT ?
    `;
    try {
        return await query(sql, [category_id, limit]);
    } catch (err) {
        console.log('❌ getBestSellerProductsOfCates error:', err);
        return [];
    }
};

// ====================
// 🔹 SẢN PHẨM NỔI BẬT
// ====================
general.getOutstandingProducts = async () => {
    const sql = `
        SELECT * FROM view_products_resume
        ORDER BY product_view_count DESC
        LIMIT 7
    `;
    try {
        return await query(sql);
    } catch (err) {
        console.log('❌ getOutstandingProducts error:', err);
        return [];
    }
};

// ====================
// 🔹 SẢN PHẨM MỚI NHẤT
// ====================
general.getNewProducts = async () => {
    const sql = `
        SELECT * FROM view_products_resume
        ORDER BY product_lastdate_added DESC
    `;
    try {
        return await query(sql);
    } catch (err) {
        console.log('❌ getNewProducts error:', err);
        return [];
    }
};

// ====================
// 🔹 SẢN PHẨM GIẢM GIÁ
// ====================
general.getDiscountProducts = async () => {
    const sql = `
        SELECT * FROM view_product_variants
        WHERE discount_amount IS NOT NULL
        ORDER BY discount_amount DESC
    `;
    try {
        return await query(sql);
    } catch (err) {
        console.log('❌ getDiscountProducts error:', err);
        return [];
    }
};

// ====================
// 🔹 SẢN PHẨM CÙNG DANH MỤC
// ====================
general.getCateProducts = async (req, product_variant_id, limit = 8) => {
    const product_id = await general.getProductId(product_variant_id);
    let category_id = await general.getCategoryId(product_id);
    category_id = req.query.category_id || category_id;

    if (!category_id) return [];

    const sql = `
        SELECT * FROM view_products_resume
        WHERE category_id = ?
        ORDER BY product_variant_is_bestseller DESC
        LIMIT ?
    `;
    try {
        return await query(sql, [category_id, limit]);
    } catch (err) {
        console.log('❌ getCateProducts error:', err);
        return [];
    }
};

// ====================
// 🔹 SẢN PHẨM KHÁC DANH MỤC
// ====================
general.getNotCateProducts = async (req, product_variant_id, limit = 8) => {
    const product_id = await general.getProductId(product_variant_id);
    let category_id = await general.getCategoryId(product_id);
    category_id = req.query.category_id || category_id;

    if (!category_id) return [];

    const sql = `
        SELECT * FROM view_products_resume
        WHERE category_id != ?
        ORDER BY product_variant_is_bestseller DESC
        LIMIT ?
    `;
    try {
        return await query(sql, [category_id, limit]);
    } catch (err) {
        console.log('❌ getNotCateProducts error:', err);
        return [];
    }
};

// ====================
// 🔹 CHI TIẾT SẢN PHẨM
// ====================
general.getVariantProduct = async (product_variant_id) => {
    const sql = `
        SELECT 
            pv.*,
            p.product_name,
            p.product_avt_img,
            p.product_id,
            p.category_id,
            d.discount_amount
        FROM product_variants pv
        LEFT JOIN products p ON pv.product_id = p.product_id
        LEFT JOIN discounts d ON pv.discount_id = d.discount_id
        WHERE pv.product_variant_id = ?
    `;
    try {
        return await query(sql, [product_variant_id]);
    } catch (err) {
        console.log('❌ getVariantProduct error:', err);
        return [];
    }
};

// ====================
// 🔹 BIẾN THỂ SẢN PHẨM
// ====================
general.getProductVariants = async (product_variant_id) => {
    const product_id = await general.getProductId(product_variant_id);
    const sql = `SELECT * FROM view_product_variant_detail WHERE product_id = ?`;
    try {
        return await query(sql, [product_id]);
    } catch (err) {
        console.log('❌ getProductVariants error:', err);
        return [];
    }
};

// ====================
// 🔹 ĐỊNH DẠNG HÀM XUẤT RA
// ====================
general.formatFunction = async () => ({
    toCurrency: general.toCurrency,
    toDDMMYYYY: general.toDDMMYYYY,
    toHHMM: general.toHHMM,
});

module.exports = general;
