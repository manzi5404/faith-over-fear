/* Scroll reveals, custom cursor, and card tilt.
   Progressive enhancement: content stays visible if JS/IO is unavailable
   or the user prefers reduced motion. */

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const supportsHover = () => window.matchMedia('(hover: hover)').matches;

/* ---------- Scroll reveals (IntersectionObserver) ---------- */
export const initReveals = () => {
  if (prefersReducedMotion()) return;

  const targets = document.querySelectorAll(
    '[data-reveal], .fof-product-card, .fof-card, .section-title, .featured-card'
  );
  if (!targets.length) return;
  if (!('IntersectionObserver' in window)) return;

  targets.forEach((el) => el.classList.add('reveal'));

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
  );

  targets.forEach((el) => io.observe(el));
};

/* ---------- Custom cursor (desktop only, subtle) ---------- */
export const initCursor = () => {
  if (!supportsHover() || prefersReducedMotion()) return;
  if (matchMedia('(pointer: coarse)').matches) return;

  const cursor = document.createElement('div');
  cursor.className = 'fof-cursor';
  document.body.appendChild(cursor);

  const pos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  const final = { x: pos.x, y: pos.y };

  window.addEventListener(
    'mousemove',
    (e) => {
      final.x = e.clientX;
      final.y = e.clientY;
      cursor.classList.add('is-visible');
    },
    { passive: true }
  );

  const hoverTargets =
    'a, button, input, textarea, select, [role="button"], .fof-product-card, .flip-btn';
  document.addEventListener('mouseover', (e) => {
    if (e.target.closest(hoverTargets)) cursor.classList.add('is-hover');
  });
  document.addEventListener('mouseout', (e) => {
    if (e.target.closest(hoverTargets)) cursor.classList.remove('is-hover');
  });

  const loop = () => {
    pos.x += (final.x - pos.x) * 0.18;
    pos.y += (final.y - pos.y) * 0.18;
    cursor.style.transform = `translate(${pos.x}px, ${pos.y}px)`;
    requestAnimationFrame(loop);
  };
  loop();

  document.addEventListener('mouseleave', () => cursor.classList.remove('is-visible'));
};

/* ---------- Subtle 3D tilt on product cards (mouse only) ---------- */
export const initCardTilt = () => {
  if (!supportsHover() || prefersReducedMotion()) return;

  document.querySelectorAll('.fof-product-card').forEach((card) => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `perspective(900px) rotateY(${x * 5}deg) rotateX(${-y * 5}deg)`;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
    });
  });
};

export const initMotion = () => {
  initReveals();
  initCursor();
  initCardTilt();
};
