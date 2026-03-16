const express = require('express');
const router = express.Router();

const searchController = require('../controllers/customer/searchController');
const authMiddleware = require('../middleware/authMiddleware');

router.get('/results', authMiddleware.getLoggedIn, searchController.results);
router.get('/suggestions', searchController.suggestions);
router.get('/:product_variant_id', authMiddleware.getLoggedIn, searchController.detail);

module.exports = router;
