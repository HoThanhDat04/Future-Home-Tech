const db = require("../../config/db/connect");
const auth = require("../../models/customer/auth.model");
const jwt = require("jsonwebtoken");
const { promisify } = require("util");
const index = require("../../models/customer/index.model");
const emailService = require("../../services/emailService");

const authController = {};

// ===============================
// [GET] /auth/register
// ===============================
authController.register = async (req, res) => {
  res.render("./pages/auth/register");
};

// [POST] /auth/register
authController.submitRegister = async (req, res) => {
  try {
    auth.registerPost(req, function (error, dupPhoneNumber, success) {
      if (error) return res.render("./pages/site/404-error");
      if (dupPhoneNumber)
        return res.json({
          status: "error",
          error: "Số điện thoại đã được sử dụng!",
        });

      if (success) {
        // ✅ Gửi JSON để frontend biết chuyển hướng
        return res.json({
          status: "success",
          success: "Đăng ký thành công! Chuyển hướng sang đăng nhập...",
          redirect: "/auth/login",
        });
      }
    });
  } catch (e) {
    console.error("❌ submitRegister error:", e);
    res.render("./pages/site/404-error");
  }
};


// ===============================
// [GET] /auth/login
// ===============================
authController.login = async (req, res) => {
  res.render("./pages/auth/login");
};

// [POST] /auth/login
authController.submitLogin = async (req, res) => {
  try {
    // Nhận từ form/login body
    const { user_login_name, user_password } = req.body;

    // Gọi model xử lý đăng nhập
    await auth.loginPost(req, function (err, notFound, wrongPassword, success, id) {
      if (err) {
        console.error("DB Error:", err);
        return res.render("./pages/site/404-error");
      }

      // ❌ Không tìm thấy tài khoản
      if (notFound) {
        return res.json({
          status: "error",
          error: "Tên đăng nhập hoặc số điện thoại không tồn tại.",
        });
      }

      // ❌ Mật khẩu sai
      if (wrongPassword) {
        return res.json({
          status: "error2",
          error: "Mật khẩu không chính xác.",
        });
      }

      // ✅ Đăng nhập thành công
      if (success) {
        const token = jwt.sign({ id }, process.env.JWT_SECRET, {
          expiresIn: process.env.JWT_EXPIRES,
        });

        res.cookie("userSave", token, {
          expires: new Date(
            Date.now() + process.env.JWT_COOKIE_EXPIRES * 24 * 60 * 60 * 1000
          ),
          httpOnly: true,
        });

        return res.json({
          status: "success",
          success: "Đăng nhập thành công!",
        });
      }
    });
  } catch (e) {
    console.error("❌ submitLogin error:", e);
    res.render("./pages/site/404-error");
  }
};

// ===============================
// [GET] /auth/logout
// ===============================
authController.logout = async (req, res) => {
  res.cookie("userSave", "logout", {
    expires: new Date(Date.now() + 2000),
    httpOnly: true,
  });
  res.status(200).redirect("/");
};

// ===============================
// [GET] /auth/forgot
// ===============================
authController.forgotPassword = async (req, res) => {
  const header_user = await index.header_user(req);
  const header = await index.header(req);
  const title = "Quên mật khẩu";

  res.render("./pages/auth/forgot", {
    header,
    user: header_user,
    title,
  });
};

// ===============================
// [POST] /auth/find-user
// ===============================
authController.findUser = async (req, res) => {
  auth.findNumberPhone(req, function (err, notFound, success, user_id) {
    if (err)
      return res.json({ status: "error", error: "Lỗi truy cập!" });
    if (notFound)
      return res.json({ status: "notFound", error: "Số điện thoại không tồn tại!" });
    if (success)
      return res.json({ status: "success", user_id });
  });
};

// ===============================
// [POST] /auth/reset-password
// ===============================
authController.resetPassword = async (req, res) => {
  const { user_password, user_phone } = req.body;

  await auth.resetPassword(user_phone, user_password, function (err, results) {
    if (err) {
      console.error("❌ resetPassword error:", err);
      return res.status(404).json({ status: "error" });
    } else {
      return res.status(200).json({ status: "success" });
    }
  });
};

// ===============================
// [POST] /auth/change-password
// ===============================
authController.changePassPost = async (req, res) => {
  const user_phone = req.user?.user_phone;
  const user_old_password = req.body.user_old_password;
  const user_new_password = req.body.user_new_password;

  try {
    if (!user_phone)
      return res.status(401).json({ status: 'error', message: 'Chưa đăng nhập!' });

    auth.checkPhone(user_phone, async (err, result) => {
      if (err) return res.status(500).json({ status: 'error', message: 'Lỗi server' });

      const user_password = result[0]?.user_password;
      await auth.checkOldPassword(
        user_old_password,
        user_password,
        async (notMatchPassword, matchPassword) => {
          if (notMatchPassword) {
            return res.status(400).json({
              status: 'notMatchOldPassword',
              message: 'Mật khẩu cũ không chính xác!',
            });
          } else if (matchPassword) {
            auth.resetPassword(user_phone, user_new_password, (err2) => {
              if (err2)
                return res.status(500).json({ status: 'error', message: 'Lỗi đổi mật khẩu' });
              res.status(200).json({ status: 'success', message: 'Đổi mật khẩu thành công!' });
            });
          }
        }
      );
    });
  } catch (err) {
    console.error('changePassPost error:', err);
    res.status(500).json({ status: 'error', message: 'Lỗi không xác định' });
  }
};
// ===============================
// [POST] /auth/forgot
// ===============================
authController.forgotPasswordPost = async (req, res) => {
  try {
    const { user_phone } = req.body;

    auth.findNumberPhone(req, function (err, notFound, success, user_id) {
      if (err)
        return res.json({ status: "error", error: "Lỗi truy cập!" });
      if (notFound)
        return res.json({ status: "notFound", error: "Số điện thoại không tồn tại!" });
      if (success)
        return res.json({ status: "success", user_id });
    });
  } catch (e) {
    console.error("❌ forgotPasswordPost error:", e);
    res.render("./pages/site/404-error");
  }
};

// ===============================
// [GET] /auth/verify/:token
// ===============================
authController.verifyEmail = async (req, res) => {
  try {
    const { token } = req.params;
    const result = await emailService.verifyToken(token);
    
    if (result.valid) {
      res.render("./pages/auth/verify-success", {
        message: "Email đã được xác minh thành công!"
      });
    } else {
      res.render("./pages/auth/verify-failed", {
        message: result.message || "Token không hợp lệ hoặc đã hết hạn"
      });
    }
  } catch (error) {
    console.error("❌ verifyEmail error:", error);
    res.render("./pages/site/404-error");
  }
};

// ===============================
// [POST] /auth/resend-verification
// ===============================
authController.resendVerification = async (req, res) => {
  try {
    const { email, userId } = req.body;
    
    if (!email || !userId) {
      return res.json({
        status: "error",
        error: "Thiếu thông tin email hoặc userId"
      });
    }
    
    const result = await emailService.sendVerificationEmail(email, userId);
    
    if (result.success) {
      return res.json({
        status: "success",
        message: "Email xác minh đã được gửi lại!"
      });
    } else {
      return res.json({
        status: "error",
        error: result.error || "Không thể gửi email"
      });
    }
  } catch (error) {
    console.error("❌ resendVerification error:", error);
    res.json({ status: "error", error: "Lỗi server" });
  }
};

// ===============================
// [POST] /auth/forgot-password-email
// ===============================
authController.forgotPasswordEmail = async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.json({
        status: "error",
        error: "Vui lòng nhập email"
      });
    }
    
    const result = await emailService.sendPasswordResetEmail(email);
    
    if (result.success) {
      return res.json({
        status: "success",
        message: "Email đặt lại mật khẩu đã được gửi!"
      });
    } else {
      return res.json({
        status: "error",
        error: result.message || "Không thể gửi email"
      });
    }
  } catch (error) {
    console.error("❌ forgotPasswordEmail error:", error);
    res.json({ status: "error", error: "Lỗi server" });
  }
};

// ===============================
// [GET] /auth/reset/:token
// ===============================
authController.resetPasswordPage = async (req, res) => {
  try {
    const { token } = req.params;
    const result = await emailService.verifyResetToken(token);
    
    if (result.valid) {
      res.render("./pages/auth/reset-password", {
        token: token,
        userId: result.userId
      });
    } else {
      res.render("./pages/auth/verify-failed", {
        message: "Link đặt lại mật khẩu không hợp lệ hoặc đã hết hạn"
      });
    }
  } catch (error) {
    console.error("❌ resetPasswordPage error:", error);
    res.render("./pages/site/404-error");
  }
};

// ✅ export ra ngoài
module.exports = authController;
