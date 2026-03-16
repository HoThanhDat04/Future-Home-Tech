/**
 * Order Admin Controller
 * Handles order management in admin panel
 */

const general = require('../../models/general.model');
const orderAdmin = require('../../models/admin/orderAdmin.model');
const orderAdminService = require('../../services/orderAdminService');

const orderAdminController = {};

// [GET] /admin/orders
orderAdminController.getOrders = async (req, res) => {
  try {
    const title = 'QUẢN LÝ ĐƠN HÀNG';
    const admin = req.admin;
    
    const filters = {
      status: req.query.status || '',
      searchKey: req.query.searchKey || '',
      startDate: req.query.startDate || '',
      endDate: req.query.endDate || ''
    };
    
    const page = parseInt(req.query.page) || 1;
    const limit = 20;
    
    const data = await orderAdmin.getOrders(filters, page, limit);
    const formatFunction = await general.formatFunction();
    const statusOptions = orderAdminService.getStatusOptions();
    
    console.log('📦 Orders data:', data);
    console.log('📦 Total orders:', data.total);
    console.log('📦 Orders array:', data.orders);
    
    res.status(200).render('admin/pages/orders_admin', {
      title,
      admin,
      data,
      filters,
      statusOptions,
      formatFunction
    });
  } catch (error) {
    console.error('❌ getOrders error:', error);
    res.redirect('/admin/dashboard');
  }
};

// [GET] /admin/orders/:id
orderAdminController.getOrderDetail = async (req, res) => {
  try {
    const title = 'CHI TIẾT ĐƠN HÀNG';
    const admin = req.admin;
    const orderId = req.params.id;
    
    const order = await orderAdmin.getOrderById(orderId);
    if (!order) {
      return res.redirect('/admin/orders');
    }
    
    const statusHistory = await orderAdmin.getStatusHistory(orderId);
    const formatFunction = await general.formatFunction();
    const statusOptions = orderAdminService.getStatusOptions();
    
    res.status(200).render('admin/pages/order_detail_admin', {
      title,
      admin,
      order,
      statusHistory,
      statusOptions,
      formatFunction
    });
  } catch (error) {
    console.error('❌ getOrderDetail error:', error);
    res.redirect('/admin/orders');
  }
};


// [PUT] /admin/orders/:id/status
orderAdminController.updateStatus = async (req, res) => {
  try {
    const orderId = req.params.id;
    const { status } = req.body;
    const adminId = req.admin?.admin_id || null;
    
    await orderAdminService.updateOrderStatus(orderId, status, adminId);
    
    res.json({
      status: 'success',
      message: 'Cập nhật trạng thái đơn hàng thành công!'
    });
  } catch (error) {
    console.error('❌ updateStatus error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Lỗi khi cập nhật trạng thái'
    });
  }
};

// [GET] /admin/orders/search
orderAdminController.searchOrders = async (req, res) => {
  try {
    const filters = {
      status: req.query.status || '',
      searchKey: req.query.searchKey || '',
      startDate: req.query.startDate || '',
      endDate: req.query.endDate || ''
    };
    
    const page = parseInt(req.query.page) || 1;
    const data = await orderAdmin.getOrders(filters, page, 20);
    
    res.json({
      status: 'success',
      data
    });
  } catch (error) {
    console.error('❌ searchOrders error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Lỗi khi tìm kiếm đơn hàng'
    });
  }
};

// [GET] /admin/orders/statistics
orderAdminController.getStatistics = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const stats = await orderAdmin.getStatistics(startDate, endDate);
    
    res.json({
      status: 'success',
      data: stats
    });
  } catch (error) {
    console.error('❌ getStatistics error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Lỗi khi lấy thống kê'
    });
  }
};

module.exports = orderAdminController;
