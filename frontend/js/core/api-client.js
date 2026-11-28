/* ==========================================================================
   core/api-client.js  –  Facade HTTP hacia Spring Boot + PostgreSQL
   ========================================================================== */
import { escapeHtml, sanitizeImageUrl, slugifyDishName, onDomReady } from './dom.js';
import * as storage from './storage.js';
import * as defaults from './defaults.js';
import {
    API_BASE,
    isBackendOnline,
    setBackendOnline,
    getAdminToken,
    clearAdminSession,
    encodeCode,
    updateLiveConnectionBadge,
    apiRequest,
    applyDatabaseSnapshotToClientState,
    syncActiveClientOrderIfPublic
} from './api-sync.js';

export { API_BASE };

export async function syncFromDatabase() {
    try {
        const snapshot = await apiRequest('/sync');
        applyDatabaseSnapshotToClientState(snapshot);
        await syncActiveClientOrderIfPublic();
        return snapshot;
    } catch (_) {
        setBackendOnline(false);
        return null;
    }
}

export const IntipalkaApi = {
    isOnline: () => isBackendOnline(),
    escapeHtml,
    sanitizeImageUrl,
    syncFromDatabase,

    // Autenticación
    login: async (username, password) => {
        const data = await apiRequest('/auth/login', { method: 'POST', body: { username, password } });
        if (data && data.token) {
            storage.writeSession(storage.SESSION_KEYS.ADMIN_TOKEN, data.token);
        }
        return data;
    },
    logout: async () => {
        const token = getAdminToken();
        clearAdminSession();
        try {
            await apiRequest('/auth/logout', {
                method: 'POST',
                headers: token ? { 'Authorization': `Bearer ${token}` } : {}
            });
        } catch (_) { /* sesión local ya limpiada */ }
    },
    checkSession: () => apiRequest('/auth/me'),

    // Platos y Stock
    uploadDishImage: async (file) => {
        const formData = new FormData();
        formData.append('file', file);
        const token = getAdminToken();
        const response = await fetch(`${API_BASE}/platos/imagen`, {
            method: 'POST',
            headers: token ? { 'Authorization': `Bearer ${token}` } : {},
            body: formData
        });
        setBackendOnline(true);
        updateLiveConnectionBadge(true);
        const payload = await response.json().catch(() => null);
        if (response.status === 401) {
            clearAdminSession();
            window.dispatchEvent(new CustomEvent('intipalka:auth-expired'));
        }
        if (!response.ok || (payload && payload.ok === false)) {
            throw new Error((payload && payload.message) ? payload.message : `HTTP ${response.status}`);
        }
        return payload?.data?.url || 'assets/images/comida_1.jpg';
    },
    saveDish: (dishDto) =>
        apiRequest('/platos', { method: 'POST', body: dishDto }),
    updateStock: (slug, stock) =>
        apiRequest(`/platos/${encodeURIComponent(slug)}/stock`, { method: 'PATCH', body: { stock } }),
    updatePrice: (slug, price) =>
        apiRequest(`/platos/${encodeURIComponent(slug)}/precio`, { method: 'PATCH', body: { price } }),
    toggleFeatured: (slug) =>
        apiRequest(`/platos/${encodeURIComponent(slug)}/destacado`, { method: 'PATCH' }),
    deleteDish: (slug) =>
        apiRequest(`/platos/${encodeURIComponent(slug)}`, { method: 'DELETE' }),
    resetStock: () =>
        apiRequest('/platos/reset-stock', { method: 'POST' }),

    // Cupones
    createCoupon: (code, type, value) =>
        apiRequest('/cupones', { method: 'POST', body: { code, type, value } }),
    toggleCoupon: (code) =>
        apiRequest(`/cupones/${encodeURIComponent(code)}/toggle`, { method: 'PATCH' }),
    deleteCoupon: (code) =>
        apiRequest(`/cupones/${encodeURIComponent(code)}`, { method: 'DELETE' }),
    validateCoupon: (code) =>
        apiRequest(`/cupones/validar/${encodeURIComponent(code)}`),

    // Pedidos
    createOrder: (orderDto) =>
        apiRequest('/pedidos', { method: 'POST', body: orderDto }),
    updateOrderStage: (code, stage) =>
        apiRequest(`/pedidos/${encodeCode(code)}/etapa`, { method: 'PATCH', body: { stage } }),
    toggleOrderPaid: (code) =>
        apiRequest(`/pedidos/${encodeCode(code)}/pago`, { method: 'PATCH' }),
    deleteOrder: (code) =>
        apiRequest(`/pedidos/${encodeCode(code)}`, { method: 'DELETE' }),

    // Mesas y Reservaciones
    updateTableStatus: (tableName, status, guest) =>
        apiRequest(`/mesas/${encodeURIComponent(tableName)}`, { method: 'PATCH', body: { status, guest } }),
    createReservation: (resDto) =>
        apiRequest('/reservaciones', { method: 'POST', body: resDto }),
    lookupReservation: (code) =>
        apiRequest(`/reservaciones/${encodeCode(code)}`),
    updateReservationStatus: (code, status) =>
        apiRequest(`/reservaciones/${encodeCode(code)}/estado`, { method: 'PATCH', body: { status } }),
    deleteReservation: (code) =>
        apiRequest(`/reservaciones/${encodeCode(code)}`, { method: 'DELETE' }),

    // Mensajes, Reseñas, Chat y Reportes
    createContactMessage: (name, email, message) =>
        apiRequest('/mensajes', { method: 'POST', body: { name, email, message } }),
    toggleContactMessage: (code) =>
        apiRequest(`/mensajes/${encodeCode(code)}/toggle`, { method: 'PATCH' }),
    deleteContactMessage: (code) =>
        apiRequest(`/mensajes/${encodeCode(code)}`, { method: 'DELETE' }),

    createReview: (name, dish, stars, comment) =>
        apiRequest('/resenas', { method: 'POST', body: { name, dish, stars, comment } }),
    toggleReview: (code) =>
        apiRequest(`/resenas/${encodeCode(code)}/toggle`, { method: 'PATCH' }),
    deleteReview: (code) =>
        apiRequest(`/resenas/${encodeCode(code)}`, { method: 'DELETE' }),

    sendChatMessage: (sender, author, text) =>
        apiRequest('/chat', { method: 'POST', body: { sender, author, text } }),
    clearChat: () =>
        apiRequest('/chat', { method: 'DELETE' }),

    updateDailyGoal: (goal) =>
        apiRequest('/reportes/meta-diaria', { method: 'PUT', body: { goal } }),

    downloadExcelBlob: async () => {
        const token = getAdminToken();
        const response = await fetch(`${API_BASE}/reportes/excel`, {
            method: 'GET',
            cache: 'no-store',
            headers: token ? { 'Authorization': `Bearer ${token}` } : {}
        });
        setBackendOnline(true);
        updateLiveConnectionBadge(true);
        if (response.status === 401) {
            clearAdminSession();
            window.dispatchEvent(new CustomEvent('intipalka:auth-expired'));
        }
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        return await response.blob();
    },

    getExcelReportUrl: () =>
        `${API_BASE}/reportes/excel`
};

window.IntipalkaApi = IntipalkaApi;
window.IntipalkaCore = {
    dom: { escapeHtml, sanitizeImageUrl, slugifyDishName, onDomReady },
    storage,
    defaults
};

onDomReady(() => {
    syncFromDatabase();
    setInterval(() => {
        if (!document.hidden) {
            syncFromDatabase();
        }
    }, 4000);
});
