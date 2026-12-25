const API_BASE_URL = window.API_BASE_URL || (() => {
  const host = window.location.hostname;
  if (host === 'localhost' || host === '127.0.0.1') return 'http://localhost:5000';
  return 'https://fof-backend-production.up.railway.app';
})();

const collectionsLogic = () => ({
  collections: [],
  loading: true,
  loadError: '',
  user: JSON.parse(localStorage.getItem('fof_user') || 'null'),

  async init() {
    this.loading = true;
    this.loadError = '';
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(`${API_BASE_URL}/api/collections?includeDrops=true`, { signal: controller.signal });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`Collections request failed (${res.status})`);
      const data = await res.json();
      if (data.success) {
        this.collections = data.collections.map(c => ({
          ...c,
          coverImage: c.image_url || this.firstDropImage(c.drops),
          drops: (c.drops || []).map(d => this.normalizeDrop(d)),
        }));
      } else throw new Error(data.error || 'Collections could not be loaded');
    } catch (e) {
      console.error('Failed to load collections', e);
      this.loadError = e.message || 'Collections could not be loaded — backend may be unreachable.';
    } finally {
      this.loading = false;
    }
  },

  normalizeDrop(d) {
    return {
      ...d,
      image: d.image_url || '/placeholder.jpg',
    };
  },

  firstDropImage(drops) {
    if (!drops || !drops.length) return '/placeholder.jpg';
    return drops[0].image_url || '/placeholder.jpg';
  },

  resolveImage(drop) {
    if (!drop) return '/placeholder.jpg';
    return drop.image_url || '/placeholder.jpg';
  },
});

export default collectionsLogic;
