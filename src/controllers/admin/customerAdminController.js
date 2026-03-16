/**
 * Customer Admin Controller
 */

const db = require('../../config/db/connect');
const util = require('util');
const query = util.promisify(db.query).bind(db);

const customerAdmin = {};

customerAdmin.getCustomers = async (req, res) => {
    try {
        const admin = req.admin;
        const sql = `
            SELECT c.customer_id, u.user_id, u.user_name, u.user_email, 
                   u.user_phone, u.user_register_date, u.user_active
            FROM customers c
            JOIN users u ON c.user_id = u.user_id
            ORDER BY u.user_register_date DESC
        `;
        const customers = await query(sql);
        
        res.render('admin/pages/customers_admin', {
            admin: admin,
            customers: customers
        });
    } catch (error) {
        console.error('Error fetching customers:', error);
        res.render('admin/pages/customers_admin', {
            admin: req.admin,
            customers: []
        });
    }
};

module.exports = customerAdmin;
