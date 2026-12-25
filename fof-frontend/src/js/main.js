import Alpine from 'alpinejs';
import collapse from '@alpinejs/collapse';
import gsap from 'gsap';
import shopLogic from './shop.js';
import productLogic from './product.js';
import collectionsLogic from './collections.js';
import { initHeroAnimation } from './animations.js';
import { initIntro } from './intro.js';
import { initMotion } from './reveals.js';
import './promo.js';

const API_BASE_URL = import.meta.env.VITE_API_URL || (() => {
    const host = window.location.hostname;
    if (host === 'localhost') return 'http://localhost:5000';
    if (host === '127.0.0.1') return 'http://localhost:5000';
    if (document.body?.dataset?.apiBaseUrl) return document.body.dataset.apiBaseUrl;
    return 'https://fof-backend-production.up.railway.app';
})();

window.API_BASE_URL = API_BASE_URL;
window.Alpine = Alpine;
window.gsap = gsap;

Alpine.plugin(collapse);

document.addEventListener("alpine:init", () => {
Alpine.data("shopLogic", shopLogic);
Alpine.data("productLogic", productLogic);
Alpine.data("collectionsLogic", collectionsLogic);
});

Alpine.start();

document.addEventListener("DOMContentLoaded", () => {
    if (!document.querySelector('.archive-contact__bottom a[href="/"], .archive-pdp-wordmark a[href="/"]')) {
        const homeLink = document.createElement('a');
        homeLink.className = 'archive-back-home';
        homeLink.href = '/';
        homeLink.textContent = 'BACK TO HOME';
        homeLink.setAttribute('aria-label', 'Back to home');
        document.body.appendChild(homeLink);
    }

    initIntro();
    initHeroAnimation();
    initMotion();

    const header = document.querySelector(".site-header");
    let lastScrollTop = 0;
    if (header) {
        window.addEventListener("scroll", () => {
            const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
            if (scrollTop > lastScrollTop && scrollTop > 100) {
                header.classList.add("header-hidden");
            } else {
                header.classList.remove("header-hidden");
            }
            lastScrollTop = scrollTop <= 0 ? 0 : scrollTop;
        }, { passive: true });
    }

    console.log("Faith Over Fear frontend loaded");
});
