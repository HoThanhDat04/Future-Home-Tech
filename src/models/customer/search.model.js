const db = require('../../config/db/connect');
const util = require('node:util');
const jwt = require('jsonwebtoken');
const query = util.promisify(db.query).bind(db);
const general = require('../../models/general.model');
const index = require('../../models/customer/index.model');

const search = function () { };

// ============================
// 🔍 TÌM SẢN PHẨM THEO TỪ KHÓA VỚI BỘ LỌC NÂNG CAO
// ============================
search.findProductsBySearchKey = async (req, limit = 24) => {
    const searchKey = req.query.searchKey ?? '';
    const hasDiscount = req.query.discount ? true : false;
    
    // Parse price range from query (format: "min-max" e.g., "5000000-10000000")
    let minPrice = req.query.minPrice ? parseInt(req.query.minPrice) : null;
    let maxPrice = req.query.maxPrice ? parseInt(req.query.maxPrice) : null;
    
    // Handle priceRange parameter (e.g., "5000000-10000000" or "20000000-")
    if (req.query.priceRange) {
        const [min, max] = req.query.priceRange.split('-');
        minPrice = min ? parseInt(min) : null;
        maxPrice = max ? parseInt(max) : null;
    }
    
    const brandId = req.query.brandId ?? null;
    const sortBy = req.query.sort ?? req.query.sortBy ?? 'default';

    let getRowSQL = `SELECT COUNT(*) as total FROM view_products_resume`;
    let getProductsSQL = `SELECT * FROM view_products_resume`;
    const params = [];
    const countParams = [];

    // ----- WHERE điều kiện tìm kiếm -----
    const conditions = [];
    
    if (searchKey) {
        conditions.push(`(product_name LIKE ? OR category_name LIKE ?)`);
        params.push(`%${searchKey}%`, `%${searchKey}%`);
        countParams.push(`%${searchKey}%`, `%${searchKey}%`);
    }
    
    if (hasDiscount) {
        conditions.push(`discount_amount IS NOT NULL AND discount_amount > 0`);
    }
    
    // Price range filter
    if (minPrice !== null) {
        conditions.push(`min_price >= ?`);
        params.push(minPrice);
        countParams.push(minPrice);
    }
    
    if (maxPrice !== null) {
        conditions.push(`min_price <= ?`);
        params.push(maxPrice);
        countParams.push(maxPrice);
    }
    
    // Brand filter (using category as proxy since view doesn't have supplier)
    if (brandId) {
        conditions.push(`category_id = ?`);
        params.push(brandId);
        countParams.push(brandId);
    }
    
    if (conditions.length > 0) {
        const whereClause = ` WHERE ${conditions.join(' AND ')}`;
        getRowSQL += whereClause;
        getProductsSQL += whereClause;
    }

    // ----- Sắp xếp -----
    switch (sortBy) {
        case 'price-asc':
            getProductsSQL += ` ORDER BY min_price ASC`;
            break;
        case 'price-desc':
            getProductsSQL += ` ORDER BY min_price DESC`;
            break;
        case 'newest':
            getProductsSQL += ` ORDER BY product_lastdate_added DESC`;
            break;
        case 'bestseller':
            getProductsSQL += ` ORDER BY product_variant_is_bestseller DESC, product_view_count DESC`;
            break;
        default:
            if (req.query.hotProduct && req.query.newProduct) {
                getProductsSQL += ` ORDER BY product_variant_is_bestseller DESC, product_view_count DESC, product_lastdate_added DESC`;
            } else if (req.query.hotProduct) {
                getProductsSQL += ` ORDER BY product_variant_is_bestseller DESC, product_view_count DESC`;
            } else if (req.query.newProduct) {
                getProductsSQL += ` ORDER BY product_lastdate_added DESC`;
            } else {
                getProductsSQL += ` ORDER BY product_view_count DESC`;
            }
    }

    // ----- Phân trang -----
    let page = req.query.page ? parseInt(req.query.page) : 1;
    if (page < 1) page = 1;

    const rowData = await query(getRowSQL, countParams);
    const totalRow = rowData[0].total;
    const totalPage = totalRow > 0 ? Math.ceil(totalRow / limit) : 1;
    if (page > totalPage) page = totalPage;

    const start = (page - 1) * limit;
    getProductsSQL += ` LIMIT ?, ?`;
    params.push(start, limit);

    const products = await query(getProductsSQL, params);

    return {
        products,
        searchKey,
        totalRow,
        totalPage,
        page,
        limit,
        filters: { minPrice, maxPrice, brandId, sortBy, hasDiscount }
    };
};

// =======================================
// 🔎 TÌM SẢN PHẨM THEO DANH MỤC (CATEGORY)
// =======================================
search.findProductsByCateId = async (req, limit = 24) => {
    const category_id = req.query.category_id ?? '';
    const category_name = req.query.category_name ?? '';
    const params = [];

    let getRowSQL = `SELECT COUNT(*) as total FROM view_products_resume`;
    let getProductsSQL = `SELECT * FROM view_products_resume`;

    // ----- WHERE điều kiện -----
    if (category_id) {
        getRowSQL += ` WHERE category_id = ?`;
        getProductsSQL += ` WHERE category_id = ?`;
        params.push(category_id);
    }

    // ----- Phân trang -----
    let page = req.query.page ? parseInt(req.query.page) : 1;
    if (page < 1) page = 1;

    const rowData = await query(getRowSQL, params);
    const totalRow = rowData[0].total;
    const totalPage = totalRow > 0 ? Math.ceil(totalRow / limit) : 1;
    if (page > totalPage) page = totalPage;

    const start = (page - 1) * limit;
    getProductsSQL += ` LIMIT ${start}, ${limit}`;

    const products = await query(getProductsSQL, params);

    return {
        products,
        category_id,
        category_name,
        totalRow,
        totalPage,
        page,
        limit
    };
};

// ============================
// 🏷️ LẤY DANH SÁCH THƯƠNG HIỆU (SUPPLIERS)
// ============================
search.getBrands = async () => {
    const sql = `SELECT DISTINCT s.supplier_id, s.supplier_name, s.supplier_logo
                 FROM suppliers s
                 INNER JOIN products p ON s.supplier_id = p.supplier_id
                 WHERE p.product_is_display = 1
                 ORDER BY s.supplier_name`;
    return await query(sql);
};

// ============================
// 💰 LẤY KHOẢNG GIÁ
// ============================
search.getPriceRanges = () => {
    return [
        { id: 'less-than-5m', label: 'Dưới 5 triệu', min: 0, max: 5000000 },
        { id: '5m-10m', label: 'Từ 5tr - 10tr', min: 5000000, max: 10000000 },
        { id: '10m-15m', label: 'Từ 10tr - 15tr', min: 10000000, max: 15000000 },
        { id: '15m-20m', label: 'Từ 15tr - 20tr', min: 15000000, max: 20000000 },
        { id: 'greater-than-20m', label: 'Trên 20 triệu', min: 20000000, max: null }
    ];
};

// ============================
// 🔎 GỢI Ý TÌM KIẾM
// ============================
search.getSuggestions = async (keyword, limit = 10) => {
    if (!keyword || keyword.length < 2) return [];
    
    const sql = `SELECT DISTINCT product_name 
                 FROM products 
                 WHERE product_is_display = 1 
                 AND product_name LIKE ?
                 LIMIT ?`;
    
    const results = await query(sql, [`%${keyword}%`, limit]);
    return results.map(r => r.product_name);
};

module.exports = search;
