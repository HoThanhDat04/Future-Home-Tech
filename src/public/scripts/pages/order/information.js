let isNameValid = true
let isPhoneNumberValid = true

// Kiểm tra định dạng họ và tên
function validateName(event) {
    const vietnameseRegex = /^[a-zA-ZđĐáàảãạăắằẳẵặâấầẩẫậéèẻẽẹêếềểễệíìỉĩịóòỏõọôốồổỗộơớờởỡợúùủũụưứừửữựýỳỷỹỵÁÀẢÃẠĂẮẰẲẴẶÂẤẦẨẪẬÉÈẺẼẸÊẾỀỂỄỆÍÌỈĨỊÓÒỎÕỌÔỐỒỔỖỘƠỚỜỞỠỢÚÙỦŨỤƯỨỪỬỮỰÝỲỶỸỴ\s]*$/g
    const name = event.currentTarget
    if (vietnameseRegex.test(name.value) == false) {
        name.nextElementSibling.textContent = 'Họ và tên chỉ bao gồm chữ hoa, chữ thường và dấu cách!'
        name.nextElementSibling.style.display = 'block'
        isNameValid = false
    } else {
        name.nextElementSibling.style.display = 'none'
        isNameValid = true
    }

    if (name.value == '') {
        name.nextElementSibling.textContent = 'Vui lòng điền họ và tên người nhận hàng!'
        name.nextElementSibling.style.display = 'block'
    }
}

// Kiểm tra định dạng số điện thoại Việt Nam
function validatePhoneNumber(event) {
    const vnPhoneNumberRegex = /^(0?)(3[2-9]|5[6|8|9]|7[0|6-9]|8[0-6|8|9]|9[0-4|6-9])[0-9]{7}$/
    const phoneNumber = event.currentTarget
    if (vnPhoneNumberRegex.test(phoneNumber.value) == false) {
        phoneNumber.nextElementSibling.textContent = 'Số điện thoại không hợp lệ!'
        phoneNumber.nextElementSibling.style.display = 'block'
        isPhoneNumberValid = false
    } else {
        phoneNumber.nextElementSibling.style.display = 'none'
        isPhoneNumberValid = true
    }

    if (phoneNumber.value == '') {
        phoneNumber.nextElementSibling.style.display = 'block'
        phoneNumber.nextElementSibling.textContent = 'Vui lòng điền số điện thoại người nhận hàng!'
    }
}

// Select địa chỉ
const districtsAndWardsHCMC = [{
    district: "Quận 1",
    wards: ["Phường Bến Thành", "Phường Cầu Kho", "Phường Cầu Ông Lãnh", "Phường Cô Giang", "Phường Đa Kao"]
},
{
    district: "Quận 2",
    wards: ["Phường An Phú", "Phường Bình An", "Phường Bình Khánh", "Phường Bình Trưng Đông", "Phường Bình Trưng Tây"]
},
{
    district: "Quận 3",
    wards: ["Phường 7", "Phường 8", "Phường 9", "Phường 10", "Phường 11"]
},
{
    district: "Quận 4",
    wards: ["Phường 1", "Phường 2", "Phường 3", "Phường 4", "Phường 5"]
},
{
    district: "Quận 5",
    wards: ["Phường 14", "Phường 15", "Phường 16", "Phường 17", "Phường 18"]
},
{
    district: "Quận 6",
    wards: ["Phường 1", "Phường 2", "Phường 3", "Phường 4", "Phường 5"]
},
{
    district: "Quận 7",
    wards: ["Phường Tân Thuận Đông", "Phường Tân Thuận Tây", "Phường Tân Kiểng", "Phường Tân Hưng", "Phường Bình Thuận"]
},
{
    district: "Quận 8",
    wards: ["Phường 1", "Phường 2", "Phường 3", "Phường 4", "Phường 5"]
},
{
    district: "Quận 9",
    wards: ["Phường Long Bình", "Phường Long Thạnh Mỹ", "Phường Tân Phú", "Phường Hiệp Phú", "Phường Tăng Nhơn Phú A"]
},
{
    district: "Quận 10",
    wards: ["Phường 1", "Phường 2", "Phường 3", "Phường 4", "Phường 5"]
}
]

const districtsAndWardsVungTau = [{
    district: "Quận 1",
    wards: ["Phường 1", "Phường 2", "Phường 3", "Phường 4", "Phường 5"]
},
{
    district: "Quận 2",
    wards: ["Phường 6", "Phường 7", "Phường 8", "Phường 9", "Phường 10"]
},
{
    district: "Quận 3",
    wards: ["Phường 11", "Phường 12", "Phường 13", "Phường 14", "Phường 15"]
},
{
    district: "Quận 4",
    wards: ["Phường 16", "Phường 17", "Phường 18", "Phường 19", "Phường 20"]
},
{
    district: "Quận 5",
    wards: ["Phường 21", "Phường 22", "Phường 23", "Phường 24", "Phường 25"]
}
]

// Xóa danh sách quận/huyện
function clearDistrict() {
    const districtInput = document.querySelector('input[list="district"')
    const options = document.querySelectorAll('#district option')

    districtInput.value = ''
    options.forEach(option => {
        option.remove()
    })
}

// Xóa danh sách phường/xã
function clearWard() {
    const wardInput = document.querySelector('input[list="ward"')
    const options = document.querySelectorAll('#ward option')

    wardInput.value = ''
    options.forEach(option => {
        option.remove()
    })
}

// Sự kiện onchange tỉnh/thành phố
function changeProvince(event) {
    clearDistrict()

    let districtDatalist = document.querySelector('#district')
    if (event.currentTarget.value == 'Hồ Chí Minh') {
        districtsAndWardsHCMC.forEach(item => {
            let option = document.createElement('option')
            option.value = item.district
            districtDatalist.appendChild(option)
        })
    } else if (event.currentTarget.value == 'Vũng Tàu') {
        districtsAndWardsVungTau.forEach(item => {
            let option = document.createElement('option')
            option.value = item.district
            districtDatalist.appendChild(option)
        })
    } else {
        clearWard()
    }
}

// Sự kiện onchange quận/huyện
function changeDistrict(event) {
    clearWard()

    let wardDatalist = document.querySelector('#ward')
    const districtValue = document.querySelector('input[list="district"]').value
    const provinceValue = document.querySelector('input[list="province"]').value
    if (provinceValue == 'Hồ Chí Minh') {
        districtsAndWardsHCMC.find(ele => ele.district == districtValue).wards.forEach(ward => {
            let option = document.createElement('option')
            option.value = ward
            wardDatalist.appendChild(option)
        })
    } else if (provinceValue == 'Vũng Tàu') {
        districtsAndWardsVungTau.find(ele => ele.district == districtValue).wards.forEach(ward => {
            let option = document.createElement('option')
            option.value = ward
            wardDatalist.appendChild(option)
        })
    }
}

function submitOrderForm(event) {
    event.preventDefault()
    console.log('✅ submitOrderForm called')
    
    // Kiểm tra các trường bắt buộc
    const nameInput = document.querySelector('input[name="buyerName"]')
    const phoneInput = document.querySelector('input[name="buyerPhone"]')
    
    if (!nameInput || !phoneInput) {
        console.error('❌ Không tìm thấy input name hoặc phone')
        alert('Lỗi: Không tìm thấy trường nhập liệu')
        return
    }
    
    const province = document.querySelector('input[name="province"]').value
    const district = document.querySelector('input[name="district"]').value
    const ward = document.querySelector('input[name="ward"]').value
    const address = document.querySelector('input[name="address"]').value
    const payMethod = getSelectedValue()
    
    console.log('📋 Form data:', { 
        name: nameInput.value, 
        phone: phoneInput.value, 
        province, 
        district, 
        ward, 
        address, 
        payMethod 
    })
    
    // Kiểm tra validation tên và số điện thoại
    if (isNameValid === false) {
        alert('Họ và tên không hợp lệ!')
        return
    }
    
    if (isPhoneNumberValid === false) {
        alert('Số điện thoại không hợp lệ!')
        return
    }
    
    if (!nameInput.value || !phoneInput.value || !province || !district || !ward || !address) {
        alert('Vui lòng điền đầy đủ thông tin!')
        return
    }
    
    if (!payMethod) {
        alert('Vui lòng chọn phương thức thanh toán!')
        return
    }
    
    // Gọi hàm đặt hàng
    console.log('🚀 Calling fetchOrderPost...')
    fetchOrderPost()
}

const toCurrency = function (money) {
    let currency = money.toFixed(0).replace(/./g, function (c, i, a) {
        return i > 0 && c !== "," && (a.length - i) % 3 === 0 ? "." + c : c
    })
    return currency + 'đ'
}

// fetch data
let cartData = localStorage.getItem('formDataArray')
let cartDataString = []

try {
    cartDataString = JSON.parse(cartData) || []
} catch (e) {
    console.error('Error parsing cart data:', e)
    cartDataString = []
}

if (cartDataString && cartDataString.length) {
    let orderProductContent = document.querySelector('.order-product__content')

    cartDataString.forEach(product => {
        let elementHidden = document.createElement('div')

        fetch(`/general/product_variant_info?product_variant_id=${product.product_variant_id}`)
            .then(res => res.json())
            .then(data => {
                if (!data.productVariantInfo || !data.productVariantInfo[0]) {
                    console.error('❌ Không có dữ liệu sản phẩm:', data);
                    return;
                }
                
                let productId = data.productVariantInfo[0].product_id ?? 'null'
                let productAvtImg = data.productVariantInfo[0].product_avt_img ?? 'null'
                let productName = data.productVariantInfo[0].product_name ?? 'null'
                let productVariantName = data.productVariantInfo[0].product_variant_name ?? 'null'
                let productQuantity = product.order_detail_quantity
                let productDiscount = data.productVariantInfo[0].discount_amount
                let productVariantPrice = data.productVariantInfo[0].product_variant_price

                elementHidden.classList.add('product', 'mobile-hidden')
                elementHidden.innerHTML = `
                    <div class="product__view order-product__col-big">
                        <img src="/imgs/product_image/${productId}/${productAvtImg}" alt="${productName}">
                        <p>${productName}</p>
                    </div>

                    <div class="order-product__col">
                        <p>${productVariantName}</p>
                    </div>

                    <div class="order-product__col">
                        <del class="product__unit-price-del">${productDiscount ? toCurrency(productVariantPrice) : ''}</del>    
                        <p class="product__unit-price">${toCurrency(productVariantPrice - parseInt(productVariantPrice * productDiscount / 100))}</p>
                    </div>

                    <div class="order-product__col">
                        <p class="product__quantity">${productQuantity}</p>
                    </div>

                    <div class="product__price order-product__col">
                        <p>${toCurrency(productQuantity * (productVariantPrice - parseInt(productVariantPrice * productDiscount / 100)))}</p>
                    </div>
                    `

                let elementDisplay = document.createElement('div')
                elementDisplay.classList.add('product', 'mobile-display')
                elementDisplay.innerHTML = `
                    <img src="/imgs/product_image/${productId}/${productAvtImg}" alt="${productName}">
                    <div class="product__content">
                        <p class="product__name">${productName}</p>
                        <p class="product__variant">Phân loại: ${productVariantName}</p>
                        <div>
                            <p class="product__unit-price"><del class="product__unit-price-del">${productDiscount ? toCurrency(productVariantPrice) : ''}</del>${toCurrency(productVariantPrice - parseInt(productVariantPrice * productDiscount / 100))}</p>
                            <p>Số lượng: <span class="product__quantity">${productQuantity}</span></p>
                        </div>
                    </div>
                    `

                orderProductContent.appendChild(elementHidden)
                orderProductContent.appendChild(elementDisplay)
            })
            .then(() => {
                // calc total price
                const orderPayDel = document.querySelector('.order-pay__total-del')
                const orderPay = document.querySelector('.order-pay__total')
                let orderProduct

                if (window.innerWidth == 416)
                    orderProduct = document.querySelectorAll('.product.mobile-display')
                else
                    orderProduct = document.querySelectorAll('.product.mobile-hidden')

                let totalOrderPayDel = 0
                let totalOrderPay = 0
                orderProduct.forEach(product => {
                    let delEle = product.querySelector('del').textContent

                    if (delEle)
                        totalOrderPayDel += Number(product.querySelector('.product__quantity').textContent) * Number(delEle.slice(0, -1).replaceAll('.', ''))
                    else
                        totalOrderPayDel += Number(product.querySelector('.product__quantity').textContent) * Number(product.querySelector('.product__unit-price').textContent.slice(0, -1).replaceAll('.', ''))

                    totalOrderPay += Number(product.querySelector('.product__quantity').textContent) * Number(product.querySelector('.product__unit-price').textContent.slice(0, -1).replaceAll('.', ''))
                })

                if (totalOrderPayDel != totalOrderPay)
                    orderPayDel.innerHTML = toCurrency(totalOrderPayDel)
                orderPay.innerHTML = toCurrency(totalOrderPay)
            })
    })
}

// fetch POST to payment
const fetchOrderPost = async function () {
    // Kiểm tra giỏ hàng
    if (!cartDataString || cartDataString.length === 0) {
        alert('Giỏ hàng trống! Vui lòng thêm sản phẩm.')
        window.location.href = '/order/cart'
        return
    }
    
    const order_name = document.querySelector('input[name="buyerName"]').value
    const order_phone = document.querySelector('input[name="buyerPhone"]').value
    const order_province = document.querySelector('input[name="province"]').value
    const order_district = document.querySelector('input[name="district"]').value
    const order_ward = document.querySelector('input[name="ward"]').value
    const order_address = document.querySelector('input[name="address"]').value
    const order_note = document.querySelector('textarea[name="note"]').value
    const paying_method_id = getSelectedValue()
    
    console.log('Đang xử lý đặt hàng...', { paying_method_id, cartDataString })

    // Validate cartDataString
    if (!cartDataString || cartDataString.length === 0) {
        alert('Giỏ hàng trống! Vui lòng thêm sản phẩm vào giỏ hàng.');
        return;
    }

    // Check if product_variant_id exists
    const invalidProducts = cartDataString.filter(item => !item.product_variant_id);
    if (invalidProducts.length > 0) {
        console.error('❌ Sản phẩm không hợp lệ:', invalidProducts);
        alert('Có sản phẩm không hợp lệ trong giỏ hàng. Vui lòng thử lại!');
        return;
    }

    const orderInfo = {
        order_name: order_name,
        order_phone: order_phone,
        order_delivery_address: order_address + ' ' + order_ward + ' ' + order_district + ' ' + order_province,
        order_note: order_note,
        paying_method_id: paying_method_id,
        discount_code: appliedDiscount.code || null,
        discount_amount: appliedDiscount.amount || 0
    }

    // Xử lý thanh toán COD (paying_method_id = 5) - Không cần gọi API
    if (paying_method_id === '5') {
        console.log('💵 Xử lý thanh toán COD...');
        try {
            console.log('📤 Gửi request đặt hàng COD:', { orderInfo, orderDetails: cartDataString });
            
            const response = await fetch('/order/information', {
                method: 'POST',
                body: JSON.stringify({
                    orderInfo: orderInfo,
                    orderDetails: cartDataString
                }),
                headers: { 'Content-Type': 'application/json' }
            });
            
            console.log('📥 Response status:', response.status);
            const result = await response.json();
            console.log('📥 Response data:', result);
            
            if (result.status === 'success') {
                // Xóa giỏ hàng trong localStorage
                localStorage.removeItem('formDataArray');
                console.log('✅ Đặt hàng COD thành công!');
                // Chuyển đến trang thành công
                alert('Đặt hàng thành công! Bạn sẽ thanh toán khi nhận hàng.');
                window.location.href = '/';
            } else {
                console.error('❌ Đặt hàng thất bại:', result);
                window.alert('Đặt hàng thất bại. Vui lòng thử lại!');
            }
        } catch (error) {
            console.error('❌ COD checkout error:', error);
            window.alert('Có lỗi xảy ra khi đặt hàng: ' + error.message);
        }
        return;
    }

    // Tính tổng tiền cho MoMo - Chỉ gọi API khi thanh toán MoMo
    let totalAmount = 0;
    const orderDetailsWithPrice = await Promise.all(cartDataString.map(async (item) => {
        try {
            const res = await fetch(`/general/product_variant_info?product_variant_id=${item.product_variant_id}`);
            const data = await res.json();
            
            console.log('📦 Product variant data:', data);
            
            if (!data.productVariantInfo || !data.productVariantInfo[0]) {
                console.error('❌ Không tìm thấy thông tin sản phẩm:', item.product_variant_id);
                throw new Error('Không tìm thấy thông tin sản phẩm');
            }
            
            const variant = data.productVariantInfo[0];
            const price = variant.product_variant_price - parseInt(variant.product_variant_price * (variant.discount_amount || 0) / 100);
            totalAmount += price * item.order_detail_quantity;
            
            return {
                ...item,
                product_name: variant.product_name,
                price: price,
                quantity: item.order_detail_quantity
            };
        } catch (error) {
            console.error('❌ Lỗi lấy thông tin sản phẩm:', error);
            throw error;
        }
    }));

    // Xử lý thanh toán MoMo (paying_method_id = 1)
    if (paying_method_id === '1') {
        try {
            const response = await fetch('/order/momo-checkout', {
                method: 'POST',
                body: JSON.stringify({
                    orderInfo: orderInfo,
                    orderDetails: orderDetailsWithPrice
                }),
                headers: { 'Content-Type': 'application/json' }
            });
            const result = await response.json();
            
            if (result.status === 'success') {
                // Redirect đến trang thanh toán MoMo
                window.location.href = result.payUrl;
            } else {
                window.alert(result.message || 'Không thể tạo thanh toán MoMo');
            }
        } catch (error) {
            console.error('MoMo checkout error:', error);
            window.alert('Có lỗi xảy ra khi tạo thanh toán MoMo');
        }
        return;
    }

    // Xử lý các phương thức thanh toán khác (nếu có - fallback)
    const orderInformation = {
        orderInfo: orderInfo,
        orderDetails: cartDataString,
    }

    fetch('/order/information', {
        method: 'POST',
        body: JSON.stringify(orderInformation),
        headers: { 'Content-Type': 'application/json' }
    })
        .then(res => res.json())
        .then(back => {
            if (back.status === 'error') {
                window.alert('Vui lòng thử lại sau')
            } else if (back.status === 'success') {
                window.location.href = `/order/payment?paying_method_id=${back.paying_method_id}&order_id=${back.order_id}`
            }
        })
}

// Hàm lấy giá trị phương thức thanh toán được chọn
function getSelectedValue() {
    const radioButtons = document.getElementsByName('pay-method')
    
    for (let i = 0; i < radioButtons.length; i++) {
        if (radioButtons[i].checked) {
            return radioButtons[i].value
        }
    }
    
    return null
}


// ============================
// DISCOUNT CODE FUNCTIONALITY
// ============================

let appliedDiscount = {
    code: '',
    amount: 0,
    codeId: null
};

let availableDiscountCodes = [];

// Load available discount codes on page load
async function loadAvailableDiscountCodes() {
    try {
        const response = await fetch('/api/discount/available');
        const result = await response.json();
        
        availableDiscountCodes = result.codes || [];
        
        const selectEl = document.getElementById('discountCodeSelect');
        selectEl.innerHTML = '<option value="">-- Chọn mã giảm giá --</option>';
        
        availableDiscountCodes.forEach(code => {
            const option = document.createElement('option');
            option.value = code.code;
            option.textContent = `${code.code} - ${code.description}`;
            option.dataset.codeId = code.code_id;
            option.dataset.discountType = code.discount_type;
            option.dataset.discountValue = code.discount_value;
            option.dataset.minOrderValue = code.min_order_value;
            selectEl.appendChild(option);
        });
    } catch (error) {
        console.error('Error loading discount codes:', error);
    }
}

// Call on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadAvailableDiscountCodes);
} else {
    loadAvailableDiscountCodes();
}

async function applyDiscountCode() {
    const selectEl = document.getElementById('discountCodeSelect');
    const messageEl = document.querySelector('.discount__message');
    const applyBtn = document.querySelector('.btn-apply-discount');
    const code = selectEl.value.trim();
    
    if (!code) {
        messageEl.textContent = 'Vui lòng nhập mã giảm giá';
        messageEl.className = 'discount__message error';
        return;
    }
    
    // Disable button while processing
    applyBtn.disabled = true;
    applyBtn.textContent = 'Đang xử lý...';
    messageEl.textContent = '';
    
    try {
        // Calculate current order total
        const orderTotal = calculateOrderTotal();
        
        // Call API to validate discount code
        const response = await fetch('/api/discount/validate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code, orderTotal })
        });
        
        const result = await response.json();
        
        if (result.valid) {
            // Apply discount
            appliedDiscount = {
                code: code,
                amount: result.discount,
                codeId: result.discountCode.code_id
            };
            
            // Update hidden fields
            document.getElementById('appliedDiscountCode').value = code;
            document.getElementById('discountAmount').value = result.discount;
            
            // Update UI
            messageEl.textContent = result.message;
            messageEl.className = 'discount__message success';
            selectEl.disabled = true;
            applyBtn.textContent = 'Đã áp dụng';
            
            // Update total display
            updateTotalWithDiscount();
        } else {
            messageEl.textContent = result.message;
            messageEl.className = 'discount__message error';
            applyBtn.disabled = false;
            applyBtn.textContent = 'Áp dụng';
        }
    } catch (error) {
        console.error('Error applying discount:', error);
        messageEl.textContent = 'Có lỗi xảy ra. Vui lòng thử lại!';
        messageEl.className = 'discount__message error';
        applyBtn.disabled = false;
        applyBtn.textContent = 'Áp dụng';
    }
}

function calculateOrderTotal() {
    const orderProduct = window.innerWidth == 416 
        ? document.querySelectorAll('.product.mobile-display')
        : document.querySelectorAll('.product.mobile-hidden');
    
    let total = 0;
    orderProduct.forEach(product => {
        const quantity = Number(product.querySelector('.product__quantity').textContent);
        const price = Number(product.querySelector('.product__unit-price').textContent.slice(0, -1).replaceAll('.', ''));
        total += quantity * price;
    });
    
    return total;
}

function updateTotalWithDiscount() {
    const orderTotal = calculateOrderTotal();
    const discountAmount = appliedDiscount.amount;
    const finalTotal = orderTotal - discountAmount;
    
    // Show discount row
    const discountRow = document.querySelector('.order-pay__discount-row');
    const discountAmountEl = document.querySelector('.order-pay__discount-amount');
    
    if (discountAmount > 0) {
        discountRow.style.display = 'flex';
        discountAmountEl.textContent = '-' + toCurrency(discountAmount);
    }
    
    // Update total
    const orderPayTotal = document.querySelector('.order-pay__total');
    orderPayTotal.textContent = toCurrency(finalTotal);
}
