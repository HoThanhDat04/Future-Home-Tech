/**
 * Settings Admin Controller
 */

const settingsAdmin = {};

settingsAdmin.getSettings = async (req, res) => {
    try {
        const admin = req.admin;
        res.render('admin/pages/settings_admin', {
            admin: admin
        });
    } catch (error) {
        console.error('Error loading settings:', error);
        res.render('admin/pages/settings_admin', {
            admin: req.admin
        });
    }
};

module.exports = settingsAdmin;
