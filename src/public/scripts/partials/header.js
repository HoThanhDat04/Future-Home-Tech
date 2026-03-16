const menuItem = Array.from(document.querySelectorAll('.menu__item')).slice(-3)

const activeMenuItem = localStorage.getItem('activeMenuItem')
menuItem.forEach(item => {
    item.addEventListener('click', () => {
        localStorage.removeItem('activeMenuItem')
        localStorage.setItem('activeMenuItem', item.className)
    })

    if (item.className == activeMenuItem) {
        item.classList.add('active-menu-item')
        menuItem.forEach(ele => {
            if (ele != item)
                ele.classList.remove('active-menu-item')
        })
    }
})

// for menu__item localStorge
const url = location.href
if (url != 'http://localhost:3000/search/results?hotProduct=true' && url != 'http://127.0.0.1:3000/search/results?hotProduct=true'
    && url != 'http://localhost:3000/search/results?discount=true' && url != 'http://127.0.0.1:3000/search/results?discount=true'
    && url != 'http://localhost:3000/about-us' && url != 'http://127.0.0.1:3000/about-us') {
    if (activeMenuItem) {
        let activeItem = document.querySelector(`.${activeMenuItem.replaceAll(' ', '.')}`)
        activeItem.classList.remove('active-menu-item')
    }
}

//
 ============================
// Search Suggestions
// ============================
(function initSearchSuggestions() {
    const searchInput = document.querySelector('.header__search-input, input[name="searchKey"]');
    if (!searchInput) return;
    
    // Create suggestions dropdown
    let suggestionsDropdown = document.createElement('div');
    suggestionsDropdown.className = 'search-suggestions';
    suggestionsDropdown.style.cssText = `
        position: absolute;
        top: 100%;
        left: 0;
        right: 0;
        background: white;
        border: 1px solid #ddd;
        border-top: none;
        border-radius: 0 0 8px 8px;
        max-height: 300px;
        overflow-y: auto;
        display: none;
        z-index: 1000;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    `;
    
    // Position relative to search input
    const searchContainer = searchInput.parentElement;
    if (searchContainer) {
        searchContainer.style.position = 'relative';
        searchContainer.appendChild(suggestionsDropdown);
    }
    
    let debounceTimer;
    
    searchInput.addEventListener('input', function() {
        clearTimeout(debounceTimer);
        const keyword = this.value.trim();
        
        if (keyword.length < 2) {
            suggestionsDropdown.style.display = 'none';
            return;
        }
        
        debounceTimer = setTimeout(async () => {
            try {
                const response = await fetch(`/search/suggestions?q=${encodeURIComponent(keyword)}`);
                const data = await response.json();
                
                if (data.suggestions && data.suggestions.length > 0) {
                    suggestionsDropdown.innerHTML = data.suggestions.map(s => `
                        <div class="suggestion-item" style="padding: 10px 16px; cursor: pointer; border-bottom: 1px solid #eee;">
                            🔍 ${s}
                        </div>
                    `).join('');
                    suggestionsDropdown.style.display = 'block';
                    
                    // Add click handlers
                    suggestionsDropdown.querySelectorAll('.suggestion-item').forEach(item => {
                        item.addEventListener('click', function() {
                            searchInput.value = this.textContent.replace('🔍 ', '').trim();
                            suggestionsDropdown.style.display = 'none';
                            searchInput.form?.submit();
                        });
                        
                        item.addEventListener('mouseenter', function() {
                            this.style.background = '#f5f5f5';
                        });
                        item.addEventListener('mouseleave', function() {
                            this.style.background = 'white';
                        });
                    });
                } else {
                    suggestionsDropdown.style.display = 'none';
                }
            } catch (error) {
                console.error('Search suggestions error:', error);
            }
        }, 300);
    });
    
    // Hide suggestions when clicking outside
    document.addEventListener('click', function(e) {
        if (!searchContainer?.contains(e.target)) {
            suggestionsDropdown.style.display = 'none';
        }
    });
    
    // Hide on escape key
    searchInput.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            suggestionsDropdown.style.display = 'none';
        }
    });
})();


// ============================
// Language Switcher
// ============================
(function initLanguageSwitcher() {
    const langOptions = document.querySelectorAll('.lang-option');
    
    if (!langOptions.length) return;
    
    // Get current locale from cookie or default to 'vi'
    function getCurrentLocale() {
        const cookies = document.cookie.split(';');
        for (let cookie of cookies) {
            const [name, value] = cookie.trim().split('=');
            if (name === 'locale') {
                return value;
            }
        }
        return 'vi';
    }
    
    // Set locale cookie
    function setLocale(locale) {
        const expires = new Date();
        expires.setFullYear(expires.getFullYear() + 1);
        document.cookie = `locale=${locale};expires=${expires.toUTCString()};path=/`;
    }
    
    // Handle language option clicks
    langOptions.forEach(option => {
        option.addEventListener('click', function(e) {
            e.preventDefault();
            const lang = this.dataset.lang;
            
            if (lang && ['vi', 'en'].includes(lang)) {
                setLocale(lang);
                
                // Store preference in localStorage as backup
                localStorage.setItem('preferredLocale', lang);
                
                // Reload page with lang parameter to trigger server-side locale change
                const url = new URL(window.location.href);
                url.searchParams.set('lang', lang);
                window.location.href = url.toString();
            }
        });
    });
    
    // Highlight current locale
    const currentLocale = getCurrentLocale();
    langOptions.forEach(option => {
        if (option.dataset.lang === currentLocale) {
            option.classList.add('active');
        } else {
            option.classList.remove('active');
        }
    });
    
    // Update language display
    const langCurrent = document.querySelector('.lang-current');
    if (langCurrent) {
        const localeInfo = {
            'vi': { name: 'Tiếng Việt', flag: '🇻🇳' },
            'en': { name: 'English', flag: '🇺🇸' }
        };
        const info = localeInfo[currentLocale] || localeInfo['vi'];
        langCurrent.textContent = `${info.flag} ${info.name}`;
    }
})();

// ============================
// Translation Helper (Client-side)
// ============================
window.i18n = {
    translations: {},
    currentLocale: 'vi',
    
    // Load translations from server
    async loadTranslations(locale) {
        try {
            const response = await fetch(`/locales/${locale}.json`);
            if (response.ok) {
                this.translations = await response.json();
                this.currentLocale = locale;
                localStorage.setItem('translations', JSON.stringify(this.translations));
            }
        } catch (error) {
            console.error('Failed to load translations:', error);
            // Try to load from localStorage cache
            const cached = localStorage.getItem('translations');
            if (cached) {
                this.translations = JSON.parse(cached);
            }
        }
    },
    
    // Get translation by key (supports nested keys like 'common.home')
    t(key, params = {}) {
        const keys = key.split('.');
        let value = this.translations;
        
        for (const k of keys) {
            if (value && typeof value === 'object' && k in value) {
                value = value[k];
            } else {
                return key; // Return key if translation not found
            }
        }
        
        // Replace parameters
        if (typeof value === 'string') {
            return value.replace(/\{(\w+)\}/g, (match, param) => {
                return params[param] !== undefined ? params[param] : match;
            });
        }
        
        return value;
    },
    
    // Update all elements with data-i18n attribute
    updatePageTranslations() {
        document.querySelectorAll('[data-i18n]').forEach(element => {
            const key = element.dataset.i18n;
            const translation = this.t(key);
            if (translation !== key) {
                element.textContent = translation;
            }
        });
        
        // Update placeholders
        document.querySelectorAll('[data-i18n-placeholder]').forEach(element => {
            const key = element.dataset.i18nPlaceholder;
            const translation = this.t(key);
            if (translation !== key) {
                element.placeholder = translation;
            }
        });
    }
};

// Initialize translations on page load
document.addEventListener('DOMContentLoaded', async () => {
    const locale = document.cookie.split(';')
        .find(c => c.trim().startsWith('locale='))
        ?.split('=')[1] || 'vi';
    
    await window.i18n.loadTranslations(locale);
    window.i18n.updatePageTranslations();
});
