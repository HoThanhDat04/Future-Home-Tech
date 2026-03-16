const db = require('../../config/db/connect');
const util = require('node:util')
const query = util.promisify(db.query).bind(db)
const general = require('../general.model');
const indexAdmin = require('./indexAdmin.model');

const dashboard = function () { }

dashboard.getSummary = async (req, res) => {
    let getSummary = `SELECT * FROM view_dashboard`
    let summary = await query(getSummary)
    summary[0].revenue = await indexAdmin.toCurrency(Number(summary[0].revenue))
    return summary[0]
}

dashboard.getChartTop5 = async (req, res) => {
    let getChartTop5 = `SELECT * FROM view_getchart_top5_product`

    let chartTop5 = await query(getChartTop5)
    return chartTop5
}

dashboard.getChartRevenue = async (req, res) => {
    let getChartRevenue = `SELECT * FROM view_getchart_revenue`

    let chartRevenue = await query(getChartRevenue)
    return chartRevenue
}

// ============================
// DATE RANGE FILTERING
// ============================

dashboard.getSummaryByDateRange = async (startDate, endDate) => {
    let dateFilter = '';
    const params = [];
    
    if (startDate) {
        dateFilter += ` AND order_date >= ?`;
        params.push(startDate);
    }
    if (endDate) {
        dateFilter += ` AND order_date <= ?`;
        params.push(endDate);
    }
    
    const ordersSQL = `SELECT COUNT(*) as total_orders FROM orders WHERE 1=1 ${dateFilter}`;
    const ordersResult = await query(ordersSQL, params);
    
    const revenueSQL = `
        SELECT COALESCE(SUM(od.order_detail_quantity * pv.product_variant_price), 0) as revenue
        FROM orders o
        JOIN order_details od ON o.order_id = od.order_id
        JOIN product_variants pv ON od.product_variant_id = pv.product_variant_id
        WHERE o.order_status = 'Hoàn thành' ${dateFilter}
    `;
    const revenueResult = await query(revenueSQL, params);
    
    const customersSQL = `SELECT COUNT(DISTINCT customer_id) as total_customers FROM orders WHERE 1=1 ${dateFilter}`;
    const customersResult = await query(customersSQL, params);
    
    return {
        total_orders: ordersResult[0].total_orders,
        revenue: await indexAdmin.toCurrency(Number(revenueResult[0].revenue)),
        total_customers: customersResult[0].total_customers
    };
}

dashboard.getRevenueByDateRange = async (startDate, endDate) => {
    const sql = `
        SELECT 
            DATE_FORMAT(o.order_date, '%Y-%m-%d') as date,
            COALESCE(SUM(od.order_detail_quantity * pv.product_variant_price), 0) as revenue
        FROM orders o
        JOIN order_details od ON o.order_id = od.order_id
        JOIN product_variants pv ON od.product_variant_id = pv.product_variant_id
        WHERE o.order_status = 'Hoàn thành'
            AND o.order_date >= ?
            AND o.order_date <= ?
        GROUP BY DATE_FORMAT(o.order_date, '%Y-%m-%d')
        ORDER BY date
    `;
    return await query(sql, [startDate, endDate]);
}

module.exports = dashboard