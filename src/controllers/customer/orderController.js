const { promisify } = require("util")
const index = require("../../models/customer/index.model")
const order = require("../../models/customer/order.model")
const general = require("../../models/general.model")
const account = require("../../models/customer/account.model")
const stripeService = require("../../services/stripeService")
const discountService = require("../../services/discountService")
const momoService = require("../../services/momoService")

const orderController = () => { }

// [POST] /order/addCart
orderController.addCart = async (req, res) => {
	let customer_id = 0

	if (req.user) {
		customer_id = req.user.customer_id
	} else {
		return res.status(401).json({
			status: "NotAuth",
		})
	}

	let product_variant_id = req.body.product_variant_id
	let cart_quantity = req.body.cart_quantity

	let result = await order.addCart(
		customer_id,
		product_variant_id,
		cart_quantity
	)

	if (result) {
		return res.json({
			status: "success",
		})
	} else {
		return res.json({
			status: "error",
		})
	}
}

// [GET] /order/cart
orderController.cart = async (req, res) => {
	customer_id = req.user.customer_id
	let header_user = await index.header_user(req)
	let header = await index.header(req)
	let detailCart = await order.getDetailCart(customer_id)
	let formatFunction = await general.formatFunction()

	res.render("./pages/order/cart", {
		header: header,
		user: header_user,
		detailCart: detailCart,
		formatFunction: formatFunction,
	})
}

// [POST] /order/cart/delete
orderController.deleteCart = async (req, res) => {
	let customer_id = req.user.customer_id
	let productsCartDelete = req.body

	order.deleteCart(customer_id, productsCartDelete, function (err, success) {
		if (success) {
			return res.status(200).json({
				status: "success",
			})
		} else {
			return res.status(404).json({
				status: "error",
			})
		}
	})
}

// [POST] /order/cart/update
orderController.updateCart = async (req, res) => {
	let customer_id = req.user.customer_id
	let productsCartUpdate = req.body.productsCartUpdate
	let productsCartUpdateOld = req.body.productsCartUpdateOld

	await order.deleteCart(customer_id, productsCartUpdate, function (err, success) { })
	await order.deleteCart(customer_id, productsCartUpdateOld, function (err, success) { })

	await order.updateCart(customer_id, productsCartUpdate, function (err, success) {
		if (success) {
			return res.status(200).json({
				status: "success",
			})
		} else {
			return res.status(404).json({
				status: "error",
			})
		}
	})
}

// [GET] /order/information
orderController.information = async (req, res) => {
	let header_user = await index.header_user(req)
	let header = await index.header(req)
	let formatFunction = await general.formatFunction()

	res.render("./pages/order/information", {
		header: header,
		user: header_user,
		formatFunction: formatFunction,
	})
}

// [POST] /order/information
orderController.informationPost = async (req, res) => {
	try {
		let orderInformation = req.body

		let customer_id = req.user.customer_id
		let orderInfo = orderInformation.orderInfo
		let orderDetails = orderInformation.orderDetails

		console.log('📦 informationPost - Received data:', {
			customer_id,
			orderInfo,
			orderDetails
		});

		if (!orderDetails || orderDetails.length === 0) {
			return res.status(400).json({
				status: "error",
				message: "Giỏ hàng trống"
			});
		}

		order.insertOrder(
			customer_id,
			orderInfo,
			orderDetails,
			function (err, success, order_id) {
				if (err) {
					console.error('❌ insertOrder error:', err);
					return res.status(500).json({
						status: "error",
						message: "Không thể tạo đơn hàng"
					})
				} else if (success) {
					order.deleteCart(customer_id, orderDetails, function (err, success) { })
					res.status(200).json({
						status: "success",
						order_id: order_id,
						paying_method_id: orderInfo.paying_method_id,
					})
				}
			}
		)
	} catch (error) {
		console.error('❌ informationPost error:', error);
		res.status(500).json({
			status: "error",
			message: "Lỗi server"
		});
	}
}

// [GET] /order/payment?paying_method_id=x&order_id=y
orderController.payment = async (req, res) => {
	let paying_method_id = req.query.paying_method_id
	let order_id = req.query.order_id

	let customer_id = req.user.customer_id
	let header_user = await index.header_user(req)
	let header = await index.header(req)
	let formatFunction = await general.formatFunction()

	let purchase = await account.getPurchaseHistory(customer_id, 0, order_id)

	if (paying_method_id == 1) {
		res.render("./pages/order/momo", {
			header: header,
			user: header_user,
			formatFunction: formatFunction,
			purchase: purchase[0],
		})
	} else if (paying_method_id == 2) {
		res.render("./pages/order/atm", {
			header: header,
			user: header_user,
			formatFunction: formatFunction,
			purchase: purchase[0],
		})
	} else if (paying_method_id == 3) {
		res.render("./pages/order/credit", {
			header: header,
			user: header_user,
			formatFunction: formatFunction,
			purchase: purchase[0],
		})
	}
}

orderController.cancelOrder = async (req, res) => {
	let order_id = req.body.order_id;

	await order.updateCancelOrder(order_id, function (err, success) {
		if (err) {
			res.status(404).json({
				status: 'error',
			})
		} else {
			res.status(200).json({
				status: 'success',
			})
		}
	})
}

// ============================
// STRIPE PAYMENT HANDLERS
// ============================

// [POST] /order/stripe-checkout
orderController.stripeCheckout = async (req, res) => {
	try {
		const customer_id = req.user.customer_id;
		const { orderInfo, orderDetails } = req.body;
		
		// Calculate total amount
		let totalAmount = 0;
		const lineItems = orderDetails.map(item => {
			totalAmount += item.price * item.quantity;
			return {
				name: item.product_name || 'Sản phẩm',
				price: item.price,
				quantity: item.quantity
			};
		});
		
		// Create Stripe checkout session
		const session = await stripeService.createCheckoutSession(
			lineItems,
			`${process.env.BASE_URL || 'http://localhost:3000'}/order/stripe-success?session_id={CHECKOUT_SESSION_ID}`,
			`${process.env.BASE_URL || 'http://localhost:3000'}/order/stripe-cancel`,
			{ customer_id, orderInfo: JSON.stringify(orderInfo), orderDetails: JSON.stringify(orderDetails) }
		);
		
		res.json({
			status: 'success',
			sessionId: session.id,
			url: session.url
		});
	} catch (error) {
		console.error('❌ stripeCheckout error:', error);
		res.status(500).json({
			status: 'error',
			message: 'Không thể tạo phiên thanh toán Stripe'
		});
	}
};

// [GET] /order/stripe-success
orderController.stripeSuccess = async (req, res) => {
	try {
		const sessionId = req.query.session_id;
		const header_user = await index.header_user(req);
		const header = await index.header(req);
		const formatFunction = await general.formatFunction();
		
		// Verify session with Stripe
		const session = await stripeService.retrieveSession(sessionId);
		
		if (session && session.payment_status === 'paid') {
			res.render('./pages/order/stripe-success', {
				header: header,
				user: header_user,
				formatFunction: formatFunction,
				sessionId: sessionId,
				message: 'Thanh toán thành công!'
			});
		} else {
			res.redirect('/order/stripe-cancel');
		}
	} catch (error) {
		console.error('❌ stripeSuccess error:', error);
		res.redirect('/order/stripe-cancel');
	}
};

// [GET] /order/stripe-cancel
orderController.stripeCancel = async (req, res) => {
	try {
		const header_user = await index.header_user(req);
		const header = await index.header(req);
		const formatFunction = await general.formatFunction();
		
		res.render('./pages/order/stripe-cancel', {
			header: header,
			user: header_user,
			formatFunction: formatFunction,
			message: 'Thanh toán đã bị hủy'
		});
	} catch (error) {
		console.error('❌ stripeCancel error:', error);
		res.redirect('/');
	}
};

// [POST] /order/stripe-webhook
orderController.stripeWebhook = async (req, res) => {
	try {
		const sig = req.headers['stripe-signature'];
		const result = await stripeService.handleWebhook(req.body, sig);
		
		if (result.success) {
			res.json({ received: true });
		} else {
			res.status(400).json({ error: result.error });
		}
	} catch (error) {
		console.error('❌ stripeWebhook error:', error);
		res.status(400).json({ error: 'Webhook error' });
	}
};

// ============================
// DISCOUNT CODE HANDLERS
// ============================

// [POST] /order/apply-discount
orderController.applyDiscount = async (req, res) => {
	try {
		const customer_id = req.user.customer_id;
		const { code, orderTotal } = req.body;
		
		if (!code) {
			return res.json({
				status: 'error',
				message: 'Vui lòng nhập mã giảm giá'
			});
		}
		
		const result = await discountService.applyDiscount(code, orderTotal, customer_id);
		
		if (result.valid) {
			// Store discount in session
			req.session = req.session || {};
			req.session.discount = {
				code: code,
				codeId: result.discountCode.code_id,
				amount: result.discount
			};
			
			res.json({
				status: 'success',
				discount: result.discount,
				finalTotal: result.finalTotal,
				message: result.message
			});
		} else {
			res.json({
				status: 'error',
				message: result.message
			});
		}
	} catch (error) {
		console.error('❌ applyDiscount error:', error);
		res.status(500).json({
			status: 'error',
			message: 'Lỗi khi áp dụng mã giảm giá'
		});
	}
};

// [POST] /order/remove-discount
orderController.removeDiscount = async (req, res) => {
	try {
		// Clear discount from session
		if (req.session && req.session.discount) {
			delete req.session.discount;
		}
		
		res.json({
			status: 'success',
			message: 'Đã xóa mã giảm giá'
		});
	} catch (error) {
		console.error('❌ removeDiscount error:', error);
		res.status(500).json({
			status: 'error',
			message: 'Lỗi khi xóa mã giảm giá'
		});
	}
};

// ============================
// MOMO PAYMENT HANDLERS
// ============================

// [POST] /order/momo-checkout - Tạo thanh toán MoMo
orderController.momoCheckout = async (req, res) => {
	try {
		const customer_id = req.user.customer_id;
		const { orderInfo, orderDetails } = req.body;
		
		// Tính tổng tiền
		let totalAmount = 0;
		orderDetails.forEach(item => {
			totalAmount += item.price * item.quantity;
		});
		
		// Tạo đơn hàng trong database trước
		const insertResult = await new Promise((resolve, reject) => {
			order.insertOrder(customer_id, orderInfo, orderDetails, (err, success, order_id) => {
				if (err) reject(err);
				else resolve({ success, order_id });
			});
		});
		
		if (!insertResult.success) {
			return res.status(400).json({
				status: 'error',
				message: 'Không thể tạo đơn hàng'
			});
		}
		
		// Tạo thanh toán MoMo
		const momoResult = await momoService.createPayment({
			amount: totalAmount,
			description: `Thanh toán đơn hàng #${insertResult.order_id}`,
			dbOrderId: insertResult.order_id,
			redirectUrl: `${process.env.BASE_URL || 'http://localhost:3000'}/order/momo-success`,
			ipnUrl: `${process.env.BASE_URL || 'http://localhost:3000'}/order/momo-ipn`
		});
		
		if (momoResult.success) {
			// Xóa giỏ hàng
			order.deleteCart(customer_id, orderDetails, () => {});
			
			res.json({
				status: 'success',
				payUrl: momoResult.payUrl,
				orderId: insertResult.order_id
			});
		} else {
			res.status(400).json({
				status: 'error',
				message: 'Không thể tạo thanh toán MoMo'
			});
		}
	} catch (error) {
		console.error('❌ momoCheckout error:', error);
		res.status(500).json({
			status: 'error',
			message: 'Lỗi khi tạo thanh toán MoMo'
		});
	}
};

// [GET] /order/momo-payment - Trang thanh toán MoMo giả lập
orderController.momoPayment = async (req, res) => {
	try {
		const { orderId, amount, orderInfo, dbOrderId } = req.query;
		const formatFunction = await general.formatFunction();
		
		res.render('./pages/order/momo-payment', {
			orderId: orderId,
			amount: parseInt(amount),
			orderInfo: decodeURIComponent(orderInfo || 'Thanh toán đơn hàng'),
			dbOrderId: dbOrderId,
			formatFunction: formatFunction
		});
	} catch (error) {
		console.error('❌ momoPayment error:', error);
		res.redirect('/order/cart');
	}
};

// [POST] /order/momo-confirm - Xác nhận thanh toán MoMo
orderController.momoConfirm = async (req, res) => {
	try {
		const { orderId, dbOrderId, amount } = req.body;
		
		// Xác nhận thanh toán (giả lập - luôn thành công)
		const confirmResult = await momoService.confirmPayment(orderId);
		
		if (confirmResult.success) {
			// Cập nhật trạng thái đơn hàng trong database
			await order.updateMomoPaymentSuccess(dbOrderId, orderId, confirmResult.transactionId);
			
			res.json({
				status: 'success',
				message: 'Thanh toán thành công',
				transactionId: confirmResult.transactionId
			});
		} else {
			res.json({
				status: 'error',
				message: 'Thanh toán thất bại'
			});
		}
	} catch (error) {
		console.error('❌ momoConfirm error:', error);
		res.status(500).json({
			status: 'error',
			message: 'Lỗi xác nhận thanh toán'
		});
	}
};

// [GET] /order/momo-success - Trang thanh toán thành công
orderController.momoSuccess = async (req, res) => {
	try {
		const { orderId } = req.query;
		const header_user = await index.header_user(req);
		const header = await index.header(req);
		const formatFunction = await general.formatFunction();
		
		res.render('./pages/order/momo-success', {
			header: header,
			user: header_user,
			formatFunction: formatFunction,
			orderId: orderId
		});
	} catch (error) {
		console.error('❌ momoSuccess error:', error);
		res.redirect('/');
	}
};

// [GET] /order/momo-cancel - Trang hủy thanh toán
orderController.momoCancel = async (req, res) => {
	try {
		const header_user = await index.header_user(req);
		const header = await index.header(req);
		const formatFunction = await general.formatFunction();
		
		res.render('./pages/order/momo-cancel', {
			header: header,
			user: header_user,
			formatFunction: formatFunction
		});
	} catch (error) {
		console.error('❌ momoCancel error:', error);
		res.redirect('/');
	}
};

// [POST] /order/momo-ipn - IPN callback từ MoMo (tự động cập nhật đơn hàng)
orderController.momoIPN = async (req, res) => {
	try {
		const ipnData = req.body;
		console.log('📱 MoMo IPN received:', ipnData);
		
		// Xác thực chữ ký từ MoMo
		const isValid = momoService.verifyIPN(ipnData);
		
		if (!isValid) {
			console.error('❌ Invalid MoMo IPN signature');
			return res.status(400).json({
				status: 'error',
				message: 'Invalid signature'
			});
		}
		
		// Kiểm tra kết quả thanh toán
		if (ipnData.resultCode === 0) {
			// Thanh toán thành công - Cập nhật đơn hàng
			const dbOrderId = ipnData.extraData; // Lưu order_id trong extraData
			
			if (dbOrderId) {
				await order.updateMomoPaymentSuccess(
					dbOrderId,
					ipnData.orderId,
					ipnData.transId
				);
				
				console.log(`✅ Order ${dbOrderId} payment confirmed via IPN`);
			}
			
			// Trả về response cho MoMo
			return res.status(200).json({
				status: 'success',
				message: 'IPN processed successfully'
			});
		} else {
			// Thanh toán thất bại
			console.log(`❌ Payment failed for order ${ipnData.orderId}: ${ipnData.message}`);
			return res.status(200).json({
				status: 'received',
				message: 'Payment failed'
			});
		}
	} catch (error) {
		console.error('❌ momoIPN error:', error);
		res.status(500).json({
			status: 'error',
			message: 'Internal server error'
		});
	}
};

// ============================
// ATM & CREDIT CARD PAYMENT HANDLERS
// ============================

// [POST] /order/atm-confirm - Xác nhận thanh toán ATM
orderController.atmConfirm = async (req, res) => {
	try {
		const { order_id } = req.body;
		
		// Cập nhật trạng thái đơn hàng và trừ số lượng tồn kho
		await order.updatePaymentSuccess(order_id);
		
		res.json({
			status: 'success',
			message: 'Thanh toán ATM thành công'
		});
	} catch (error) {
		console.error('❌ atmConfirm error:', error);
		res.status(500).json({
			status: 'error',
			message: 'Lỗi xác nhận thanh toán ATM'
		});
	}
};

// [POST] /order/credit-confirm - Xác nhận thanh toán Credit Card
orderController.creditConfirm = async (req, res) => {
	try {
		const { order_id } = req.body;
		
		// Cập nhật trạng thái đơn hàng và trừ số lượng tồn kho
		await order.updatePaymentSuccess(order_id);
		
		res.json({
			status: 'success',
			message: 'Thanh toán Credit Card thành công'
		});
	} catch (error) {
		console.error('❌ creditConfirm error:', error);
		res.status(500).json({
			status: 'error',
			message: 'Lỗi xác nhận thanh toán Credit Card'
		});
	}
};

module.exports = orderController
