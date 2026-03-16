const general = require('../../models/general.model')
const cate = require('../../models/admin/cateAdmin.model')
const productAdminService = require('../../services/productAdminService')

const cateAdminController = () => { }

// [GET] /categories_admin/searchkey=?&page=?
cateAdminController.getCategories = async (req, res) => {
    const title = 'QUẢN LÝ DANH MỤC SẢN PHẨM'
    // lấy từ khóa searchKey=?
    let admin = req.admin
    let searchKey = req.query.searchKey
    let page = req.query.page ? req.query.page : 1
    let limit = 10

    let categories = await cate.getCategories(searchKey, page, limit)
    let formatFunction = await general.formatFunction()

    res.status(200).render('admin/pages/cate_admin', {
        title: title,
        admin: admin,
        data: categories,
        formatFunction: formatFunction,
    })
}

// [GET] /categories_admin/searchkey=?&page=?
cateAdminController.getProducts = async (req, res) => {
    const title = 'QUẢN LÝ SẢN PHẨM'
    // lấy từ khóa searchKey=?
    let admin = req.admin
    let searchKey = req.query.searchKey
    let page = req.query.page ? req.query.page : 1
    let limit = 10

    let products = await cate.getProducts(searchKey, page, limit)
    let formatFunction = await general.formatFunction()

    res.status(200).render('admin/pages/product_admin', {
        title: title,
        admin: admin,
        data: products,
        formatFunction: formatFunction,
    })
}

cateAdminController.addCategories = async (req, res) => {
    const title = 'QUẢN LÝ DANH MỤC SẢN PHẨM'
    // lấy từ khóa searchKey=?
    let admin = req.admin

    let formatFunction = await general.formatFunction()

    res.status(200).render('admin/pages/cate_view_admin', {
        title: title,
        admin: admin,
        formatFunction: formatFunction,
    })
}

cateAdminController.addProducts = async (req, res) => {
    const title = 'QUẢN LÝ SẢN PHẨM'
    // lấy từ khóa searchKey=?
    let admin = req.admin

    let categories = await general.getCates()
    let formatFunction = await general.formatFunction()

    res.status(200).render('admin/pages/product_view_admin', {
        title: title,
        admin: admin,
        categories: categories,
        formatFunction: formatFunction,
    })
}

// [POST] /categories_admin/create
cateAdminController.createCategory = async (req, res) => {
    try {
        const { category_name, categorry_type } = req.body;
        
        if (!category_name || category_name.trim() === '') {
            return res.status(400).json({
                status: 'error',
                message: 'Tên danh mục không được để trống'
            });
        }
        
        // Get uploaded file name if exists
        const category_img = req.file ? req.file.filename : null;
        
        const result = await cate.createCategory({
            category_name: category_name.trim(),
            category_img: category_img,
            categorry_type: categorry_type || 'Điện máy'
        });
        
        res.status(201).json({
            status: 'success',
            message: 'Tạo danh mục thành công!',
            categoryId: result.categoryId
        });
    } catch (error) {
        console.error('❌ createCategory error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Lỗi khi tạo danh mục'
        });
    }
};

// [PUT] /categories_admin/update/:id
cateAdminController.updateCategory = async (req, res) => {
    try {
        const categoryId = req.params.id;
        const updates = req.body;
        
        const success = await cate.updateCategory(categoryId, updates);
        
        if (success) {
            res.json({
                status: 'success',
                message: 'Cập nhật danh mục thành công!'
            });
        } else {
            res.status(400).json({
                status: 'error',
                message: 'Không có thay đổi nào được thực hiện'
            });
        }
    } catch (error) {
        console.error('❌ updateCategory error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Lỗi khi cập nhật danh mục'
        });
    }
};

// [DELETE] /categories_admin/delete/:id
cateAdminController.deleteCategory = async (req, res) => {
    try {
        const categoryId = req.params.id;
        
        await cate.deleteCategory(categoryId);
        
        res.json({
            status: 'success',
            message: 'Xóa danh mục thành công!'
        });
    } catch (error) {
        console.error('❌ deleteCategory error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Lỗi khi xóa danh mục'
        });
    }
}

// ============================
// PRODUCT CRUD HANDLERS
// ============================

// [POST] /admin/products_admin/create
cateAdminController.createProduct = async (req, res) => {
    try {
        const productData = req.body;
        const fs = require('fs');
        const path = require('path');
        
        // Parse variants if it's a string (from form data)
        if (typeof productData.variants === 'string') {
            try {
                productData.variants = JSON.parse(productData.variants);
            } catch (e) {
                productData.variants = [];
            }
        }
        
        // Get uploaded file name if exists
        if (req.file) {
            productData.product_avt_img = req.file.filename;
        }
        
        // Validate
        const validation = productAdminService.validateProduct(productData);
        if (!validation.valid) {
            return res.status(400).json({
                status: 'error',
                errors: validation.errors
            });
        }
        
        // Create product
        const result = await productAdminService.createProduct(productData, productData.variants || []);
        
        // Move uploaded file from temp to product directory
        if (req.file && result.productId) {
            const tempDir = path.join(__dirname, '../../public/imgs/product_image/temp');
            const productDir = path.join(__dirname, `../../public/imgs/product_image/${result.productId}`);
            const tempFilePath = path.join(tempDir, req.file.filename);
            const productFilePath = path.join(productDir, req.file.filename);
            
            // Create product directory if it doesn't exist
            if (!fs.existsSync(productDir)) {
                fs.mkdirSync(productDir, { recursive: true });
            }
            
            // Move file from temp to product directory
            if (fs.existsSync(tempFilePath)) {
                fs.renameSync(tempFilePath, productFilePath);
                console.log(`✅ Moved file from temp to ${result.productId}`);
            }
        }
        
        res.status(201).json({
            status: 'success',
            message: 'Tạo sản phẩm thành công!',
            productId: result.productId
        });
    } catch (error) {
        console.error('❌ createProduct error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Lỗi khi tạo sản phẩm'
        });
    }
};

// [PUT] /admin/products_admin/update/:id
cateAdminController.updateProduct = async (req, res) => {
    try {
        const productId = req.params.id;
        const updates = req.body;
        
        const success = await productAdminService.updateProduct(productId, updates);
        
        if (success) {
            res.json({
                status: 'success',
                message: 'Cập nhật sản phẩm thành công!'
            });
        } else {
            res.status(400).json({
                status: 'error',
                message: 'Không có thay đổi nào được thực hiện'
            });
        }
    } catch (error) {
        console.error('❌ updateProduct error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Lỗi khi cập nhật sản phẩm'
        });
    }
};

// [DELETE] /admin/products_admin/delete/:id
cateAdminController.deleteProduct = async (req, res) => {
    try {
        const productId = req.params.id;
        
        await productAdminService.deleteProduct(productId);
        
        res.json({
            status: 'success',
            message: 'Xóa sản phẩm thành công!'
        });
    } catch (error) {
        console.error('❌ deleteProduct error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Lỗi khi xóa sản phẩm'
        });
    }
};

// [PUT] /admin/products_admin/toggle/:id - Toggle product display
cateAdminController.toggleProductDisplay = async (req, res) => {
    try {
        const productId = req.params.id;
        
        const result = await productAdminService.toggleProductDisplay(productId);
        
        res.json({
            status: 'success',
            message: result.isDisplay ? 'Đã hiện sản phẩm!' : 'Đã ẩn sản phẩm!',
            isDisplay: result.isDisplay
        });
    } catch (error) {
        console.error('❌ toggleProductDisplay error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Lỗi khi thay đổi trạng thái sản phẩm'
        });
    }
};

// [GET] /admin/products_admin/edit/:id
cateAdminController.editProduct = async (req, res) => {
    try {
        const title = 'CHỈNH SỬA SẢN PHẨM';
        const admin = req.admin;
        const productId = req.params.id;
        
        const product = await productAdminService.getProductById(productId);
        if (!product) {
            return res.redirect('/admin/products_admin');
        }
        
        const categories = await general.getCates();
        const formatFunction = await general.formatFunction();
        
        res.status(200).render('admin/pages/product_view_admin', {
            title: title,
            admin: admin,
            product: product,
            categories: categories,
            formatFunction: formatFunction,
            isEdit: true
        });
    } catch (error) {
        console.error('❌ editProduct error:', error);
        res.redirect('/admin/products_admin');
    }
};

module.exports = cateAdminController