/**
 * MoMo Payment Service - Tích hợp MoMo API thật
 * Hỗ trợ QR code thanh toán
 */

const crypto = require('crypto');
const axios = require('axios');

const momoService = {};

// Cấu hình MoMo - Lấy từ environment variables
const MOMO_CONFIG = {
    partnerCode: process.env.MOMO_PARTNER_CODE || 'MOMO',
    accessKey: process.env.MOMO_ACCESS_KEY || 'F8BBA842ECF85',
    secretKey: process.env.MOMO_SECRET_KEY || 'K951B6PE1waDMi640xX08PD3vg6EkVlz',
    endpoint: process.env.MOMO_ENDPOINT || 'https://test-payment.momo.vn/v2/gateway/api/create',
    orderIdPrefix: 'MOMO',
    // Chế độ: 'test' (giả lập) hoặc 'production' (thật)
    mode: process.env.MOMO_MODE || 'test'
};

/**
 * Tạo mã đơn hàng MoMo
 */
momoService.generateOrderId = () => {
    return `${MOMO_CONFIG.orderIdPrefix}${Date.now()}${Math.floor(Math.random() * 1000)}`;
};

/**
 * Tạo chữ ký cho request (giả lập)
 */
momoService.generateSignature = (data) => {
    const rawSignature = Object.keys(data)
        .sort()
        .map(key => `${key}=${data[key]}`)
        .join('&');
    
    return crypto
        .createHmac('sha256', MOMO_CONFIG.secretKey)
        .update(rawSignature)
        .digest('hex');
};

/**
 * Tạo phiên thanh toán MoMo (hỗ trợ cả test và production)
 */
momoService.createPayment = async (orderInfo) => {
    const momoOrderId = momoService.generateOrderId();
    const requestId = `REQ${Date.now()}`;
    const amount = parseInt(orderInfo.amount);
    
    // Nếu đang ở chế độ test (giả lập)
    if (MOMO_CONFIG.mode === 'test') {
        return {
            success: true,
            momoOrderId: momoOrderId,
            requestId: requestId,
            payUrl: `/order/momo-payment?orderId=${momoOrderId}&amount=${amount}&orderInfo=${encodeURIComponent(orderInfo.description || 'Thanh toán đơn hàng TECHTWO')}&dbOrderId=${orderInfo.dbOrderId}`,
            qrCodeUrl: `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=MoMo%20Payment%20Order%20${momoOrderId}%20Amount%20${amount}`,
            deeplink: null,
            mode: 'test'
        };
    }
    
    // Chế độ production - Gọi API MoMo thật
    try {
        // Tạo raw signature string theo thứ tự alphabet
        const rawSignature = `accessKey=${MOMO_CONFIG.accessKey}&amount=${amount}&extraData=${orderInfo.extraData || ''}&ipnUrl=${orderInfo.ipnUrl}&orderId=${momoOrderId}&orderInfo=${orderInfo.description || 'Thanh toán đơn hàng TECHTWO'}&partnerCode=${MOMO_CONFIG.partnerCode}&redirectUrl=${orderInfo.redirectUrl}&requestId=${requestId}&requestType=captureWallet`;
        
        // Tạo chữ ký HMAC SHA256
        const signature = crypto
            .createHmac('sha256', MOMO_CONFIG.secretKey)
            .update(rawSignature)
            .digest('hex');
        
        // Tạo request body
        const requestBody = {
            partnerCode: MOMO_CONFIG.partnerCode,
            partnerName: 'TECHTWO',
            storeId: 'TECHTWO_STORE',
            requestId: requestId,
            amount: amount,
            orderId: momoOrderId,
            orderInfo: orderInfo.description || 'Thanh toán đơn hàng TECHTWO',
            redirectUrl: orderInfo.redirectUrl,
            ipnUrl: orderInfo.ipnUrl,
            lang: 'vi',
            extraData: orderInfo.extraData || '',
            requestType: 'captureWallet',
            signature: signature
        };
        
        console.log('📱 MoMo Request:', requestBody);
        
        // Gọi API MoMo
        const response = await axios.post(MOMO_CONFIG.endpoint, requestBody, {
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        console.log('📱 MoMo Response:', response.data);
        
        if (response.data.resultCode === 0) {
            return {
                success: true,
                momoOrderId: momoOrderId,
                requestId: requestId,
                payUrl: response.data.payUrl,
                qrCodeUrl: response.data.qrCodeUrl,
                deeplink: response.data.deeplink,
                mode: 'production'
            };
        } else {
            console.error('❌ MoMo Error:', response.data);
            return {
                success: false,
                message: response.data.message || 'Không thể tạo thanh toán MoMo',
                resultCode: response.data.resultCode
            };
        }
    } catch (error) {
        console.error('❌ MoMo API Error:', error.message);
        return {
            success: false,
            message: 'Lỗi kết nối đến MoMo',
            error: error.message
        };
    }
};

/**
 * Xác nhận thanh toán (giả lập - luôn thành công)
 */
momoService.confirmPayment = async (momoOrderId, transactionId) => {
    // Giả lập xác nhận thanh toán thành công
    return {
        success: true,
        momoOrderId: momoOrderId,
        transactionId: transactionId || `TRANS${Date.now()}`,
        message: 'Thanh toán thành công',
        resultCode: 0
    };
};

/**
 * Kiểm tra trạng thái thanh toán
 */
momoService.checkPaymentStatus = async (momoOrderId) => {
    if (MOMO_CONFIG.mode === 'test') {
        // Giả lập - trả về trạng thái thành công
        return {
            success: true,
            momoOrderId: momoOrderId,
            status: 'completed',
            message: 'Giao dịch thành công'
        };
    }
    
    // Production mode - gọi API query transaction
    try {
        const requestId = `REQ${Date.now()}`;
        const rawSignature = `accessKey=${MOMO_CONFIG.accessKey}&orderId=${momoOrderId}&partnerCode=${MOMO_CONFIG.partnerCode}&requestId=${requestId}`;
        
        const signature = crypto
            .createHmac('sha256', MOMO_CONFIG.secretKey)
            .update(rawSignature)
            .digest('hex');
        
        const requestBody = {
            partnerCode: MOMO_CONFIG.partnerCode,
            requestId: requestId,
            orderId: momoOrderId,
            lang: 'vi',
            signature: signature
        };
        
        const response = await axios.post(
            'https://test-payment.momo.vn/v2/gateway/api/query',
            requestBody,
            { headers: { 'Content-Type': 'application/json' } }
        );
        
        return {
            success: response.data.resultCode === 0,
            momoOrderId: momoOrderId,
            status: response.data.resultCode === 0 ? 'completed' : 'failed',
            message: response.data.message,
            resultCode: response.data.resultCode
        };
    } catch (error) {
        console.error('❌ Check payment status error:', error);
        return {
            success: false,
            message: 'Lỗi kiểm tra trạng thái thanh toán'
        };
    }
};

/**
 * Xác thực IPN callback từ MoMo
 */
momoService.verifyIPN = (ipnData) => {
    try {
        const {
            partnerCode,
            orderId,
            requestId,
            amount,
            orderInfo,
            orderType,
            transId,
            resultCode,
            message,
            payType,
            responseTime,
            extraData,
            signature
        } = ipnData;
        
        // Tạo raw signature để verify
        const rawSignature = `accessKey=${MOMO_CONFIG.accessKey}&amount=${amount}&extraData=${extraData}&message=${message}&orderId=${orderId}&orderInfo=${orderInfo}&orderType=${orderType}&partnerCode=${partnerCode}&payType=${payType}&requestId=${requestId}&responseTime=${responseTime}&resultCode=${resultCode}&transId=${transId}`;
        
        const expectedSignature = crypto
            .createHmac('sha256', MOMO_CONFIG.secretKey)
            .update(rawSignature)
            .digest('hex');
        
        return signature === expectedSignature;
    } catch (error) {
        console.error('❌ Verify IPN error:', error);
        return false;
    }
};

module.exports = momoService;
