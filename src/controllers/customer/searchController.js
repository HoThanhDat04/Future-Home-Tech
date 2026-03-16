const index = require('../../models/customer/index.model');
const product = require('../../models/customer/product.model');
const search = require('../../models/customer/search.model');
const general = require('../../models/general.model');

const searchController = {};

// =============================
// [GET] /search/results
// =============================
searchController.results = async (req, res) => {
  try {
    // 🟢 Lấy phần header và user
    const header = await index.header(req);
    const header_user = await index.header_user(req);
    const formatFunction = await general.formatFunction();

    // 🟢 Lấy danh sách sản phẩm theo category hoặc searchKey với bộ lọc
    const productListResults = req.query.category_id
      ? await search.findProductsByCateId(req)
      : await search.findProductsBySearchKey(req);

    // 🟢 Lấy danh sách thương hiệu và khoảng giá cho bộ lọc
    const brands = await search.getBrands();
    const priceRanges = search.getPriceRanges();

    // 🟢 Parse price range from query
    const priceRange = req.query.priceRange || '';
    const brandId = req.query.brandId || '';
    const categoryId = req.query.categoryId || req.query.category_id || '';

    // 🟢 Merge brands and filter info into productListResults
    productListResults.brands = brands;
    productListResults.priceRanges = priceRanges;
    productListResults.priceRange = priceRange;
    productListResults.brandId = brandId;
    productListResults.categoryId = categoryId;

    // 🟢 Render ra trang kết quả tìm kiếm
    res.status(200).render('./pages/search/results', {
      header: header,
      user: header_user,
      productListResults: productListResults,
      formatFunction: formatFunction,
      brands: brands,
      priceRanges: priceRanges,
      currentFilters: productListResults.filters || {}
    });
  } catch (error) {
    console.error('❌ searchController.results error:', error);
    res.redirect('/error');
  }
};

// =============================
// [GET] /search/suggestions
// =============================
searchController.suggestions = async (req, res) => {
  try {
    const keyword = req.query.q || '';
    const suggestions = await search.getSuggestions(keyword);
    res.json({ suggestions });
  } catch (error) {
    console.error('❌ searchController.suggestions error:', error);
    res.json({ suggestions: [] });
  }
};

// =============================
// [GET] /search/:product_variant_id
// =============================
searchController.detail = async (req, res) => {
  try {
    const { product_variant_id } = req.params;
    console.log("🟢 product_variant_id:", product_variant_id);

    // 🟢 Lấy header và user
    const header = await index.header(req);
    const header_user = await index.header_user(req);
    const formatFunction = await general.formatFunction();

    // 🟢 Lấy dữ liệu chi tiết sản phẩm
    const productInfo = await product.getProductInfo(product_variant_id);
    console.log("🟡 productInfo:", productInfo);

    if (!productInfo) return res.redirect('/error');

    const productImgs = await product.getProductImgs(product_variant_id);
    const variantProducts = await general.getProductVariants(product_variant_id);
    const productDetails = await product.getProductDetails(product_variant_id);
    const productFeedbacks = await product.getProductFeedbacks(product_variant_id);
    const feedbackStats = await product.getFeedbackStats(product_variant_id);
    const cateProducts = await general.getCateProducts(req, product_variant_id, 8);
    const notCateProducts = await general.getNotCateProducts(req, product_variant_id, 12);

    // 🟢 Render ra view chi tiết sản phẩm
    res.status(200).render('./pages/search/detail', {
      user: header_user,
      header: header,
      product_variant_id: product_variant_id,
      productInfo: productInfo,
      productImgs: productImgs,
      variantProducts: variantProducts,
      productDetails: productDetails,
      productFeedbacks: productFeedbacks,
      feedbackStats: feedbackStats,
      cateProducts: cateProducts,
      notCateProducts: notCateProducts,
      formatFunction: formatFunction,
    });
  } catch (err) {
    console.error('❌ searchController.detail error:', err);
    res.redirect('/error');
  }
};

module.exports = searchController;
