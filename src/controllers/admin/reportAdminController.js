/**
 * Report Admin Controller
 */

const db = require('../../config/db/connect');
const util = require('util');
const query = util.promisify(db.query).bind(db);

const reportAdmin = {};

reportAdmin.getReports = async (req, res) => {
    try {
        const admin = req.admin;
        const statsSQL = `
            SELECT 
                COALESCE(SUM(order_total_after), 0) as totalRevenue,
                COUNT(*) as totalOrders,
                SUM(CASE WHEN order_status = 'Hoàn thành' THEN 1 ELSE 0 END) as completedOrders,
                SUM(CASE WHEN order_status = 'Đã hủy' THEN 1 ELSE 0 END) as cancelledOrders
            FROM orders
        `;
        const stats = await query(statsSQL);
        
        res.render('admin/pages/reports_admin', {
            admin: admin,
            totalRevenue: new Intl.NumberFormat('vi-VN').format(stats[0].totalRevenue || 0),
            totalOrders: stats[0].totalOrders || 0,
            completedOrders: stats[0].completedOrders || 0,
            cancelledOrders: stats[0].cancelledOrders || 0
        });
    } catch (error) {
        console.error('Error fetching reports:', error);
        res.render('admin/pages/reports_admin', {
            admin: req.admin,
            totalRevenue: '0',
            totalOrders: 0,
            completedOrders: 0,
            cancelledOrders: 0
        });
    }
};

module.exports = reportAdmin;
