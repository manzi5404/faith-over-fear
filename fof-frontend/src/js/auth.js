const API_BASE_URL = window.API_BASE_URL || (() => {
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') return 'http://localhost:5000';
    return 'https://fof-backend-production.up.railway.app';
})();

const timedFetch = (url, options = {}, ms = 8000) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), ms);
    return fetch(url, { ...options, signal: controller.signal }).finally(() => clearTimeout(timer));
};

export const authAPI = {
    async register(email, password, name) {
        const res = await timedFetch(`${API_BASE_URL}/api/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password, name })
        }, 8000);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Registration failed');
        return data;
    },

    async login(email, password) {
        const res = await timedFetch(`${API_BASE_URL}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        }, 8000);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Login failed — backend may be unreachable.');
        return data;
    },

    async me() {
        const token = localStorage.getItem('fof_token');
        const res = await timedFetch(`${API_BASE_URL}/api/auth/me`, {
            headers: { 'Authorization': `Bearer ${token}` }
        }, 8000);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to fetch profile');
        return data;
    },

    setSession(token, user) {
        localStorage.setItem('fof_token', token);
        localStorage.setItem('fof_user', JSON.stringify(user));
    },

    clearSession() {
        localStorage.removeItem('fof_token');
        localStorage.removeItem('fof_user');
    },

    isLoggedIn() {
        return !!localStorage.getItem('fof_token');
    },

    getUser() {
        return JSON.parse(localStorage.getItem('fof_user') || 'null');
    }
};
