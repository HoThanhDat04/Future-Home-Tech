const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');

// import controller
const authController = require('../controllers/customer/authController');

// import middleware
const middleware = require('../middleware/authMiddleware');

// Rate limiter for auth endpoints
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    message: 'Too many requests from this IP, please try again after 15 minutes',
    standardHeaders: true,
    legacyHeaders: false,
});

// 🧩 Tìm người dùng qua số điện thoại
router.post('/find-user', authLimiter, authController.findUser);

// 🧩 Đăng ký
router.get("/register", authController.register);
router.post("/register", authLimiter, authController.submitRegister);


// 🧩 Đăng nhập
router.get('/login', middleware.checkAuth, authController.login);
router.post('/login', authLimiter, authController.submitLogin);

// 🧩 Đăng xuất
router.get('/logout', middleware.checkUnAuth, authController.logout);

// 🧩 Quên mật khẩu
router.get('/forgot', authController.forgotPassword);
router.post('/forgot', authLimiter, authController.forgotPasswordPost);

// 🧩 Đặt lại mật khẩu
router.post('/reset-password', authLimiter, authController.resetPassword);

// 🧩 Đổi mật khẩu (yêu cầu đăng nhập)
router.post('/change-password', authLimiter, middleware.isLoggedIn, authController.changePassPost);

// 🧩 Email verification
router.get('/verify/:token', authController.verifyEmail);
router.post('/resend-verification', authLimiter, authController.resendVerification);

// 🧩 Password reset via email
router.post('/forgot-password-email', authLimiter, authController.forgotPasswordEmail);
router.get('/reset/:token', authController.resetPasswordPage);

module.exports = router;
