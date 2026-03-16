/**
 * Email Service
 * Handles email verification and password reset
 */

const nodemailer = require('nodemailer');
const crypto = require('crypto');
const db = require('../config/db/connect');
const util = require('util');
const query = util.promisify(db.query).bind(db);

class EmailService {
  constructor() {
    // Create test transporter using Ethereal (fake SMTP for development)
    this.transporter = null;
    this.initTransporter();
  }

  async initTransporter() {
    // Use Ethereal for testing (creates test account automatically)
    const testAccount = await nodemailer.createTestAccount();
    
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.ethereal.email',
      port: process.env.SMTP_PORT || 587,
      secure: false,
      auth: {
        user: process.env.SMTP_USER || testAccount.user,
        pass: process.env.SMTP_PASS || testAccount.pass,
      },
    });
    
    console.log('📧 Email service initialized');
    if (!process.env.SMTP_HOST) {
      console.log('📧 Using Ethereal test account:', testAccount.user);
    }
  }

  /**
   * Generate unique verification token
   */
  generateToken() {
    return crypto.randomBytes(32).toString('hex');
  }

  /**
   * Send verification email
   * @param {string} email
   * @param {string} userId
   * @returns {Promise<{success: boolean, token: string}>}
   */
  async sendVerificationEmail(email, userId) {
    try {
      const token = this.generateToken();
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
      
      // Store token in database
      const insertSQL = `
        INSERT INTO email_verifications (user_id, token, expires_at)
        VALUES (?, ?, ?)
      `;
      await query(insertSQL, [userId, token, expiresAt]);
      
      // Send email
      const verifyUrl = `${process.env.BASE_URL || 'http://localhost:3000'}/auth/verify/${token}`;
      
      const mailOptions = {
        from: '"TECHTWO" <noreply@techtwo.com>',
        to: email,
        subject: 'Xác minh địa chỉ email - TECHTWO',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #2a7ee4;">Xác minh địa chỉ email</h2>
            <p>Cảm ơn bạn đã đăng ký tài khoản tại TECHTWO!</p>
            <p>Vui lòng click vào nút bên dưới để xác minh địa chỉ email của bạn:</p>
            <a href="${verifyUrl}" style="display: inline-block; padding: 12px 24px; background-color: #2a7ee4; color: white; text-decoration: none; border-radius: 4px; margin: 16px 0;">
              Xác minh email
            </a>
            <p>Hoặc copy link sau vào trình duyệt:</p>
            <p style="color: #666;">${verifyUrl}</p>
            <p><strong>Lưu ý:</strong> Link này sẽ hết hạn sau 24 giờ.</p>
            <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;">
            <p style="color: #999; font-size: 12px;">Email này được gửi tự động, vui lòng không trả lời.</p>
          </div>
        `
      };
      
      const info = await this.transporter.sendMail(mailOptions);
      console.log('📧 Verification email sent:', info.messageId);
      console.log('📧 Preview URL:', nodemailer.getTestMessageUrl(info));
      
      return { success: true, token, previewUrl: nodemailer.getTestMessageUrl(info) };
    } catch (error) {
      console.error('❌ sendVerificationEmail error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Verify email token
   * @param {string} token
   * @returns {Promise<{valid: boolean, userId: string}>}
   */
  async verifyToken(token) {
    try {
      const selectSQL = `
        SELECT * FROM email_verifications 
        WHERE token = ? AND verified_at IS NULL AND expires_at > NOW()
      `;
      const results = await query(selectSQL, [token]);
      
      if (results.length === 0) {
        return { valid: false, message: 'Token không hợp lệ hoặc đã hết hạn' };
      }
      
      const verification = results[0];
      
      // Mark as verified
      const updateVerificationSQL = `
        UPDATE email_verifications SET verified_at = NOW() WHERE verification_id = ?
      `;
      await query(updateVerificationSQL, [verification.verification_id]);
      
      // Update user email_verified status
      const updateUserSQL = `UPDATE users SET email_verified = 1 WHERE user_id = ?`;
      await query(updateUserSQL, [verification.user_id]);
      
      return { valid: true, userId: verification.user_id };
    } catch (error) {
      console.error('❌ verifyToken error:', error);
      return { valid: false, error: error.message };
    }
  }

  /**
   * Send password reset email
   * @param {string} email
   * @returns {Promise<boolean>}
   */
  async sendPasswordResetEmail(email) {
    try {
      // Find user by email
      const userSQL = `SELECT user_id, email_verified FROM users WHERE user_email = ?`;
      const users = await query(userSQL, [email]);
      
      if (users.length === 0) {
        return { success: false, message: 'Email không tồn tại trong hệ thống' };
      }
      
      const user = users[0];
      
      // Generate reset token
      const token = this.generateToken();
      const expiresAt = new Date(Date.now() + 1 * 60 * 60 * 1000); // 1 hour
      
      // Store token
      const insertSQL = `
        INSERT INTO password_resets (user_id, token, expires_at)
        VALUES (?, ?, ?)
      `;
      await query(insertSQL, [user.user_id, token, expiresAt]);
      
      // Send email
      const resetUrl = `${process.env.BASE_URL || 'http://localhost:3000'}/auth/reset/${token}`;
      
      const mailOptions = {
        from: '"TECHTWO" <noreply@techtwo.com>',
        to: email,
        subject: 'Đặt lại mật khẩu - TECHTWO',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #2a7ee4;">Đặt lại mật khẩu</h2>
            <p>Bạn đã yêu cầu đặt lại mật khẩu cho tài khoản TECHTWO.</p>
            <p>Click vào nút bên dưới để đặt lại mật khẩu:</p>
            <a href="${resetUrl}" style="display: inline-block; padding: 12px 24px; background-color: #2a7ee4; color: white; text-decoration: none; border-radius: 4px; margin: 16px 0;">
              Đặt lại mật khẩu
            </a>
            <p><strong>Lưu ý:</strong> Link này sẽ hết hạn sau 1 giờ.</p>
            <p>Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này.</p>
          </div>
        `
      };
      
      const info = await this.transporter.sendMail(mailOptions);
      console.log('📧 Password reset email sent:', info.messageId);
      
      return { success: true, previewUrl: nodemailer.getTestMessageUrl(info) };
    } catch (error) {
      console.error('❌ sendPasswordResetEmail error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Verify password reset token
   */
  async verifyResetToken(token) {
    const selectSQL = `
      SELECT * FROM password_resets 
      WHERE token = ? AND used_at IS NULL AND expires_at > NOW()
    `;
    const results = await query(selectSQL, [token]);
    
    if (results.length === 0) {
      return { valid: false };
    }
    
    return { valid: true, userId: results[0].user_id, resetId: results[0].reset_id };
  }

  /**
   * Mark reset token as used
   */
  async markResetTokenUsed(resetId) {
    const updateSQL = `UPDATE password_resets SET used_at = NOW() WHERE reset_id = ?`;
    await query(updateSQL, [resetId]);
  }
}

module.exports = new EmailService();
