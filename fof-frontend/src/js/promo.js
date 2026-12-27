import '../css/promo.css';

const expiresAt = Date.parse('2027-01-08T00:00:00+02:00');
const message = 'Up to 20% discount in this festive';

function mountPromo() {
    if (!document.body || Date.now() >= expiresAt || document.querySelector('.fof-discount-ticker')) return;
    const banner = document.createElement('div');
    banner.className = 'fof-discount-ticker';
    banner.setAttribute('role', 'status');
    banner.setAttribute('aria-label', message);
    banner.innerHTML = `<div class="fof-discount-ticker__track" aria-hidden="true"><span>${message}</span><span>${message}</span><span>${message}</span></div>`;
    document.body.prepend(banner);
    window.setTimeout(() => banner.remove(), Math.max(0, expiresAt - Date.now()));
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountPromo, { once: true });
else mountPromo();
