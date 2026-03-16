const { promisify } = require('util');
const index = require('../../models/customer/index.model');
const general = require('../../models/general.model');

const siteController = () => { };

// [GET] /
siteController.index = async (req, res) => {
    try {
        const header_user = await index.header_user(req);
        const header = await index.header(req);
        const outstandingProducts = await general.getOutstandingProducts(req);
        const newProducts = await general.getNewProducts(req);
        const discountProducts = await general.getDiscountProducts(req);
        const formatFunction = await general.formatFunction();
        const checkAuth = !!header_user;

        // ✅ bỏ ./ phía trước
        res.status(200).render('pages/site/index', {
            header,
            user: header_user,
            outstandingProducts,
            newProducts,
            discountProducts,
            formatFunction,
            checkAuth,
        });
    } catch (err) {
        console.error('❌ siteController.index error:', err);
        res.status(500).render('pages/site/404-error');
    }
};

// [GET] /about-us
siteController.aboutUs = async (req, res) => {
    try {
        const header_user = await index.header_user(req);
        const header = await index.header(req);
        const formatFunction = await general.formatFunction();
        const checkAuth = !!header_user;

        res.status(200).render('pages/site/about-us', {
            header,
            user: header_user,
            formatFunction,
            checkAuth,
        });
    } catch (err) {
        console.error('❌ siteController.aboutUs error:', err);
        res.status(500).render('pages/site/404-error');
    }
};

// [GET] /privacy-policy
siteController.privacyPolicy = async (req, res) => {
    try {
        const header_user = await index.header_user(req);
        const header = await index.header(req);
        const formatFunction = await general.formatFunction();
        const checkAuth = !!header_user;

        res.status(200).render('pages/site/privacy-policy', {
            header,
            user: header_user,
            formatFunction,
            checkAuth,
        });
    } catch (err) {
        console.error('❌ siteController.privacyPolicy error:', err);
        res.status(500).render('pages/site/404-error');
    }
};

// [GET] /category
siteController.category = async (req, res) => {
    try {
        const header_user = await index.header_user(req);
        const header = await index.header(req);
        const formatFunction = await general.formatFunction();
        const checkAuth = !!header_user;

        res.status(200).render('pages/site/category-mobile', {
            header,
            user: header_user,
            formatFunction,
            checkAuth,
        });
    } catch (err) {
        console.error('❌ siteController.category error:', err);
        res.status(500).render('pages/site/404-error');
    }
};

// [GET] /error
siteController.error = async (req, res) => {
    res.status(200).render('pages/site/404-error');
};

// [GET] /feature_development
siteController.development = async (req, res) => {
    res.status(503).render('pages/site/feature_development');
};

module.exports = siteController;
