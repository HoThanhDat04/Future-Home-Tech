const db = require('../config/db/connect');
const jwt = require('jsonwebtoken');
const general = require('../models/general.model');
const { promisify } = require('util');

// ======================================================
// 🟢 getLoggedIn → dùng cho mọi trang (kể cả khách vãng lai)
// ======================================================
exports.getLoggedIn = async (req, res, next) => {
  // ✅ Bỏ qua xác thực token cho 2 trang đăng ký & đăng nhập
  if (req.path === '/auth/register' || req.path === '/auth/login' || req.path === '/auth/submit-register') {
    req.user = null;
    return next();
  }

  const cookieToken = req.cookies?.userSave;
  if (!cookieToken) {
    req.user = null;
    return next();
  }

  try {
    const decoded = await promisify(jwt.verify)(cookieToken, process.env.JWT_SECRET);
    if (!decoded?.id) {
      req.user = null;
      return next();
    }

    db.query('SELECT * FROM view_user WHERE user_id = ?', [decoded.id], (err, results) => {
      if (err || !results?.length) {
        req.user = null;
        return next();
      }

      const user = results[0];
      if (user.user_birth)
        user.user_birth_format = general.toDDMMYYYY(new Date(user.user_birth));

      req.user = user;
      next();
    });
  } catch (err) {
    console.warn('⚠️ Token verify failed:', err.message);
    req.user = null;
    next();
  }
};


// ======================================================
// 🔒 isLoggedIn → bắt buộc đăng nhập mới cho phép truy cập
// ======================================================
exports.isLoggedIn = async (req, res, next) => {
  const cookieToken = req.cookies?.userSave;
  if (!cookieToken) {
    return res.redirect('/auth/login');
  }

  try {
    const decoded = await promisify(jwt.verify)(cookieToken, process.env.JWT_SECRET);
    db.query('SELECT * FROM view_user WHERE user_id = ?', [decoded.id], (err, results) => {
      if (err || !results?.length) {
        return res.redirect('/auth/login');
      }
      req.user = results[0];
      next();
    });
  } catch (err) {
    console.warn('⚠️ Invalid or expired token:', err.message);
    res.clearCookie('userSave');
    return res.redirect('/auth/login');
  }
};

// ======================================================
// 🚫 checkAuth → nếu đã đăng nhập thì không vào /login hoặc /register
// ======================================================
exports.checkAuth = (req, res, next) => {
  const cookieToken = req.cookies?.userSave;
  if (cookieToken) {
    try {
      jwt.verify(cookieToken, process.env.JWT_SECRET);
      return res.redirect('/');
    } catch {
      // token hết hạn thì cho qua
      res.clearCookie('userSave');
      return next();
    }
  }
  next();
};

// ======================================================
// 🔐 checkUnAuth → nếu chưa đăng nhập thì chặn truy cập trang bảo mật
// ======================================================
exports.checkUnAuth = (req, res, next) => {
  const cookieToken = req.cookies?.userSave;
  if (!cookieToken) return res.redirect('/auth/login');
  next();
};
