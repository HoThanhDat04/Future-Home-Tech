/**
 * Inventory Admin Controller
 */

const db = require('../../config/db/connect');
const util = require('util');
const query = util.promisify(db.query).bind(db);

const inventoryAdmin = {};

inventoryAdmin.getInventory = async (req, res) => {
    try {
        const admin = req.admin;
        const sql = `
            SELECT pv.product_variant_id, pv.product_variant_name, 
                   pv.product_variant_available, p.product_name
            FROM product_variants pv
            JOIN products p ON pv.product_id = p.product_id
            WHERE pv.product_variant_is_display = 1
            ORDER BY pv.product_variant_available ASC
        `;
        const inventory = await query(sql);
        
        res.render('admin/pages/inventory_admin', {
            admin: admin,
            inventory: inventory
        });
    } catch (error) {
        console.error('Error fetching inventory:', error);
        res.render('admin/pages/inventory_admin', {
            admin: req.admin,
            inventory: []
        });
    }
};

module.exports = inventoryAdmin;
