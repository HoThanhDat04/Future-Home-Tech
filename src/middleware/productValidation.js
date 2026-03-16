/**
 * Product Validation Middleware
 * Validates product data before CRUD operations
 */

const productValidation = {};

/**
 * Validate product creation/update data
 */
productValidation.validateProduct = (req, res, next) => {
  const errors = [];
  const { product_name, category_id, supplier_id, product_avt_img } = req.body;

  // Required fields
  if (!product_name || product_name.trim() === '') {
    errors.push('Tên sản phẩm không được để trống');
  } else if (product_name.length > 255) {
    errors.push('Tên sản phẩm không được quá 255 ký tự');
  }

  if (!category_id) {
    errors.push('Vui lòng chọn danh mục');
  }

  if (!supplier_id) {
    errors.push('Vui lòng chọn nhà cung cấp');
  }

  // Image validation (if provided)
  if (product_avt_img) {
    const allowedExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
    const ext = product_avt_img.toLowerCase().substring(product_avt_img.lastIndexOf('.'));
    if (!allowedExtensions.includes(ext)) {
      errors.push('Định dạng ảnh không hợp lệ. Chỉ chấp nhận: jpg, jpeg, png, gif, webp');
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      status: 'error',
      errors: errors
    });
  }

  next();
};

/**
 * Validate product variant data
 */
productValidation.validateVariant = (req, res, next) => {
  const errors = [];
  const { variant_name, price, available } = req.body;

  if (!variant_name || variant_name.trim() === '') {
    errors.push('Tên biến thể không được để trống');
  }

  if (price === undefined || price === null) {
    errors.push('Giá sản phẩm không được để trống');
  } else if (isNaN(price) || price < 0) {
    errors.push('Giá sản phẩm phải là số dương');
  }

  if (available !== undefined && (isNaN(available) || available < 0)) {
    errors.push('Số lượng tồn kho phải là số không âm');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      status: 'error',
      errors: errors
    });
  }

  next();
};

/**
 * Sanitize product input
 */
productValidation.sanitizeProduct = (req, res, next) => {
  if (req.body.product_name) {
    req.body.product_name = req.body.product_name.trim();
  }
  if (req.body.product_description) {
    req.body.product_description = req.body.product_description.trim();
  }
  next();
};

module.exports = productValidation;
