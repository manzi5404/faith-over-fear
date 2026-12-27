const API_BASE_URL = window.API_BASE_URL || '';
const LOGIN_PATH = document.body?.dataset?.loginPath || '/login.html';

const shopLogic = () => ({
    products: [],
    drops: [],
    loadError: '',
    loading: false,
    activeDrop: null,
    selectedDrop: null,
    storeSettings: {
        purchasingDisabled: false,
        isRestocking: false
    },
    filters: { category: [], minPrice: 0, maxPrice: 300000 },
    sortBy: "newest",
    selectedProduct: null,
    activeProduct: null,
    scrolled: false,
    showMomoModal: false,
    modalQuantity: 1,
    modalSize: "M",
    modalColor: null,
    reservationModalOpen: false,
    reservationData: {
        fullName: '',
        email: '',
        phone: '',
        size: 'M',
        color: '',
        quantity: 1
    },
    senderPhone: "",
    senderName: "",
    senderEmail: "",
    copyFeedback: "",
    paymentModalOpen: false,
    configLoading: true,
    backendOnline: null,
    storeConfig: {
        store_mode: 'live',
        announcement: '',
        reservation_enabled: false
    },
    cartItems: [],
    cartLoading: true,
    productFetches: {},

    contactName: '',
    contactEmail: '',
    contactPhone: '',
    contactSubject: '',
    contactMessage: '',

    async submitContact() {
        try {
            const res = await this.timedFetch(`${API_BASE_URL}/api/contact`, {
                headers: { 'Content-Type': 'application/json' },
                method: 'POST',
                body: JSON.stringify({
                    name: this.contactName,
                    email: this.contactEmail,
                    phone: this.contactPhone,
                    subject: this.contactSubject,
                    message: this.contactMessage
                })
            }, 8000);
            const data = await res.json();
            if (data.success) {
                this.contactName = '';
                this.contactEmail = '';
                this.contactPhone = '';
                this.contactSubject = '';
                this.contactMessage = '';
            window.dispatchEvent(new CustomEvent('notify', { detail: { message: 'Message sent successfully!', type: 'success' } }));
            // Debug: make sure the correct endpoint is hit
            console.log('[Contact Debug] POST /api/contact payload ok');
            } else {
                window.dispatchEvent(new CustomEvent('notify', { detail: { message: data.error || 'Failed to send message', type: 'error' } }));
            }
        } catch (err) {
            window.dispatchEvent(new CustomEvent('notify', { detail: { message: 'Failed to send message', type: 'error' } }));
        }
    },

    selectDrop(drop) {
        this.selectedDrop = drop;
        window.scrollTo({ top: 0, behavior: 'smooth' });
        if (drop && drop.products) {
            drop.products.forEach(p => this.preloadProduct(p.id));
        }
        this.$nextTick(() => {
            this.animateProductReveal();
        });
    },

    clearSelection() {
        this.selectedDrop = null;
    },

    get selectedDropProducts() {
        if (!this.selectedDrop) return [];
        return this.selectedDrop.products || [];
    },

    animateProductReveal() {
        const g = window.gsap;
        if (!g) return;
        const cards = document.querySelectorAll('.fof-product-card');
        if (!cards.length) return;
        g.fromTo(cards,
            { scale: 0, opacity: 0, y: 80, rotation: -15, transformOrigin: 'center bottom' },
            {
                scale: 1,
                opacity: 1,
                y: 0,
                rotation: 0,
                duration: 0.8,
                stagger: 0.12,
                ease: 'elastic.out(1, 0.7)'
            }
        );
    },

    preloadDropImages(drop) {
        if (!drop || !drop.products) return;
        drop.products.forEach(p => {
            const imgs = this.extractProductImages(p);
            imgs.forEach(src => {
                if (src && src !== '/placeholder.jpg') {
                    const img = new Image();
                    img.src = src;
                }
            });
        });
    },

    getSessionId() {
        let sessionId = localStorage.getItem('fof_session_id');
        if (!sessionId) {
            sessionId = 'sess_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
            localStorage.setItem('fof_session_id', sessionId);
        }
        return sessionId;
    },

    normalizeStoreMode(mode) {
        const normalized = String(mode || '').trim().toLowerCase();
        if (['live', 'reserve', 'closed'].includes(normalized)) return normalized;
        return 'closed';
    },

    applyStoreConfig(rawConfig = {}) {
        const normalizedMode = this.normalizeStoreMode(
            rawConfig.store_mode || rawConfig.mode || (rawConfig.reservation_enabled ? 'reserve' : '')
        );
        this.storeConfig = {
            ...rawConfig,
            store_mode: normalizedMode,
            reservation_enabled: rawConfig.reservation_enabled === true || normalizedMode === 'reserve'
        };
    },

    // Disable waitlist/reservation mode on product page.
    // Users should always see Add to Cart / Pay with MoMo.
    siteGate: {
        status: 'live',
        images: [],
        email: ''
    },

    isReservationMode() { return false; },
    isLiveMode() { return this.siteGate.status === 'live'; },
    isClosedMode() { return this.siteGate.status === 'closed'; },


    resolveImage(product) {
        if (!product) return '/placeholder.jpg';
        const imgs = this.extractProductImages(product);
        return (imgs && imgs.length > 0) ? imgs[0] : '/placeholder.jpg';
    },

    extractProductImages(product) {
        if (!product) return [];
        const imgs = [];
        if (typeof product.image === 'string') {
            if (product.image.startsWith('[')) {
                try { imgs.push(...JSON.parse(product.image)); } catch { imgs.push(product.image); }
            } else if (product.image.startsWith('http') || product.image.startsWith('/')) {
                imgs.push(product.image);
            }
        }
        if (Array.isArray(product.images)) imgs.push(...product.images.filter(Boolean));
        if (Array.isArray(product.image_urls)) imgs.push(...product.image_urls.filter(Boolean));
        if (Array.isArray(product.gallery)) imgs.push(...product.gallery.filter(Boolean));
        if (Array.isArray(product.photos)) imgs.push(...product.photos.filter(Boolean));
        if (product.cloudinary_url) imgs.push(product.cloudinary_url);
        const variants = product.product_variants || product.variants || [];
        variants.forEach(v => {
            if (v.image && (v.image.startsWith('http') || v.image.startsWith('/'))) imgs.push(v.image);
            if (v.image_url && (v.image_url.startsWith('http') || v.image_url.startsWith('/'))) imgs.push(v.image_url);
            if (v.cloudinary_url) imgs.push(v.cloudinary_url);
        });
        return [...new Set(imgs)];
    },

    resolveDropImage(drop) {
        if (!drop) return '/placeholder.jpg';
        if (drop.image_url && (drop.image_url.startsWith('http') || drop.image_url.startsWith('/'))) return drop.image_url;
        if (drop.cloudinary_url) return drop.cloudinary_url;
        if (drop.products && drop.products.length > 0) {
            const imgs = this.extractProductImages(drop.products[0]);
            if (imgs.length > 0) return imgs[0];
        }
        return '/placeholder.jpg';
    },

    async init() {
        this.initCart();

        this.loading = true;
        this.configLoading = true;

        // Backend reachability check — if offline, skip settings fetch and use cached data.
        this.backendOnline = await window.apiIsReachable(API_BASE_URL);

        // Site closed/live gate (blocks entire page when closed)
        if (this.backendOnline) {
            try {
                const settingsRes = await fetch(`${API_BASE_URL}/api/settings`, {
                    signal: AbortSignal.timeout(5000),
                });
                const settingsData = await settingsRes.json();
                const settings = settingsData?.settings || {};

                this.siteGate.status = String(settings.siteStatus || 'live').toLowerCase();

                let imgs = settings.siteClosedImages;
                if (typeof imgs === 'string') {
                    const t = imgs.trim();
                    if (t.startsWith('[')) {
                        try { imgs = JSON.parse(t); } catch { imgs = []; }
                    } else {
                        imgs = t.split(',').map(s => s.trim()).filter(Boolean);
                    }
                }
                this.siteGate.images = Array.isArray(imgs) ? imgs : [];

                this.renderSiteGate();
                if (this.isClosedMode()) return;

            } catch (e) {
                console.warn('[SITE_GATE] settings fetch failed, defaulting to live', e);
                this.backendOnline = false;
            }
        } else {
            window.dispatchEvent(new CustomEvent('notify', {
                detail: { message: 'Backend unreachable — showing cached content.', type: 'warning' }
            }));
        }
        this.configLoading = false;

        try {
            const urlParams = new URLSearchParams(window.location.search);
            const productId = urlParams.get('id');
            const pathname = window.location.pathname.replace(/\/$/, '') || '/';
            if (productId) {
                const cached = this.getCachedProduct(productId);
                if (cached) {
                    this.loadProductFromCache(cached);
                } else if (this.backendOnline) {
                    await this.fetchProductById(productId);
                }
} else if (['/shop', '/archive', '/lookbook'].includes(pathname.replace(/\.html$/, ''))) {                await this.fetchDropAndProducts();
            }
        } catch (error) {
            console.error("Initialization failed:", error);
        } finally {
            this.loading = false;
            this.configLoading = false;
            this.renderSiteGate();
        }

        window.addEventListener('cart-updated', () => this.initCart());
    },

    timedFetch(url, options = {}, ms = 8000) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), ms);
        return fetch(url, { ...options, signal: controller.signal })
            .finally(() => clearTimeout(timer));
    },

    renderSiteGate() {
        if (!this.isClosedMode()) {
            const existing = document.getElementById('site-gate-root');
            if (existing) existing.remove();
            return;
        }
        if (window.location.pathname !== '/closed.html') {
            window.location.href = '/closed.html';
        }
    },

    getCachedProduct(productId) {
        try {
            const cached = localStorage.getItem('fof_product_cache');
            if (cached) {
                const products = JSON.parse(cached);
                const now = Date.now();
                const filtered = products.filter(p => now - (p._cachedAt || 0) < 3600000);
                if (filtered.length > 0) {
                    localStorage.setItem('fof_product_cache', JSON.stringify(filtered));
                    return filtered.find(p => p.id == productId);
                }
            }
        } catch (e) {
            console.error('Cache read failed:', e);
        }
        return null;
    },

    cacheProducts(products) {
        try {
            const cached = products.map(p => ({ ...p, _cachedAt: Date.now() }));
            localStorage.setItem('fof_product_cache', JSON.stringify(cached));
        } catch (e) {
            console.error('Cache write failed:', e);
        }
    },

    loadProductFromCache(product) {
        this.selectedProduct = product;
        this.activeProduct = product;
        this.selectedSize = product.sizes && product.sizes.length > 0 ? product.sizes[0] : "M";
        const variants = product.product_variants || product.variants || [];
        this.selectedColor = product.colors && product.colors.length > 0 ? product.colors[0] : (variants.length > 0 ? variants[0].color : "");

    },

    preloadProduct(productId) {
        if (!productId) return;
        const cached = this.getCachedProduct(productId);
        if (cached) return;
        fetch(`${API_BASE_URL}/api/products/id/${productId}`)
            .then(res => res.json())
            .then(data => {
                if (data.success && data.product) {
                    const p = data.product;
                    const variants = p.product_variants || [];
                    const variantColors = [...new Set(variants.map(v => v.color).filter(Boolean))];
                    const variantSizes = [...new Set(variants.map(v => v.size).filter(Boolean))];
                    const product = {
                        ...p,
                        dropName: p.dropName || p.drop?.title || '',
                        dropType: p.dropType || p.drop?.type || 'new-drop',
                        showDetails: false,
                        uiQuantity: 1,
                        uiSize: p.sizes && p.sizes.length > 0 ? p.sizes[0] : "M",
                        images: this.extractProductImages(p),
                        status: p.status || "live",
                        colors: variantColors.length > 0 ? variantColors : (Array.isArray(p.colors) ? p.colors : []),
                        sizes: variantSizes.length > 0 ? variantSizes : (Array.isArray(p.sizes) ? p.sizes : [])
                    };
                    this.cacheProducts([product]);
                }
            })
            .catch(err => console.error('Preload failed:', err));
    },

    async fetchDropAndProducts() {
        this.loadError = '';
        if (!this.backendOnline) {
            // Use cached products when backend is offline.
            const cached = JSON.parse(localStorage.getItem('fof_product_cache') || '[]');
            if (cached.length > 0) {
                this.products = cached;
                this.drops = [{ title: 'Cached Drops', products: cached, type: 'new-drop', status: 'live' }];
                this.activeDrop = cached.length > 0 ? cached[0] : null;
                this.loadError = 'Backend unreachable — showing cached products.';
            } else {
                this.loadError = 'Backend unreachable — no products available right now. Please try again later.';
            }
            return;
        }
        try {
            const isLookbook = document.body && document.body.dataset.page === 'lookbook';
            const typeFilter = isLookbook ? 'recent-drop' : 'new-drop';
            const res = await this.timedFetch(`${API_BASE_URL}/api/drops?includeProducts=true&type=${typeFilter}`, {}, 8000);
            if (!res.ok) throw new Error(`Drop request failed (${res.status})`);
            const data = await res.json();
            if (!data.success || !Array.isArray(data.drops)) throw new Error(data.error || 'Drops could not be loaded');
            {
                this.drops = data.drops.map(drop => {
                    const mappedProducts = (drop.products || []).map(p => {
                        const variants = p.product_variants || [];
                        const variantColors = [...new Set(variants.map(v => v.color).filter(Boolean))];
                        const variantSizes = [...new Set(variants.map(v => v.size).filter(Boolean))];
                        return {
                            ...p,
                            dropName: drop.title || drop.name || '',
                            dropType: drop.type || 'new-drop',
                            dropSlug: drop.slug || '',
                            showDetails: false,
                            uiQuantity: 1,
                            uiSize: p.sizes && p.sizes.length > 0 ? p.sizes[0] : "M",
                        images: this.extractProductImages(p),
                            status: drop.status || "live",
                            colors: variantColors.length > 0 ? variantColors : (Array.isArray(p.colors) ? p.colors : []),
                            sizes: variantSizes.length > 0 ? variantSizes : (Array.isArray(p.sizes) ? p.sizes : [])
                        };
                    });
                    return {
                        ...drop,
                        products: mappedProducts,
                        image: this.resolveDropImage(drop)
                    };
                });

                const activeNewDrop = this.drops.find(d => d.type === 'new-drop' && d.status === 'live') || this.drops[0];
                this.activeDrop = activeNewDrop || null;

                let allProducts = [];
                this.drops.forEach(drop => {
                    if (drop.products && Array.isArray(drop.products)) {
                        drop.products.forEach(p => {
                            allProducts.push(p);
                        });
                    }
                });
                this.products = allProducts;
                this.cacheProducts(allProducts);
                if (document.body && document.body.dataset.page === 'lookbook' && window.location.hash) {
                    const requestedSlug = decodeURIComponent(window.location.hash.slice(1));
                    const requestedDrop = this.drops.find(drop => String(drop.slug || '') === requestedSlug);
                    if (requestedDrop) this.selectDrop(requestedDrop);
                }
            }
        } catch (err) {
            console.error("Failed to fetch drops and products:", err);
            this.loadError = err.message || 'Drops could not be loaded. Please try again.';
            this.activeDrop = null;
            this.products = [];
            this.drops = [];
        }
    },

    async fetchProductById(productId) {
        if (this.productFetches[productId]) return this.productFetches[productId];
        if (!this.backendOnline) {
            const cached = this.getCachedProduct(productId);
            if (cached) {
                this.selectedProduct = cached;
                this.activeProduct = cached;
                this.selectedSize = cached.sizes && cached.sizes.length > 0 ? cached.sizes[0] : "M";
                const variants = cached.product_variants || cached.variants || [];
                this.selectedColor = cached.colors && cached.colors.length > 0 ? cached.colors[0] : (variants.length > 0 ? variants[0].color : "");
                return cached;
            }
            return null;
        }
        const request = (async () => {
            try {
                const res = await this.timedFetch(`${API_BASE_URL}/api/products/id/${productId}`, {}, 8000);
                const data = await res.json();
                if (data.success && data.product) {
                    const p = data.product;
                    const variants = p.product_variants || [];
                    const variantColors = [...new Set(variants.map(v => v.color).filter(Boolean))];
                    const variantSizes = [...new Set(variants.map(v => v.size).filter(Boolean))];
                    const product = {
                        ...p,
                        dropName: p.dropName || p.drop?.title || '',
                        dropType: p.dropType || p.drop?.type || 'new-drop',
                        showDetails: false,
                        uiQuantity: 1,
                        uiSize: p.sizes && p.sizes.length > 0 ? p.sizes[0] : 'M',
                        images: this.extractProductImages(p),
                        status: p.status || 'live',
                        colors: variantColors.length > 0 ? variantColors : (Array.isArray(p.colors) ? p.colors : []),
                        sizes: variantSizes.length > 0 ? variantSizes : (Array.isArray(p.sizes) ? p.sizes : [])
                    };
                    this.products = [product];
                    this.cacheProducts([product]);
                    return product;
                }
            } catch (err) {
                console.error('Failed to fetch product:', err);
            }
            return null;
        })();
        this.productFetches[productId] = request;
        try {
            return await request;
        } finally {
            delete this.productFetches[productId];
        }
    },

    resolveDropImage(drop) {
        if (!drop) return '/placeholder.jpg';
        if (drop.image_url && (drop.image_url.startsWith('http') || drop.image_url.startsWith('/'))) return drop.image_url;
        if (drop.cloudinary_url) return drop.cloudinary_url;
        if (drop.products && drop.products.length > 0) {
            const imgs = this.extractProductImages(drop.products[0]);
            if (imgs.length > 0) return imgs[0];
        }
        return '/placeholder.jpg';
    },

    sizesOf(product) {
        if (!product) return [];
        const variants = product.product_variants || product.variants || [];
        const sizes = [...new Set(variants.map(v => v.size).filter(Boolean))];
        if (sizes.length === 0 && Array.isArray(product.sizes)) return product.sizes;
        return sizes;
    },

    colorsOf(product) {
        if (!product) return [];
        const variants = product.product_variants || product.variants || [];
        const colors = [...new Set(variants.map(v => v.color).filter(Boolean))];
        if (colors.length === 0 && Array.isArray(product.colors)) return product.colors;
        return colors;
    },

    variantBySizeColor(product, size, color) {
        const variants = product.product_variants || product.variants || [];
        const match = variants.find(v =>
            v.size === size && (color ? v.color === color : true)
        );
        return match || variants[0] || null;
    },

    get filteredProducts() {
        return this.products.filter(r => {
            const t = this.filters.category.length === 0 || this.filters.category.includes(r.category);
            const price = Number(r.price || r.base_price || 0);
            const e = price >= this.filters.minPrice && price <= this.filters.maxPrice;
            return t && e;
        }).sort((r, t) => this.sortBy === "price-asc" ? Number(r.price || r.base_price || 0) - Number(t.price || t.base_price || 0) : this.sortBy === "price-desc" ? Number(t.price || t.base_price || 0) - Number(r.price || r.base_price || 0) : t.id > r.id ? 1 : -1);
    },

    get newDrops() { return this.products.filter(r => r.dropType === "new-drop"); },
    get recentDrops() { return this.products.filter(r => r.dropType === "recent-drop"); },
    get recentDropObjects() { return (this.drops || []).filter(d => d.type === "recent-drop"); },

    priceOf(product) {
        return Number(product?.price || product?.base_price || 0);
    },

    get totalPrice() {
        if (!this.selectedProduct) return "0.00";
        return (this.priceOf(this.selectedProduct, this.modalSize, this.modalColor) * parseInt(this.modalQuantity)).toFixed(2);
    },

    get momoQuickPayAmount() {
        if (!this.activeProduct) return "0.00";
        return (this.priceOf(this.activeProduct, this.modalSize, this.modalColor) * parseInt(this.modalQuantity || 1)).toFixed(2);
    },

    toggleCategory(r) {
        this.filters.category.includes(r)
            ? this.filters.category = this.filters.category.filter(t => t !== r)
            : this.filters.category.push(r);
    },

    initPayment(product, qty = 1, size = "M", color = null) {
        if (this.storeSettings.purchasingDisabled) {
            window.dispatchEvent(new CustomEvent("notify", { detail: { message: "Purchasing is currently disabled.", type: "error" } }));
            return;
        }
        this.selectedProduct = product;
        this.modalQuantity = product ? (parseInt(qty) || 1) : 0;
        this.modalSize = product ? (size || product.uiSize || "M") : "";
        this.modalColor = color || (product && this.colorsOf(product)[0]) || null;
        this.paymentModalOpen = true;
    },

    initCart() {
        let savedItems = [];
        try { savedItems = JSON.parse(localStorage.getItem("fof_cart") || '[]'); } catch (error) { console.warn('Stored cart could not be read; starting empty.', error); }
        this.cartItems = savedItems.map(item => {
            const price = Number(item.basePrice || item.base_price || item.price || 0);
            return { ...item, basePrice: price, price, totalPrice: price * Number(item.quantity || 1) };
        });
        this.cartLoading = false;
    },
    async withDiscount(product) {
        const res = await fetch(`${API_BASE_URL}/api/discounts/${product.id}`);
        const data = await res.json();
        if (!res.ok || !data.success) throw new Error('Discount unavailable');
        return { ...product, price: data.price, original_price: data.originalPrice, discountPercent: data.percent };
    },

    async refreshCartDiscounts() {
        for (const item of this.cartItems) {
            try {
                const fresh = await this.withDiscount(item);
                item.price = item.basePrice = fresh.price;
                item.original_price = fresh.original_price;
                item.totalPrice = fresh.price * item.quantity;
            } catch (error) {
                console.warn(error);
            }
        }
        localStorage.setItem('fof_cart', JSON.stringify(this.cartItems));
    },
   async openMomoQuickPay(product, qty = 1, size = "M", color = null) {
        if (this.storeSettings.purchasingDisabled) {
            window.dispatchEvent(new CustomEvent("notify", { detail: { message: "Purchasing is currently disabled.", type: "error" } }));
            return;
        }
                try {
            if (product) product = await this.withDiscount(product);
        } catch (error) {
            window.dispatchEvent(new CustomEvent('notify', { detail: { message: 'Could not load your discount. Please try again.', type: 'error' } }));
            return;
        }
        this.activeProduct = product;
        this.selectedProduct = product;
        this.modalQuantity = product ? (parseInt(qty) || 1) : 1;
        this.modalSize = product ? (size || product.uiSize || "M") : "M";
        this.modalColor = color || (product && this.colorsOf(product)[0]) || null;
        this.showMomoModal = true;
    },

    closeMomoQuickPay() {
        this.showMomoModal = false;
        this.activeProduct = null;
    },

    isValidMomoPhone(phone) {
        if (!phone) return false;
        const normalizedPhone = String(phone).replace(/[\s\-]/g, "");
        return /^07(?:2|3|8|9)\d{7}$/.test(normalizedPhone);
    },

    get cartTotalRaw() {
        return this.cartItems.reduce((acc, item) => acc + (parseFloat(item.price) * parseInt(item.quantity)), 0);
    },
    get grandTotal() { return this.cartTotalRaw.toFixed(2); },

    persistCart() {
        localStorage.setItem("fof_cart", JSON.stringify(this.cartItems));
        window.dispatchEvent(new CustomEvent("cart-updated"));
    },

    updateQuantity(index, delta) {
        if (this.cartItems[index]) {
            const newQty = this.cartItems[index].quantity + delta;
            if (newQty > 0) {
                this.cartItems[index].quantity = newQty;
                this.cartItems[index].totalPrice = this.cartItems[index].price * newQty;
                this.persistCart();
            } else if (newQty === 0) {
                this.removeFromCart(index);
            }
        }
    },

    updateSize(index, newSize) {
        if (this.cartItems[index]) {
            this.cartItems[index].selectedSize = newSize;
            this.persistCart();
            window.dispatchEvent(new CustomEvent("notify", { detail: { message: `Size updated to ${newSize}`, type: "success" } }));
        }
    },

    removeFromCart(index) {
        if (this.cartItems[index]) {
            this.cartItems.splice(index, 1);
            this.persistCart();
            window.dispatchEvent(new CustomEvent("notify", { detail: { message: "Item removed from cart", type: "success" } }));
        }
    },

    async verifyPayment() {
        if (this.loading) return;
        if (!this.senderName || !this.senderPhone) {
            window.dispatchEvent(new CustomEvent("notify", { detail: { message: "Please fill in your name and phone.", type: "error" } }));
            return;
        }

        if (!this.isValidMomoPhone(this.senderPhone)) {
            window.dispatchEvent(new CustomEvent("notify", { detail: { message: "Use a valid MoMo number with a supported 07 prefix.", type: "error" } }));
            return;
        }

        const checkoutProduct = this.activeProduct || this.selectedProduct;
        const isCartCheckout = !checkoutProduct;
        const total = isCartCheckout ? this.grandTotal : this.totalPrice;

        this.loading = true;

        const token = localStorage.getItem('fof_token');
        const sessionId = this.getSessionId();

        let orderItems;
        let itemsList;

        if (isCartCheckout) {
            orderItems = this.cartItems.map(item => ({
                variantId: item.variantId,
                quantity: item.quantity
            }));
            itemsList = this.cartItems.map(item => {
                const colorStr = item.selectedColor ? ` / ${item.selectedColor}` : '';
                return `- ${item.name}${colorStr} (${item.selectedSize}) x${item.quantity} [${(parseFloat(item.price) * item.quantity).toLocaleString()} FRW]`;
            }).join("\n");
        } else {
            const variant = this.variantBySizeColor(checkoutProduct, this.modalSize, this.modalColor);
            const variantId = variant ? variant.id : null;

            // Hard-fail early: backend expects non-null variantId (UUID)
            if (!variantId) {
                window.dispatchEvent(new CustomEvent('notify', {
                    detail: { message: 'Select a valid size/color before paying.', type: 'error' }
                }));
                this.loading = false;
                return;
            }

            orderItems = [{ variantId, quantity: parseInt(this.modalQuantity) }];
            const colorStr = this.modalColor ? ` / ${this.modalColor}` : '';
            itemsList = `- ${checkoutProduct.name}${colorStr} (${this.modalSize}) x${this.modalQuantity} [${this.totalPrice} FRW]`;
        }

        // Open the tab during the user gesture; browsers otherwise block the
        // WhatsApp tab after the asynchronous order request completes.
        const whatsappTab = window.open('about:blank', '_blank');
        const sendWhatsApp = message => {
            const url = `https://wa.me/250781718450?text=${encodeURIComponent(message)}`;
            if (whatsappTab && !whatsappTab.closed) whatsappTab.location.href = url;
            else window.location.assign(url);
        };
        let createdOrderIds = [];
        let orderTimeout;

            try {
            const orderController = new AbortController();
            orderTimeout = window.setTimeout(() => orderController.abort(), 12000);
            const response = await this.timedFetch(`${API_BASE_URL}/api/orders`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': token ? `Bearer ${token}` : '',
                    'X-Session-Id': sessionId
                },
                body: JSON.stringify({
                    items: orderItems,
                    payment_method: 'momo',
                    customer_name: this.senderName,
                    customer_email: this.senderEmail || null,
                    customer_phone: this.senderPhone
                })
            }, 12000);
            
            let result;
            const contentType = response.headers.get('content-type');
            if (contentType && contentType.includes('application/json')) {
                result = await response.json();
            } else {
                const text = await response.text();
                throw new Error(`Server error (${response.status}): ${text || 'Unknown error'}`);
            }
            
            if (!response.ok) {
                throw new Error(result?.error || result?.message || `HTTP ${response.status}: ${response.statusText}`);
            }
            
            if (result.success && result.order) {
                createdOrderIds.push(result.order.id);
            } else if (!result.success) {
                throw new Error(result.error || result.message || "Failed to create order");
            }

            const orderIdStr = createdOrderIds.length > 0 ? createdOrderIds.join(', ') : 'N/A';
            const message = `F>F PAYMENT VERIFICATION\n----------------------------\nOrder ID: ${orderIdStr}\nCustomer: ${this.senderName}\nPhone: ${this.senderPhone}\n\nItems:\n${itemsList}\n\nTOTAL: ${total} FRW\n----------------------------\nI have already sent the payment. Please verify this order.`;

            sendWhatsApp(message);

            if (isCartCheckout) {
                this.cartItems = [];
                this.persistCart();
            }
            setTimeout(() => {
                this.paymentModalOpen = false;
                this.showMomoModal = false;
                this.activeProduct = null;
            }, 500);
            window.dispatchEvent(new CustomEvent("notify", { 
                detail: { 
                    message: `Order #${orderIdStr} placed successfully!`, 
                    type: "success" 
                } 
            }));
        } catch (err) {
            console.error("Order creation failed:", err);
            const errorMessage = err?.message || "Failed to create order";
            const detailedError = `Order creation failed: ${errorMessage}`;
            
            window.dispatchEvent(new CustomEvent("notify", { 
                detail: { message: detailedError, type: "error" } 
            }));

            const fallbackMessage = `F>F PAYMENT VERIFICATION (Direct)\n----------------------------\nCustomer: ${this.senderName}\nPhone: ${this.senderPhone}\n\nItems:\n${itemsList}\n\nTOTAL: ${total} FRW\n----------------------------\nI have already sent the payment for these items. Please verify and process my order.\nNote: Order creation encountered an issue. Please contact support with your order details.`;

            sendWhatsApp(fallbackMessage);
            setTimeout(() => {
                this.paymentModalOpen = false;
                this.showMomoModal = false;
                this.activeProduct = null;
            }, 500);
        } finally {
            if (orderTimeout) window.clearTimeout(orderTimeout);
            this.loading = false;
        }
    },

    async processMomoPayment() {
        return this.verifyPayment();
    },

    async copyToClipboard(text, type) {
        try {
            await navigator.clipboard.writeText(text);
            this.copyFeedback = type;
            setTimeout(() => this.copyFeedback = "", 2000);
            window.dispatchEvent(new CustomEvent("notify", { detail: { message: `Copied ${type} to clipboard`, type: "success" } }));
        } catch (err) {
            console.error("Failed to copy: ", err);
        }
    },

   async addToCart(product, qty = 1, size = "M", color = null) {
        if (this.storeSettings.purchasingDisabled) return;
                try {
            if (product) product = await this.withDiscount(product);
        } catch (error) {
            window.dispatchEvent(new CustomEvent('notify', { detail: { message: 'Could not load your discount. Please try again.', type: 'error' } }));
            return;
        }

        const variant = this.variantBySizeColor(product, size, color);
        const effectivePrice = Number(product.price || product.base_price || 0);
        const variantId = variant ? variant.id : null;

        const existingItemIndex = this.cartItems.findIndex(item =>
            item.id === product.id &&
            item.selectedSize === size &&
            item.selectedColor === color
        );

        if (existingItemIndex > -1) {
            this.cartItems[existingItemIndex].basePrice = effectivePrice;
            this.cartItems[existingItemIndex].price = effectivePrice;
            this.cartItems[existingItemIndex].quantity += parseInt(qty);
            this.cartItems[existingItemIndex].totalPrice = this.cartItems[existingItemIndex].price * this.cartItems[existingItemIndex].quantity;
        } else {
            this.cartItems.push({
                ...product,
                selectedSize: size,
                selectedColor: color,
                variantId,
                basePrice: effectivePrice,
                price: effectivePrice,
                quantity: parseInt(qty),
                totalPrice: effectivePrice * parseInt(qty)
            });
        }

        this.persistCart();
        window.dispatchEvent(new CustomEvent("notify", { detail: { message: "Added to Cart", type: "success" } }));
    },

    incrementQty(product) { product.uiQuantity++; },
    decrementQty(product) { if (product.uiQuantity > 1) product.uiQuantity--; },

    initReservation(product, size = "M", color = null) {
        this.selectedProduct = product;
        this.reservationData = {
            fullName: '',
            email: '',
            phone: '',
            size: size || product.uiSize || "M",
            color: color || (product && this.colorsOf(product)[0]) || '',
            quantity: product.uiQuantity || 1
        };
        this.reservationModalOpen = true;
    },

    async submitReservation() {
        if (!this.ensureLoggedIn()) return;
        if (!this.reservationData.fullName || !this.reservationData.email) {
            window.dispatchEvent(new CustomEvent("notify", { detail: { message: "Please fill in your name and email.", type: "error" } }));
            return;
        }

        this.loading = true;

        try {
            const response = await this.timedFetch(`${API_BASE_URL}/api/waitlist`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    name: this.reservationData.fullName,
                    email: this.reservationData.email,
                    phone: this.reservationData.phone || null,
                    source: this.selectedProduct ? `product:${this.selectedProduct.id}` : 'web'
                })
            }, 8000);

            const result = await response.json();

            if (result.success) {
                window.dispatchEvent(new CustomEvent("notify", { detail: { message: "You're on the waitlist! We'll notify you when drops open.", type: "success" } }));
                this.reservationModalOpen = false;
            } else {
                throw new Error(result.message || "Failed to join waitlist");
            }
        } catch (err) {
            window.dispatchEvent(new CustomEvent("notify", { detail: { message: "Failed to join the waitlist. Please try again.", type: "error" } }));
        } finally {
            this.loading = false;
        }
    }
});

export default shopLogic;

