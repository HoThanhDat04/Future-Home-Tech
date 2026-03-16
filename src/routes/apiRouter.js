const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const discountService = require('../services/discountService');

// [GET] /api/discount/available
router.get('/discount/available', authMiddleware.getLoggedIn, async (req, res) => {
    try {
        const customerId = req.user ? req.user.customer_id : null;
        const codes = await discountService.getActiveCodes();
        
        // Filter out codes that customer has already used
        const availableCodes = [];
        for (const code of codes) {
            const hasUsed = await discountService.hasCustomerUsedCode(code.code_id, customerId);
            if (!hasUsed) {
                availableCodes.push({
                    code: code.code,
                    code_id: code.code_id,
                    discount_type: code.discount_type,
                    discount_value: code.discount_value,
                    min_order_value: code.min_order_value,
                    description: code.discount_type === 'percentage' 
                        ? `Giảm ${code.discount_value}% ${code.min_order_value > 0 ? `(Đơn tối thiểu ${formatCurrency(code.min_order_value)})` : ''}`
                        : `Giảm ${formatCurrency(code.discount_value)} ${code.min_order_value > 0 ? `(Đơn tối thiểu ${formatCurrency(code.min_order_value)})` : ''}`
                });
            }
        }
        
        res.json({ codes: availableCodes });
    } catch (error) {
        console.error('❌ Get available codes error:', error);
        res.json({ codes: [] });
    }
});

// [POST] /api/discount/validate
router.post('/discount/validate', authMiddleware.getLoggedIn, async (req, res) => {
    try {
        const { code, orderTotal } = req.body;
        const customerId = req.user ? req.user.customer_id : null;
        
        if (!code || !orderTotal) {
            return res.json({
                valid: false,
                discount: 0,
                message: 'Thiếu thông tin mã giảm giá hoặc tổng đơn hàng'
            });
        }
        
        const result = await discountService.applyDiscount(code, orderTotal, customerId);
        res.json(result);
    } catch (error) {
        console.error('❌ Validate discount error:', error);
        res.json({
            valid: false,
            discount: 0,
            message: 'Có lỗi xảy ra khi kiểm tra mã giảm giá'
        });
    }
});

function formatCurrency(amount) {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
}

module.exports = router;
