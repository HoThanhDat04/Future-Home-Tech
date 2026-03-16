/**
 * i18n Service - Internationalization Configuration
 * Supports Vietnamese (vi) and English (en) locales
 */

const i18n = require('i18n');
const path = require('path');

// Configure i18n
i18n.configure({
  // Supported locales
  locales: ['vi', 'en'],
  
  // Default locale
  defaultLocale: 'vi',
  
  // Fallback locale when translation is missing
  fallbacks: { 'en': 'vi' },
  
  // Directory containing locale JSON files
  directory: path.join(__dirname, '../locales'),
  
  // Auto reload locale files when changed
  autoReload: true,
  
  // Update locale files with new keys automatically (dev only)
  updateFiles: process.env.NODE_ENV !== 'production',
  
  // Sync locale files across all locales
  syncFiles: true,
  
  // Cookie name for storing locale preference
  cookie: 'locale',
  
  // Query parameter name for locale switching
  queryParameter: 'lang',
  
  // Object notation for nested translations
  objectNotation: true,
  
  // Log missing translations in development
  logWarnFn: function(msg) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn('⚠️ i18n:', msg);
    }
  },
  
  // Log debug info
  logDebugFn: function(msg) {
    if (process.env.NODE_ENV === 'development') {
      console.log('🌐 i18n:', msg);
    }
  },
  
  // Register helper functions globally
  register: global
});

/**
 * i18n Middleware for Express
 * Initializes i18n and sets locale based on cookie, query param, or header
 */
const i18nMiddleware = (req, res, next) => {
  // Initialize i18n for this request
  i18n.init(req, res);
  
  // Check for locale in query parameter
  if (req.query.lang && ['vi', 'en'].includes(req.query.lang)) {
    res.cookie('locale', req.query.lang, { maxAge: 365 * 24 * 60 * 60 * 1000 }); // 1 year
    req.setLocale(req.query.lang);
  }
  // Check for locale in cookie
  else if (req.cookies && req.cookies.locale && ['vi', 'en'].includes(req.cookies.locale)) {
    req.setLocale(req.cookies.locale);
  }
  // Check Accept-Language header
  else if (req.headers['accept-language']) {
    const acceptLang = req.headers['accept-language'].split(',')[0].split('-')[0];
    if (['vi', 'en'].includes(acceptLang)) {
      req.setLocale(acceptLang);
    }
  }
  
  // Make translation function available in templates
  res.locals.__ = res.__;
  res.locals.__n = res.__n;
  res.locals.currentLocale = req.getLocale();
  res.locals.locales = i18n.getLocales();
  
  next();
};

/**
 * Get translation for a key
 * @param {string} key - Translation key
 * @param {Object} params - Parameters for interpolation
 * @returns {string} Translated string
 */
const translate = (key, params = {}) => {
  return i18n.__(key, params);
};

/**
 * Get plural translation
 * @param {string} singular - Singular form key
 * @param {string} plural - Plural form key
 * @param {number} count - Count for pluralization
 * @returns {string} Translated string
 */
const translatePlural = (singular, plural, count) => {
  return i18n.__n(singular, plural, count);
};

/**
 * Get current locale
 * @returns {string} Current locale code
 */
const getCurrentLocale = () => {
  return i18n.getLocale();
};

/**
 * Set locale
 * @param {string} locale - Locale code (vi or en)
 */
const setLocale = (locale) => {
  if (['vi', 'en'].includes(locale)) {
    i18n.setLocale(locale);
  }
};

/**
 * Get all available locales
 * @returns {Array} Array of locale codes
 */
const getLocales = () => {
  return i18n.getLocales();
};

/**
 * Get locale display name
 * @param {string} locale - Locale code
 * @returns {Object} Locale info with name and flag
 */
const getLocaleInfo = (locale) => {
  const localeInfo = {
    'vi': { name: 'Tiếng Việt', flag: '🇻🇳', code: 'vi' },
    'en': { name: 'English', flag: '🇺🇸', code: 'en' }
  };
  return localeInfo[locale] || localeInfo['vi'];
};

module.exports = {
  i18n,
  i18nMiddleware,
  translate,
  translatePlural,
  getCurrentLocale,
  setLocale,
  getLocales,
  getLocaleInfo
};
