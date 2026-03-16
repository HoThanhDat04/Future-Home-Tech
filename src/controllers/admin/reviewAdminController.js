/**
 * Review Admin Controller
 */

const db = require('../../config/db/connect');
const util = require('util');
const query = util.promisify(db.query).bind(db);

const reviewAdmin = {};

reviewAdmin.getReviews = async (req, res) => {
    try {
        const admin = req.admin;
        const sql = `SELECT * FROM view_product_feedbacks ORDER BY feedback_date DESC`;
        const reviews = await query(sql);
        
        res.render('admin/pages/reviews_admin', {
            admin: admin,
            reviews: reviews
        });
    } catch (error) {
        console.error('Error fetching reviews:', error);
        res.render('admin/pages/reviews_admin', {
            admin: req.admin,
            reviews: []
        });
    }
};

module.exports = reviewAdmin;
