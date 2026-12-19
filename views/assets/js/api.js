// ── Protection des pages ──────────────────────────────────────────────────
// Redirige vers la connexion si l'utilisateur n'est pas connecté ou n'a pas le bon rôle.
// (La vraie sécurité est côté serveur ; ceci évite d'afficher des pages vides.)
(function guardPage() {
    const LOGIN_PAGE = '/Login/index.html';
    const rolesByFolder = { admin: 'administrateur', profs: 'professeur', etudiants: 'etudiant' };
    const folder = (window.location.pathname.split('/').filter(Boolean)[0] || '').toLowerCase();
    const requiredRole = rolesByFolder[folder];
    if (!requiredRole) return;

    const token = localStorage.getItem('token');
    let user = null;
    try { user = JSON.parse(localStorage.getItem('user') || 'null'); } catch (_) { user = null; }

    let expired = true;
    if (token) {
        try {
            const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
            expired = !payload.exp || payload.exp * 1000 < Date.now();
        } catch (_) { expired = true; }
    }

    if (!token || expired || !user || user.role !== requiredRole) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.replace(LOGIN_PAGE);
    }
})();

// ── Échappement HTML (à utiliser avant d'insérer des données dans innerHTML) ──
function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// ── Toast Notification System ─────────────────────────────────────────────
function showToast(message, type = 'error') {
    // Create container if it doesn't exist
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        container.style.cssText = `
            position: fixed; top: 20px; right: 20px; z-index: 99999;
            display: flex; flex-direction: column; gap: 10px;
            pointer-events: none;
        `;
        document.body.appendChild(container);
    }

    const colors = {
        error: { bg: '#fef2f2', border: '#fecaca', text: '#dc2626', icon: '<svg class="ico" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>' },
        success: { bg: '#f0fdf4', border: '#bbf7d0', text: '#16a34a', icon: '<svg class="ico" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>' },
        info: { bg: '#eff6ff', border: '#bfdbfe', text: '#2563eb', icon: '<svg class="ico" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>' },
        warning: { bg: '#fffbeb', border: '#fde68a', text: '#d97706', icon: '<svg class="ico" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>' },
    };
    const c = colors[type] || colors.error;

    const toast = document.createElement('div');
    toast.style.cssText = `
        display: flex; align-items: flex-start; gap: 10px;
        padding: 14px 18px; border-radius: 12px;
        background: ${c.bg}; border: 1px solid ${c.border}; color: ${c.text};
        font-family: 'Outfit', sans-serif; font-size: 0.9rem; font-weight: 500;
        box-shadow: 0 8px 24px rgba(0,0,0,0.1);
        min-width: 280px; max-width: 380px;
        pointer-events: all;
        animation: toastIn 0.35s cubic-bezier(0.16,1,0.3,1);
        cursor: pointer;
    `;

    if (!document.getElementById('toast-style')) {
        const style = document.createElement('style');
        style.id = 'toast-style';
        style.textContent = `
            @keyframes toastIn  { from { opacity:0; transform: translateX(60px); } to { opacity:1; transform: translateX(0); } }
            @keyframes toastOut { from { opacity:1; transform: translateX(0); }    to { opacity:0; transform: translateX(60px); } }
        `;
        document.head.appendChild(style);
    }

    toast.innerHTML = `
        <span style="font-size:1rem;flex-shrink:0;margin-top:1px;">${c.icon}</span>
        <span style="flex:1;line-height:1.4;">${message}</span>
        <span style="font-size:1.1rem;flex-shrink:0;opacity:0.5;margin-left:4px;">×</span>
    `;

    toast.addEventListener('click', () => dismissToast(toast));
    container.appendChild(toast);

    setTimeout(() => dismissToast(toast), 5000);
}

function dismissToast(toast) {
    if (!toast.parentNode) return;
    toast.style.animation = 'toastOut 0.3s ease forwards';
    setTimeout(() => toast.remove(), 300);
}

// ── fetch() avec le token d'authentification ──────────────────────────────
function authFetch(url, options = {}) {
    const token = localStorage.getItem('token');
    const headers = { ...(options.headers || {}) };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    return fetch(url, { ...options, headers }).then((response) => {
        if (response.status === 401 && token) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.replace('/Login/index.html');
        }
        return response;
    });
}

// ── API Client ─────────────────────────────────────────────────────────────
const API = {
    // Adresse relative : fonctionne en local comme en production
    base: '',

    request: async (endpoint, options = {}) => {
        const url = `${API.base}${endpoint}`;
        const token = localStorage.getItem('token');
        const headers = {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
            ...options.headers
        };

        try {
            const response = await fetch(url, { ...options, headers });
            const contentType = response.headers.get("content-type");
            const text = await response.text();

            if (!contentType || !contentType.includes("application/json")) {
                throw new Error("Impossible de joindre le serveur. Vérifiez votre connexion.");
            }

            let result;
            try {
                result = JSON.parse(text);
            } catch (e) {
                throw new Error("Erreur lors de la réception des données.");
            }

            // Session expirée : retour à la connexion
            if (response.status === 401 && token && !endpoint.startsWith('/auth/') && !endpoint.startsWith('/password/')) {
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                window.location.replace('/Login/index.html');
            }

            if (!response.ok) {
                throw new Error(result.message || "Une erreur s'est produite. Réessayez.");
            }

            return result;
        } catch (error) {
            let msg = error.message || "";
            if (!msg || msg.includes("localhost") || msg.includes("fetch") || msg.includes("NetworkError") || msg.includes("port 4000")) {
                msg = "Impossible de joindre le serveur. Vérifiez votre connexion.";
            }
            showToast(msg, "error");
            throw error;
        }
    },

    get: (endpoint) => API.request(endpoint, { method: 'GET' }),
    post: (endpoint, body) => API.request(endpoint, { method: 'POST', body: JSON.stringify(body) }),
    put: (endpoint, body) => API.request(endpoint, { method: 'PUT', body: JSON.stringify(body) }),
    delete: (endpoint) => API.request(endpoint, { method: 'DELETE' })
};
