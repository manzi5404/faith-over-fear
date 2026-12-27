import shopLogic from './shop.js';

const productLogic = () => ({
    product: {
        id: null,
        name: '',
        category: '',
        description: '',
        images: [],
        colors: [],
        sizes: [],
        price: 0,
        dropType: '',
        product_variants: [],
    },
    selectedColor: "",
    quantity: 1,
    selectedSize: "",
    currentImage: 0,
    touchStartX: 0,
    relatedItems: [],
    loadingPDP: true,
    viewedInstructions: false,
    infoOpen: false,
    get shop() { return Alpine.$data(document.body); },

    async init() {
        this.loadingPDP = true;
        const params = new URLSearchParams(window.location.search);
        const id = params.get('id');

        // Prefer using already-loaded products from shopLogic (fast path)
        const shop = Alpine.$data(document.body);
        if (shop && shop.products && shop.products.length > 0) {
            this.loadProductData(id, shop.products);
            this.loadingPDP = false;
            return;
        }

        // Reuse shopLogic's cached/shared product request to avoid duplicate
        // product downloads when both Alpine components initialize together.
        if (id) {
            try {
                const cached = shop?.getCachedProduct?.(id);
                const product = cached || await shop?.fetchProductById?.(id);
                if (product) {
                    this.loadProductData(id, [product]);
                    this.loadingPDP = false;
                    return;
                }
            } catch (err) {
                console.error('PDP fetch by id failed:', err);
            }
        }

        // Last resort: keep previous event-based approach, but stop showing loader
        window.addEventListener('products-loaded', () => {
            const updatedShop = Alpine.$data(document.body);
            if (updatedShop && updatedShop.products && updatedShop.products.length > 0) {
                this.loadProductData(id, updatedShop.products);
            } else {
                console.error('Failed to load products from shopLogic');
            }
            this.loadingPDP = false;
        }, { once: true });
    },

    loadProductData(id, products) {
        if (id) {
            this.product = products.find(p => p.id == id);
        }

        if (!this.product) {
            this.product = products[0];
        }

        if (this.product) {
            const variants = this.product.product_variants || [];
            const variantColors = [...new Set(variants.map(v => v.color).filter(Boolean))];
            const variantSizes = [...new Set(variants.map(v => v.size).filter(Boolean))];
            this.product.colors = variantColors.length > 0 ? variantColors : (Array.isArray(this.product.colors) ? this.product.colors : []);
            this.product.sizes = variantSizes.length > 0 ? variantSizes : (Array.isArray(this.product.sizes) ? this.product.sizes : []);

            this.selectedSize = this.product.sizes && this.product.sizes.length > 0 ? this.product.sizes[0] : "";
            this.selectedColor = this.product.colors && this.product.colors.length > 0 ? this.product.colors[0] : "";

            this.relatedItems = products
                .filter(p => p.dropType === this.product.dropType && p.id !== this.product.id)
                .slice(0, 4);
        }
    },

    get mainImage() {
        return this.product && this.product.images[this.currentImage]
            ? this.product.images[this.currentImage]
            : "";
    },

    previousImage() {
        const count = this.product?.images?.length || 0;
        if (count > 1) this.currentImage = (this.currentImage - 1 + count) % count;
    },

    nextImage() {
        const count = this.product?.images?.length || 0;
        if (count > 1) this.currentImage = (this.currentImage + 1) % count;
    },

    handleImageSwipe(event) {
        const endX = event.changedTouches?.[0]?.clientX;
        const distance = endX - this.touchStartX;
        if (Math.abs(distance) < 40) return;
        distance < 0 ? this.nextImage() : this.previousImage();
    },
    async revealDiscount() {
        try {
            this.product = await this.shop.withDiscount(this.product);
        } catch (error) {
            window.dispatchEvent(new CustomEvent('notify', { detail: { message: 'Could not load your discount.', type: 'error' } }));
        }
    },
    get unitPrice() {
        return Number(this.product?.price || this.product?.base_price || 0);
    },

    get dynamicPrice() {
        if (!this.product) return 0;
        return this.unitPrice * this.quantity;
    },

   async addToCart() {
        if (!this.product) return;
        const shop = Alpine.$data(document.body);
        if (shop && typeof shop.addToCart === 'function') {
           await shop.addToCart(this.product, this.quantity, this.selectedSize, this.selectedColor);
        } else {
            console.error("shopLogic.addToCart not found");
        }
    },

    async buyNow() {
       await this.addToCart();
        window.location.href = "/cart.html";
    },

    payWithMoMo() {
        if (!this.product) return;
        const shop = Alpine.$data(document.body);
        if (shop && typeof shop.openMomoQuickPay === 'function') {
            shop.openMomoQuickPay(this.product, this.quantity, this.selectedSize, this.selectedColor);
        } else {
            console.error("shopLogic.openMomoQuickPay not found");
        }
    },

    reserve() {
        if (!this.product) return;
        const shop = Alpine.$data(document.body);
        if (shop && typeof shop.initReservation === 'function') {
            shop.initReservation(this.product, this.selectedSize, this.selectedColor);
        } else {
            console.error("shopLogic.initReservation not found");
        }
    }
});

export default productLogic;
