/**
 * ShopDoBaksa - Main App Logic
 * Loads products from data/products.json and renders the catalog
 */

(function () {
    'use strict';

    // --- Config ---
    var BATCH_SIZE = 20;

    // --- State ---
    var allProducts = [];
    var filteredProducts = [];
    var currentFilter = 'all';
    var searchQuery = new URLSearchParams(window.location.search).get('search') || '';
    var displayCount = BATCH_SIZE;
    var sortOrder = 'default';
    var loadFailed = false;

    // --- DOM Elements ---
    var productsGrid = document.getElementById('productsGrid');
    var searchInput = document.getElementById('searchInput');
    var filtersContainer = document.getElementById('filters');
    var statsProducts = document.getElementById('statsProducts');
    var statsCategories = document.getElementById('statsCategories');

    // --- Init ---
    async function init() {
        showSkeletons(8);
        await loadProducts();
        searchInput.value = searchQuery;
        applyFilters();
        updateStats();
        bindEvents();
        if (searchQuery) (document.getElementById('catalog') || productsGrid).scrollIntoView({ block: 'start' });
    }

    // --- Load Products ---
    async function loadProducts() {
        try {
            var cacheBuster = Math.floor(Date.now() / 300000);
            var response = await fetch('data/products.json?v=' + cacheBuster);
            if (!response.ok) throw new Error('Failed to load products');
            var data = await response.json();
            allProducts = data.products || data || [];
            filteredProducts = allProducts.slice();
        } catch (err) {
            loadFailed = true;
            console.warn('Products not loaded yet:', err.message);
            allProducts = [];
            filteredProducts = [];
        }
    }

    // --- Render Products ---
    function renderProducts() {
        var resultCount = document.getElementById('resultCount');
        if (resultCount) resultCount.textContent = filteredProducts.length.toLocaleString("uk-UA");
        if (filteredProducts.length === 0) {
            productsGrid.innerHTML = '<div class="empty-state"><div class="empty-state__icon">⌕</div><h3>' +
                (loadFailed ? 'Не вдалося завантажити товари' : 'Нічого не знайдено') + '</h3><p>' +
                (loadFailed ? 'Онови сторінку або спробуй пізніше.' : 'Спробуй інший запит або обери іншу категорію.') + '</p></div>';
            removeLoadMore();
            return;
        }

        var visible = filteredProducts.slice(0, displayCount);

        productsGrid.innerHTML = visible.map(function(product, index) {
            product = window.shopProductOffer.forDisplay(product, 'uk');
            var badgeHTML = product.badge
                ? '<span class="product-card__badge product-card__badge--' + product.badge + '">' + getBadgeText(product.badge) + '</span>'
                : '';

            var ratingStars = product.rating ? '★ ' + Number(product.rating).toFixed(1) : '—';
            var currencySymbol = product.currency === 'UAH' ? '\u20B4' : '$';
            var priceOld = product.price_old
                ? '<span class="product-card__price-old">' + currencySymbol + product.price_old.toFixed(2) + '</span>'
                : '';

            var imgFallback = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHdpZHRoPSczMDAnIGhlaWdodD0nMzAwJyB2aWV3Qm94PScwIDAgMzAwIDMwMCc+PHJlY3QgZmlsbD0nIzEyMTIxYScgd2lkdGg9JzMwMCcgaGVpZ2h0PSczMDAnLz48dGV4dCBmaWxsPScjNjA2MDcwJyBmb250LWZhbWlseT0nc2Fucy1zZXJpZicgZm9udC1zaXplPScxOCcgZm9udC13ZWlnaHQ9JzYwMCcgZG9taW5hbnQtYmFzZWxpbmU9J21pZGRsZScgdGV4dC1hbmNob3I9J21pZGRsZScgeD0nNTAlJyB5PSc1MCUnPtCX0L7QsdGA0LDQttC10L3QvdGPINC90LUg0LfQvdCw0LnQtNC10L3QvjwvdGV4dD48L3N2Zz4=';
            var imgErrorFallback = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHdpZHRoPSczMDAnIGhlaWdodD0nMzAwJyB2aWV3Qm94PScwIDAgMzAwIDMwMCc+PHJlY3QgZmlsbD0nIzEyMTIxYScgd2lkdGg9JzMwMCcgaGVpZ2h0PSczMDAnLz48dGV4dCBmaWxsPScjNjA2MDcwJyBmb250LWZhbWlseT0nc2Fucy1zZXJpZicgZm9udC1zaXplPScxOCcgZm9udC13ZWlnaHQ9JzYwMCcgZG9taW5hbnQtYmFzZWxpbmU9J21pZGRsZScgdGV4dC1hbmNob3I9J21pZGRsZScgeD0nNTAlJyB5PSc1MCUnPtCf0L7QvNC40LvQutCwPC90ZXh0Pjwvc3ZnPg==';

            var promoHTML = '';
            if (product.promo_text) {
                var promos = product.promo_text.split(',').map(function(s) { return s.trim(); }).filter(Boolean);
                if (promos.length) {
                    promoHTML = '<div class="product-card__promos">' + promos.map(function(p) {
                        return '<div class="product-card__promo" title="\u0421\u043A\u043E\u043F\u0456\u044E\u0432\u0430\u0442\u0438 \u043F\u0440\u043E\u043C\u043E\u043A\u043E\u0434" data-promo="' + escapeHtml(p) + '" onclick="event.preventDefault(); event.stopPropagation(); navigator.clipboard.writeText(this.dataset.promo); var orig = this.innerHTML; this.innerHTML = \'\u2705 \u0421\u043A\u043E\u043F\u0456\u0439\u043E\u0432\u0430\u043D\u043E!\'; setTimeout(function() { this.innerHTML = orig; }.bind(this), 2000);">\u2702\uFE0F ' + escapeHtml(p) + '</div>';
                    }).join('') + '</div>';
                }
            }

            return '<article class="product-card" style="animation-delay: ' + ((index % BATCH_SIZE) * 0.05) + 's" onclick="openProduct(\'' + product.id + '\')">' +
                '<div class="product-card__image-wrap">' +
                    badgeHTML +
                    '<img class="product-card__image" src="' + (product.image || imgFallback) + '" alt="' + escapeHtml(product.title) + '" loading="lazy" onerror="this.onerror=null;this.src=\'' + imgErrorFallback + '\'">' +
                '</div>' +
                '<div class="product-card__body">' +
                    '<h3 class="product-card__title">' + escapeHtml(product.title) + '</h3>' +
                    '<div class="product-card__meta">' +
                        '<div><span class="product-card__price">' + (product.priceLabel || currencySymbol + (product.price || 0).toFixed(2)) + '</span>' + priceOld + '</div>' +
                        '<span class="product-card__rating">' + ratingStars + '</span>' +
                    '</div>' +
                    (product.price_note ? '<div class="product-card__price-note">\uD83C\uDFF7\uFE0F ' + escapeHtml(product.price_note) + '</div>' : '') +
                    promoHTML +
                    '<div class="product-card__orders">' + (product.orders || 0) + ' \u0437\u0430\u043C\u043E\u0432\u043B\u0435\u043D\u044C</div>' +
                    '<a href="' + (product.affiliate_link || product.link || '#') + '" target="_blank" class="product-card__cta" onclick="event.stopPropagation()">\uD83D\uDED2 \u041A\u0443\u043F\u0438\u0442\u0438</a>' +
                '</div>' +
            '</article>';
        }).join('');

        renderLoadMore();
    }

    // --- Load More ---
    function renderLoadMore() {
        removeLoadMore();
        if (displayCount >= filteredProducts.length) return;

        var wrapper = document.createElement('div');
        wrapper.className = 'load-more';
        wrapper.id = 'loadMore';
        var shown = Math.min(displayCount, filteredProducts.length);
        wrapper.innerHTML = '<span class="load-more__counter">\u041F\u043E\u043A\u0430\u0437\u0430\u043D\u043E ' + shown + ' \u0437 ' + filteredProducts.length + '</span>' +
            '<button class="load-more__btn" onclick="window._loadMore()">\uD83D\uDCE6 \u041F\u043E\u043A\u0430\u0437\u0430\u0442\u0438 \u0449\u0435</button>';
        productsGrid.after(wrapper);
    }

    function removeLoadMore() {
        var el = document.getElementById('loadMore');
        if (el) el.remove();
    }

    window._loadMore = function () {
        displayCount += BATCH_SIZE;
        renderProducts();
    };

    // --- Skeletons ---
    function showSkeletons(count) {
        productsGrid.innerHTML = Array.from({ length: count }, function() {
            return '<div class="skeleton skeleton-card"></div>';
        }).join('');
    }

    // --- Filter ---
    function applyFilters() {
        filteredProducts = allProducts.filter(function(product) {
            var matchesFilter = currentFilter === 'all' || product.category === currentFilter || product.badge === currentFilter;
            var matchesSearch = !searchQuery ||
                product.title.toLowerCase().includes(searchQuery.toLowerCase());
            return matchesFilter && matchesSearch;
        });
        if (sortOrder === 'rating') filteredProducts.sort(function(a, b) { return (b.rating || 0) - (a.rating || 0); });
        if (sortOrder === 'price-asc' || sortOrder === 'price-desc') {
            filteredProducts.sort(function(a, b) { var currencyOrder = (a.currency || 'USD').localeCompare(b.currency || 'USD'); if (currencyOrder) return currencyOrder; return (comparablePrice(a) - comparablePrice(b)) * (sortOrder === 'price-asc' ? 1 : -1); });
        }
        displayCount = BATCH_SIZE;
        renderProducts();
    }

    // Group currencies before comparing prices; do not invent an exchange rate.
    function comparablePrice(product) { return Number(product.price) || 0; }

    // --- Stats ---
    function updateStats() {
        statsProducts.textContent = allProducts.length;
        var categories = new Set(allProducts.map(function(p) { return p.category; }).filter(Boolean));
        statsCategories.textContent = categories.size || '\u2014';
    }

    // --- Events ---
    function bindEvents() {
        var sortSelect = document.getElementById('sortSelect');
        if (sortSelect) sortSelect.addEventListener('change', function() { sortOrder = this.value; applyFilters(); });
        filtersContainer.querySelectorAll('.filter-btn').forEach(function(button) { button.setAttribute('aria-pressed', String(button.classList.contains('active'))); });
        var searchTimeout;
        searchInput.addEventListener('input', function(e) {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(function() {
                searchQuery = e.target.value.trim();
                applyFilters();
            }, 300);
        });

        filtersContainer.addEventListener('click', function(e) {
            var btn = e.target.closest('.filter-btn');
            if (!btn) return;
            filtersContainer.querySelectorAll('.filter-btn').forEach(function(b) { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
            btn.classList.add('active');
            btn.setAttribute('aria-pressed', 'true');
            currentFilter = btn.dataset.filter;
            applyFilters();
        });
    }

    // --- Helpers ---
    function getBadgeText(badge) {
        var badges = { 'hot': '\uD83D\uDD25 \u0425\u0456\u0442', 'new': '\uD83C\uDD95 \u041D\u043E\u0432\u0435' };
        return badges[badge] || badge;
    }

    function escapeHtml(str) {
        var div = document.createElement('div');
        div.textContent = str || '';
        return div.innerHTML;
    }

    // --- Global: open product page ---
    window.openProduct = function (id) {
        window.location.href = 'product.html?id=' + id;
    };

    // --- Start ---
    document.addEventListener('DOMContentLoaded', function () {
        init();
        window.shopProductOffer.watchEnd(applyFilters);
    });
})();
