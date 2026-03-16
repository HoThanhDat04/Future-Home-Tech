const general = require('../../models/general.model');
const product = require('../../models/customer/product.model');
const db = require('../../config/db/connect');
const util = require('node:util');
const jwt = require('jsonwebtoken');
const query = util.promisify(db.query).bind(db);

const index = async function () { };

// 🟢 Đếm số lượng sản phẩm trong giỏ hàng
index.getCountCart = async (customer_id) => {
    const getCountCart = `SELECT * FROM view_count_cart WHERE user_id = '${customer_id}'`;

    return new Promise((resolve, reject) => {
        db.query(getCountCart, (err, countCart) => {
            if (err) {
                console.log('getCountCart error:', err);
                resolve(0);
            } else {
                resolve(countCart[0]?.count_cart || 0);
            }
        });
    });
};

// 🟢 Lấy danh sách giỏ hàng rút gọn
index.getShortCart = async (customer_id) => {
    const getShortCart = `SELECT * FROM view_cart WHERE customer_id = '${customer_id}'`;
    try {
        const shortCart = await query(getShortCart);
        return shortCart;
    } catch (err) {
        console.error('getShortCart error:', err);
        return [];
    }
};

// 🟢 Kiểm tra sản phẩm đã có trong giỏ hàng chưa
index.checkCart = async (customer_id, product_variant_id) => {
    const checkCart = `SELECT * FROM view_cart WHERE customer_id = '${customer_id}' AND product_variant_id = '${product_variant_id}'`;
    try {
        const isExistInCart = await query(checkCart);
        return isExistInCart.length > 0 ? 1 : 0;
    } catch (err) {
        console.error('checkCart error:', err);
        return 0;
    }
};

// 🟢 Lấy danh sách thông báo của user
index.getNoti = async (user_id) => {
    const getNoti = `SELECT * FROM view_notifications WHERE user_id = '${user_id}'`;
    try {
        const noti = await query(getNoti);
        return noti;
    } catch (err) {
        console.error('getNoti error:', err);
        return [];
    }
};

// 🟢 Lấy dữ liệu header của người dùng
index.header_user = async (req) => {
    if (req.user) {
        const user = req.user;
        const shortCarts = await index.getShortCart(req.user.customer_id);
        const noti = await index.getNoti(req.user.user_id);
        const headers = {
            user,
            countCart: shortCarts.length,
            shortCarts,
            noti,
        };
        return headers;
    } else {
        return 0;
    }
};

// 🟢 Lấy dữ liệu header chung
index.header = async (req) => {
    const searchKey = req.query.searchKey ?? '';
    const cates = await general.getCates(req);
    const header = {
        searchKey,
        cates,
    };
    return header;
};

module.exports = index;
