const express = require("express");
const router = express.Router();

// import controller
const orderController = require('../controllers/customer/orderController.js')
const authMiddleware = require('../middleware/authMiddleware.js')

router.get('/cart', authMiddleware.isLoggedIn, orderController.cart)
router.post('/cart/delete', authMiddleware.isLoggedIn, orderController.deleteCart)
router.post('/addCart', authMiddleware.getLoggedIn, orderController.addCart)
router.post('/updateCart', authMiddleware.getLoggedIn, orderController.updateCart)

router.get('/information', authMiddleware.isLoggedIn, orderController.information)
router.post('/information', authMiddleware.isLoggedIn, orderController.informationPost)

router.get('/payment', authMiddleware.isLoggedIn, orderController.payment)
router.post('/cancel_order', authMiddleware.isLoggedIn, orderController.cancelOrder)

// Stripe payment routes
router.post('/stripe-checkout', authMiddleware.isLoggedIn, orderController.stripeCheckout)
router.get('/stripe-success', authMiddleware.isLoggedIn, orderController.stripeSuccess)
router.get('/stripe-cancel', authMiddleware.isLoggedIn, orderController.stripeCancel)
router.post('/stripe-webhook', express.raw({ type: 'application/json' }), orderController.stripeWebhook)

// Discount code routes
router.post('/apply-discount', authMiddleware.isLoggedIn, orderController.applyDiscount)
router.post('/remove-discount', authMiddleware.isLoggedIn, orderController.removeDiscount)

// MoMo payment routes
router.post('/momo-checkout', authMiddleware.isLoggedIn, orderController.momoCheckout)
router.get('/momo-payment', orderController.momoPayment)
router.post('/momo-confirm', orderController.momoConfirm)
router.get('/momo-success', authMiddleware.isLoggedIn, orderController.momoSuccess)
router.get('/momo-cancel', authMiddleware.isLoggedIn, orderController.momoCancel)
router.post('/momo-ipn', orderController.momoIPN) // IPN callback từ MoMo (không cần auth)

// ATM & Credit Card payment routes
router.post('/atm-confirm', authMiddleware.isLoggedIn, orderController.atmConfirm)
router.post('/credit-confirm', authMiddleware.isLoggedIn, orderController.creditConfirm)

module.exports = router;
