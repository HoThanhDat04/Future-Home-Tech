// Thêm "active" vào app-bar__element
const appbarEle = document.querySelectorAll('.app-bar__element')
appbarEle[2].classList.add('active')

const filterItems = document.querySelectorAll('.seacrh-result__filter-normal__content');

let selectedFilterItem = null;

filterItems.forEach(item => {
    item.addEventListener('click', () => {
        // Ẩn dropdown-content của thành phần trước đó (nếu có)
        if (selectedFilterItem) {
            const prevDropdownContent = selectedFilterItem.querySelector('.dropdown-content');
            prevDropdownContent.style.display = 'none';
        }

        // Đặt lại màu viền cho tất cả các thành phần
        filterItems.forEach(originalItem => {
            originalItem.style.borderColor = '';
            originalItem.style.color = '';
        });

        // Thiết lập màu viền xanh cho thành phần hiện tại
        item.style.borderColor = 'var(--primary-color-1)';
        item.style.color = 'var(--primary-color-1)';

        // Hiển thị dropdown-content liên quan
        const dropdownContent = item.querySelector('.dropdown-content');
        dropdownContent.style.display = 'flex';

        // Lưu trạng thái của thành phần hiện tại
        selectedFilterItem = item;
    });
});

// Sự kiện click ngoài để đặt lại màu viền của tất cả các thành phần và ẩn dropdown-content
document.body.addEventListener('click', function (event) {
    const target = event.target;

    // Kiểm tra xem có phải là thành phần seacrh-result__filter-normal__content không
    const isFilterItem = target.closest('.seacrh-result__filter-normal__content');

    if (!isFilterItem) {
        filterItems.forEach(originalItem => {
            originalItem.style.borderColor = '';
            originalItem.style.color = '';
            const dropdownContent = originalItem.querySelector('.dropdown-content');
            dropdownContent.style.display = 'none';
        });

        // Reset trạng thái của thành phần đang chọn
        selectedFilterItem = null;
    }
});

const brandItems = document.querySelectorAll('.seacrh-result__filter-brand__img');

brandItems.forEach(item => {
    // Sử dụng biến để theo dõi trạng thái của mỗi thành phần
    let isItemSelected = false;

    item.addEventListener('click', () => {
        // Nếu đã chọn, hủy chọn và đặt lại màu viền
        if (isItemSelected) {
            item.style.borderColor = '';
            isItemSelected = false;
        } else {
            // Nếu chưa chọn, đặt màu viền xanh và đánh dấu là đã chọn
            item.style.borderColor = 'var(--primary-color-1)';
            isItemSelected = true;
        }
    });
});


const sortItem = document.querySelector('.seacrh-result__sort');
let sortedFilterItem = null;

sortItem.addEventListener('click', () => {
    // Ẩn dropdown-content của thành phần trước đó (nếu có)
    if (sortedFilterItem) {
        const prevDropdownContent = sortedFilterItem.querySelector('.dropdown-content--sort');
        prevDropdownContent.style.display = 'none';
    }

    // Đặt lại màu viền cho tất cả các thành phần
    filterItems.forEach(originalItem => {
        originalItem.style.borderColor = '';
        originalItem.style.color = '';
    });

    // Thiết lập màu viền xanh cho thành phần hiện tại
    sortItem.style.borderColor = 'var(--primary-color-1)';
    sortItem.style.color = 'var(--primary-color-1)';

    // Hiển thị dropdown-content liên quan
    const dropdownContent = sortItem.querySelector('.dropdown-content--sort');
    dropdownContent.style.display = 'flex';

    // Lưu trạng thái của thành phần hiện tại
    sortedFilterItem = sortItem;
});

// Sự kiện click ngoài để đặt lại màu viền của tất cả các thành phần và ẩn dropdown-content
document.body.addEventListener('click', function (event) {
    const target = event.target;
    const isSortItem = target.closest('.seacrh-result__sort');
    if (!isSortItem) {
        sortItem.style.borderColor = '';
        sortItem.style.color = '';
        const dropdownContent = sortItem.querySelector('.dropdown-content--sort');
        dropdownContent.style.display = 'none';
        sortedFilterItem = null;
    }
});
//thành phần bộ lọc
const dropdownItems = document.querySelectorAll('.filter-label');
dropdownItems.forEach((btn) => {
    btn.onclick = function () {
        btn.classList.add('active');
    };
});


//sort-phone
const sortBtns = document.querySelectorAll('.seacrh-result__sort--disable');
let currentActiveBtn = sortBtns[0]; // Mặc định chọn phần tử đầu tiên

currentActiveBtn.classList.add('active'); // Thêm class active mặc định

sortBtns.forEach((btn) => {
    btn.onclick = function () {
        // Bỏ class 'active' khỏi phần tử hiện tại
        currentActiveBtn.classList.remove('active');

        // Thêm class 'active' vào phần tử được click
        btn.classList.add('active');

        // Gán phần tử hiện tại là phần tử mới được click
        currentActiveBtn = btn;
    };
});

//popup
const modalBtn = document.getElementById('btn-filter');
const modals = document.querySelectorAll('.filter-popup');
const cancelBtn = document.getElementById('btn-filter-cancel');

// Open the modal when the button is clicked
modalBtn.onclick = function () {
    modals.forEach((modal) => {
        modal.classList.add('show');
    });
};

// Close the modal when the cancel button is clicked
cancelBtn.onclick = function () {
    modals.forEach((modal) => {
        modal.classList.remove('show');
    });
};

// Close the modal when clicking anywhere on the window
window.onclick = function (e) {
    modals.forEach((modal) => {
        if (e.target === modal) {
            modal.classList.remove('show');
        }
    });
};


// =============================================
// Filter Functions
// =============================================

/**
 * Select brand and submit filter form
 * @param {number} brandId - The brand/supplier ID
 */
function selectBrand(brandId) {
    const brandInput = document.getElementById('brandIdInput');
    const currentBrandId = brandInput ? brandInput.value : '';
    
    // Toggle brand selection
    if (currentBrandId == brandId) {
        brandInput.value = '';
    } else {
        brandInput.value = brandId;
    }
    
    // Update visual state
    document.querySelectorAll('.seacrh-result__filter-brand__content').forEach(el => {
        el.classList.remove('active');
        if (el.dataset.brandId == brandInput.value) {
            el.classList.add('active');
        }
    });
    
    // Submit form
    document.getElementById('filterForm').submit();
}

/**
 * Clear price filter and submit
 */
function clearPriceFilter() {
    const priceRadios = document.querySelectorAll('input[name="priceRange"]');
    priceRadios.forEach(radio => {
        radio.checked = false;
    });
    document.getElementById('filterForm').submit();
}

/**
 * Clear all filters
 */
function clearAllFilters() {
    const form = document.getElementById('filterForm');
    
    // Clear price range
    const priceRadios = document.querySelectorAll('input[name="priceRange"]');
    priceRadios.forEach(radio => {
        radio.checked = false;
    });
    
    // Clear brand
    const brandInput = document.getElementById('brandIdInput');
    if (brandInput) {
        brandInput.value = '';
    }
    
    // Clear discount checkbox
    const discountCheckbox = document.getElementById('form-check-input__discount');
    if (discountCheckbox) {
        discountCheckbox.checked = false;
    }
    
    form.submit();
}

/**
 * Apply sort option
 * @param {string} sortValue - The sort value (hot, sale, price-z-to-a, price-a-to-z)
 */
function applySort(sortValue) {
    const url = new URL(window.location.href);
    url.searchParams.set('sort', sortValue);
    window.location.href = url.toString();
}

// Handle sort option selection
document.querySelectorAll('.sort-option').forEach(radio => {
    radio.addEventListener('change', function() {
        applySort(this.value);
    });
});

// Handle discount checkbox
const discountCheckbox = document.getElementById('form-check-input__discount');
if (discountCheckbox) {
    discountCheckbox.addEventListener('change', function() {
        const url = new URL(window.location.href);
        if (this.checked) {
            url.searchParams.set('discount', '1');
        } else {
            url.searchParams.delete('discount');
        }
        window.location.href = url.toString();
    });
}

// Handle discount checkbox for mobile
const discountCheckboxPhone = document.getElementById('form-check-input__discount-phone');
if (discountCheckboxPhone) {
    discountCheckboxPhone.addEventListener('change', function() {
        const url = new URL(window.location.href);
        if (this.checked) {
            url.searchParams.set('discount', '1');
        } else {
            url.searchParams.delete('discount');
        }
        window.location.href = url.toString();
    });
}

// Initialize discount checkbox state from URL
(function initDiscountCheckbox() {
    const url = new URL(window.location.href);
    const hasDiscount = url.searchParams.get('discount') === '1';
    
    if (discountCheckbox) {
        discountCheckbox.checked = hasDiscount;
    }
    if (discountCheckboxPhone) {
        discountCheckboxPhone.checked = hasDiscount;
    }
})();

// Initialize sort option from URL
(function initSortOption() {
    const url = new URL(window.location.href);
    const sortValue = url.searchParams.get('sort') || 'hot';
    
    const sortRadio = document.querySelector(`.sort-option[value="${sortValue}"]`);
    if (sortRadio) {
        sortRadio.checked = true;
    }
    
    // Update sort display text
    const sortLabels = {
        'hot': 'Nổi bật',
        'sale': 'Bán chạy',
        'price-z-to-a': 'Giá cao đến thấp',
        'price-a-to-z': 'Giá thấp đến cao'
    };
    
    const sortDisplay = document.querySelector('.seacrh-result__sort-content p');
    if (sortDisplay && sortLabels[sortValue]) {
        sortDisplay.textContent = sortLabels[sortValue];
    }
})();
