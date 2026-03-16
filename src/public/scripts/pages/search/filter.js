// ============================
// Product Filter JavaScript
// ============================

document.addEventListener('DOMContentLoaded', function() {
  // Get current URL params
  const urlParams = new URLSearchParams(window.location.search);
  
  // Price filter handling
  const priceFilters = document.querySelectorAll('input[name="priceRange"]');
  priceFilters.forEach(filter => {
    filter.addEventListener('change', function() {
      const [minPrice, maxPrice] = this.value.split('-');
      applyFilter('minPrice', minPrice);
      applyFilter('maxPrice', maxPrice === 'null' ? '' : maxPrice);
    });
  });
  
  // Brand filter handling
  const brandFilters = document.querySelectorAll('.brand-filter');
  brandFilters.forEach(filter => {
    filter.addEventListener('click', function() {
      const brandId = this.dataset.brandId;
      applyFilter('brandId', brandId);
    });
  });
  
  // Sort handling
  const sortOptions = document.querySelectorAll('input[name="sort"]');
  sortOptions.forEach(option => {
    option.addEventListener('change', function() {
      applyFilter('sortBy', this.value);
    });
  });
  
  // Clear filters
  const clearFilterBtns = document.querySelectorAll('.clear-filter');
  clearFilterBtns.forEach(btn => {
    btn.addEventListener('click', function(e) {
      e.preventDefault();
      clearAllFilters();
    });
  });
  
  // Discount checkbox
  const discountCheckbox = document.getElementById('form-check-input__discount');
  if (discountCheckbox) {
    discountCheckbox.addEventListener('change', function() {
      applyFilter('discount', this.checked ? 'true' : '');
    });
  }
});

function applyFilter(key, value) {
  const url = new URL(window.location.href);
  
  if (value) {
    url.searchParams.set(key, value);
  } else {
    url.searchParams.delete(key);
  }
  
  // Reset to page 1 when filter changes
  url.searchParams.set('page', '1');
  
  window.location.href = url.toString();
}

function clearAllFilters() {
  const url = new URL(window.location.href);
  const searchKey = url.searchParams.get('searchKey');
  const categoryId = url.searchParams.get('category_id');
  
  // Clear all params
  url.search = '';
  
  // Keep search key or category if present
  if (searchKey) url.searchParams.set('searchKey', searchKey);
  if (categoryId) url.searchParams.set('category_id', categoryId);
  
  window.location.href = url.toString();
}

// Search suggestions
const searchInput = document.querySelector('.search-input');
if (searchInput) {
  let debounceTimer;
  
  searchInput.addEventListener('input', function() {
    clearTimeout(debounceTimer);
    const query = this.value.trim();
    
    if (query.length < 2) {
      hideSuggestions();
      return;
    }
    
    debounceTimer = setTimeout(() => {
      fetchSuggestions(query);
    }, 300);
  });
}

async function fetchSuggestions(query) {
  try {
    const response = await fetch(`/search/suggestions?q=${encodeURIComponent(query)}`);
    const data = await response.json();
    showSuggestions(data.suggestions);
  } catch (error) {
    console.error('Error fetching suggestions:', error);
  }
}

function showSuggestions(suggestions) {
  let container = document.querySelector('.search-suggestions');
  if (!container) {
    container = document.createElement('div');
    container.className = 'search-suggestions';
    searchInput.parentNode.appendChild(container);
  }
  
  if (suggestions.length === 0) {
    hideSuggestions();
    return;
  }
  
  container.innerHTML = suggestions.map(s => 
    `<div class="suggestion-item" onclick="selectSuggestion('${s}')">${s}</div>`
  ).join('');
  container.style.display = 'block';
}

function hideSuggestions() {
  const container = document.querySelector('.search-suggestions');
  if (container) container.style.display = 'none';
}

function selectSuggestion(text) {
  searchInput.value = text;
  hideSuggestions();
  searchInput.form.submit();
}
