// src/models/customer/auth.model.js
const db = require('../../config/db/connect');
const bcrypt = require('bcryptjs');
const emailService = require('../../services/emailService');

const auth = {};

// ===============================
// 🟢 REGISTER
// ===============================
auth.registerPost = async (req, callback) => {
  try {
    const {
      userName,
      phoneNumber,
      password,
      userEmail,
      userAddress,
      userSex,
      userBirth
    } = req.body;

    // Kiểm tra dữ liệu trống
    if (!userName || !phoneNumber || !password)
      return callback(1, 0, 0);

    // Kiểm tra trùng số điện thoại hoặc email
    const checkSql = `
      SELECT user_phone FROM users 
      WHERE user_phone = ? OR user_email = ?
    `;
    db.query(checkSql, [phoneNumber, userEmail], async (err, result) => {
      if (err) return callback(1, 0, 0);
      if (result.length > 0) return callback(0, 1, 0);

      // Mã hoá mật khẩu
      const hashedPassword = await bcrypt.hash(password, 10);

      // Sinh mã user_id và các giá trị mặc định
      const user_id = `USR${Math.floor(1000 + Math.random() * 9000)}`;
      const registerDate = new Date();

      const insertSql = `
        INSERT INTO users (
          user_id,
          user_login_name,
          user_password,
          user_name,
          user_avt_img,
          user_birth,
          user_sex,
          user_email,
          user_phone,
          user_address,
          user_register_date,
          user_active
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
      `;

      db.query(
        insertSql,
        [
          user_id,
          phoneNumber, // user_login_name = số điện thoại
          hashedPassword,
          userName,
          null, // user_avt_img (chưa có ảnh)
          userBirth || null,
          userSex || null,
          userEmail || null,
          phoneNumber,
          userAddress || null,
          registerDate
        ],
        async (err2) => {
          if (err2) {
            console.error('❌ Lỗi thêm user:', err2);
            return callback(1, 0, 0);
          }

          // Tạo customer_id và thêm vào bảng customers
          const customer_id = `CUS${Math.floor(1000 + Math.random() * 9000)}`;
          const insertCustomerSql = `
            INSERT INTO customers (customer_id, user_id) VALUES (?, ?)
          `;
          
          db.query(insertCustomerSql, [customer_id, user_id], async (err3) => {
            if (err3) {
              console.error('❌ Lỗi thêm customer:', err3);
              // Rollback: xóa user đã tạo
              db.query('DELETE FROM users WHERE user_id = ?', [user_id]);
              return callback(1, 0, 0);
            }

            console.log('✅ Đăng ký đầy đủ thành công:', user_id, customer_id);
            
            // Send verification email if email provided
            if (userEmail) {
              try {
                const emailResult = await emailService.sendVerificationEmail(userEmail, user_id);
                if (emailResult.success) {
                  console.log('📧 Verification email sent to:', userEmail);
                }
              } catch (emailError) {
                console.error('❌ Failed to send verification email:', emailError);
                // Don't fail registration if email fails
              }
            }
            
            return callback(0, 0, 1);
          });
        }
      );
    });
  } catch (error) {
    console.error('❌ registerPost error:', error);
    callback(1, 0, 0);
  }
};

// ===============================
// 🟢 LOGIN
// ===============================
auth.loginPost = async (req, callback) => {
  try {
    const { user_login_name, user_password } = req.body;

    db.query(
      'SELECT * FROM users WHERE user_login_name = ? OR user_phone = ?',
      [user_login_name, user_login_name],
      async (err, result) => {
        if (err) return callback(1, 0, 0, 0, 0);
        if (result.length === 0) return callback(0, 1, 0, 0, 0); // không tìm thấy

        const user = result[0];
        const match = await bcrypt.compare(user_password, user.user_password);
        if (!match) return callback(0, 0, 1, 0, 0); // sai mật khẩu

        console.log('✅ Đăng nhập thành công:', user.user_id);
        callback(0, 0, 0, 1, user.user_id);
      }
    );
  } catch (error) {
    console.error('❌ loginPost error:', error);
    callback(1, 0, 0, 0, 0);
  }
};

// ===============================
// 🟢 TÌM NGƯỜI DÙNG THEO SĐT
// ===============================
auth.findNumberPhone = async (req, callback) => {
  const { user_phone } = req.body;
  db.query('SELECT * FROM users WHERE user_phone = ?', [user_phone], (err, result) => {
    if (err) return callback(1, 0, 0, 0);
    if (result.length === 0) return callback(0, 1, 0, 0);
    callback(0, 0, 1, result[0].user_id);
  });
};

// ===============================
// 🟢 ĐẶT LẠI MẬT KHẨU
// ===============================
auth.resetPassword = async (phone, password, callback) => {
  try {
    const hashed = await bcrypt.hash(password, 10);
    db.query('UPDATE users SET user_password = ? WHERE user_phone = ?', [hashed, phone], (err, result) => {
      if (err) console.error('❌ resetPassword error:', err);
      callback(err, result);
    });
  } catch (err) {
    console.error('❌ resetPassword (hash) error:', err);
    callback(err, null);
  }
};

module.exports = auth;
