const express = require('express')
const router = express.Router();

// import controller
const authAdminController = require('../controllers/admin/authAdminController.js')
const dashboardAdminController = require('../controllers/admin/dashboardAdminController.js')
const cateAdminController = require('../controllers/admin/cateAdminController.js')
const orderAdminController = require('../controllers/admin/orderAdminController.js')
const customerAdminController = require('../controllers/admin/customerAdminController.js')
const reviewAdminController = require('../controllers/admin/reviewAdminController.js')
const inventoryAdminController = require('../controllers/admin/inventoryAdminController.js')
const reportAdminController = require('../controllers/admin/reportAdminController.js')
const settingsAdminController = require('../controllers/admin/settingsAdminController.js')

// import middleware
const adminMiddleware = require('../middleware/adminMiddleware.js')
const productValidation = require('../middleware/productValidation.js')
const { uploadCategory, uploadProduct } = require('../middleware/uploadMiddleware.js')

// admin auth
router.get('/login', adminMiddleware.checkAuth, authAdminController.getLogin)
router.post('/login', adminMiddleware.checkAuth, authAdminController.postLogin)
router.get('/logout', adminMiddleware.checkUnAuth, authAdminController.getLogout)

// admin dashboard
router.get('/dashboard', adminMiddleware.isLoggedIn, dashboardAdminController.getDashboard)
router.get('/dashboard/getChart', adminMiddleware.isLoggedIn, dashboardAdminController.getChart)
router.get('/dashboard/stats', adminMiddleware.isLoggedIn, dashboardAdminController.getStats)
router.get('/dashboard/export', adminMiddleware.isLoggedIn, dashboardAdminController.exportData)
router.get('/dashboard/revenue-chart', adminMiddleware.isLoggedIn, dashboardAdminController.getRevenueChart)
router.get('/', adminMiddleware.isLoggedIn, dashboardAdminController.getDashboard)

// admin cate management
router.get('/categories_admin/add', adminMiddleware.isLoggedIn, cateAdminController.addCategories)
router.get('/categories_admin', adminMiddleware.isLoggedIn, cateAdminController.getCategories)
router.post('/categories_admin/create', adminMiddleware.isLoggedIn, uploadCategory, cateAdminController.createCategory)
router.put('/categories_admin/update/:id', adminMiddleware.isLoggedIn, uploadCategory, cateAdminController.updateCategory)
router.delete('/categories_admin/delete/:id', adminMiddleware.isLoggedIn, cateAdminController.deleteCategory)

// admin product management
router.get('/products_admin/add', adminMiddleware.isLoggedIn, cateAdminController.addProducts)
router.get('/products_admin/edit/:id', adminMiddleware.isLoggedIn, cateAdminController.editProduct)
router.get('/products_admin', adminMiddleware.isLoggedIn, cateAdminController.getProducts)
router.post('/products_admin/create', adminMiddleware.isLoggedIn, uploadProduct, cateAdminController.createProduct)
router.put('/products_admin/update/:id', adminMiddleware.isLoggedIn, uploadProduct, cateAdminController.updateProduct)
router.put('/products_admin/toggle/:id', adminMiddleware.isLoggedIn, cateAdminController.toggleProductDisplay)
router.delete('/products_admin/delete/:id', adminMiddleware.isLoggedIn, cateAdminController.deleteProduct)

// admin order management
router.get('/orders', adminMiddleware.isLoggedIn, orderAdminController.getOrders)
router.get('/orders/search', adminMiddleware.isLoggedIn, orderAdminController.searchOrders)
router.get('/orders/statistics', adminMiddleware.isLoggedIn, orderAdminController.getStatistics)
router.get('/orders/:id', adminMiddleware.isLoggedIn, orderAdminController.getOrderDetail)
router.put('/orders/:id/status', adminMiddleware.isLoggedIn, orderAdminController.updateStatus)

// admin customer management
router.get('/customers', adminMiddleware.isLoggedIn, customerAdminController.getCustomers)

// admin review management
router.get('/reviews', adminMiddleware.isLoggedIn, reviewAdminController.getReviews)

// admin inventory management
router.get('/inventory', adminMiddleware.isLoggedIn, inventoryAdminController.getInventory)

// admin reports
router.get('/reports', adminMiddleware.isLoggedIn, reportAdminController.getReports)

// admin settings
router.get('/settings', adminMiddleware.isLoggedIn, settingsAdminController.getSettings)

module.exports = router