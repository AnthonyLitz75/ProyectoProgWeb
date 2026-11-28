/* ==========================================================================
   core/api-sync.js  –  Transporte HTTP y sincronización de estado BD <-> DOM
   ========================================================================== */
import { clearChildren, el } from './dom.js';
import * as storage from './storage.js';
import * as defaults from './defaults.js';

const { STORAGE_KEYS, SESSION_KEYS } = storage;

const DEFAULT_BACKEND_ORIGIN = (window.location.port === '8080')
    ? window.location.origin
    : 'http://localhost:8080';

export const API_BASE = `${DEFAULT_BACKEND_ORIGIN}/api/v1`;

let backendOnline = false;
let lastSnapshotHash = '';

export function isBackendOnline() {
    return backendOnline;
}

export function setBackendOnline(value) {
    backendOnline = Boolean(value);
}

export function getAdminToken() {
    return storage.readSession(SESSION_KEYS.ADMIN_TOKEN, '');
}

export function clearAdminSession() {
    storage.removeSession(SESSION_KEYS.ADMIN_TOKEN);
    storage.removeSession(SESSION_KEYS.ADMIN_LOGGED);
}

export function encodeCode(code) {
    const clean = String(code || '').trim().replace(/^#/, '');
    return encodeURIComponent(clean);
}

export function updateLiveConnectionBadge(connected) {
    document.querySelectorAll('.admin-live-indicator').forEach(badge => {
        if (!connected) return;
        clearChildren(badge);
        badge.appendChild(el('span', { className: 'admin-live-dot' }));
        badge.appendChild(document.createTextNode(' PostgreSQL 19 Conectado'));
        badge.title = 'Sincronizado en tiempo real con PostgreSQL (intipalka_db) vía Java Spring Boot MVC';
    });
}

export async function apiRequest(endpoint, options = {}) {
    const token = getAdminToken();
    const config = {
        method: options.method || 'GET',
        headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
            ...(options.headers || {})
        }
    };
    if (options.body !== undefined) {
        config.body = typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
    }

    const response = await fetch(`${API_BASE}${endpoint}`, config);
    backendOnline = true;
    updateLiveConnectionBadge(true);
    const payload = await response.json().catch(() => null);

    if (response.status === 401 && !endpoint.startsWith('/auth/login')) {
        clearAdminSession();
        window.dispatchEvent(new CustomEvent('intipalka:auth-expired'));
    }

    if (!response.ok || (payload && payload.ok === false)) {
        const errMsg = (payload && payload.message) ? payload.message : `HTTP ${response.status}`;
        throw new Error(errMsg);
    }
    return payload ? payload.data : null;
}

function applyDishesSnapshot(dishes) {
    const stockMap = {};
    const priceMap = {};
    const overridesMap = {};
    const registeredList = [];
    const featuredList = [];
    const activeIds = new Set();

    dishes.forEach(d => {
        activeIds.add(d.id);
        stockMap[d.id] = Number(d.stock ?? d.defaultStock ?? 0);
        priceMap[d.id] = Number(d.price);
        if (d.featured) featuredList.push(d.id);

        if (d.baseCatalog || defaults.BASE_CATALOG_IDS.includes(d.id)) {
            overridesMap[d.id] = {
                name: d.name,
                category: d.category,
                price: Number(d.price),
                desc: d.desc,
                img: d.img,
                pairing: d.pairing || ''
            };
        } else {
            registeredList.push({
                id: d.id,
                name: d.name,
                price: Number(d.price),
                category: d.category,
                desc: d.desc,
                img: d.img,
                pairing: d.pairing || '',
                defaultStock: Number(d.defaultStock ?? d.stock ?? 8)
            });
        }
    });

    const deletedBaseIds = defaults.BASE_CATALOG_IDS.filter(id => !activeIds.has(id));
    storage.writeJson(STORAGE_KEYS.CUSTOM_STOCK, stockMap);
    storage.writeJson(STORAGE_KEYS.CUSTOM_PRICES, priceMap);
    storage.writeJson(STORAGE_KEYS.DISH_OVERRIDES, overridesMap);
    storage.writeJson(STORAGE_KEYS.REGISTERED_DISHES, registeredList);
    storage.writeJson(STORAGE_KEYS.FEATURED_DISHES, featuredList);
    storage.writeJson(STORAGE_KEYS.DELETED_DISHES, deletedBaseIds);
}

function syncAdminLiveOrders(snapshot) {
    storage.writeJson(STORAGE_KEYS.ORDERS_HISTORY, snapshot.liveOrders);
    const activeObj = storage.readJson(STORAGE_KEYS.ACTIVE_ORDER, null);
    if (!activeObj) return;

    const match = snapshot.liveOrders.find(o => o.code === activeObj.code);
    if (match) {
        storage.writeJson(STORAGE_KEYS.ACTIVE_ORDER, match);
        return;
    }
    const histMatch = Array.isArray(snapshot.historicalOrders)
        ? snapshot.historicalOrders.find(o => o.code === activeObj.code)
        : null;
    if (histMatch) {
        storage.writeJson(STORAGE_KEYS.ACTIVE_ORDER, histMatch);
    } else {
        storage.removeStorage(STORAGE_KEYS.ACTIVE_ORDER);
    }
}

export function applyDatabaseSnapshotToClientState(snapshot) {
    if (!snapshot) return;
    const serialized = JSON.stringify(snapshot);
    if (serialized === lastSnapshotHash) return;
    lastSnapshotHash = serialized;

    try {
        if (Array.isArray(snapshot.dishes)) applyDishesSnapshot(snapshot.dishes);
        if (Array.isArray(snapshot.tables)) storage.writeJson(STORAGE_KEYS.TABLES_MAP, snapshot.tables);
        if (Array.isArray(snapshot.coupons)) storage.writeJson(STORAGE_KEYS.COUPONS, snapshot.coupons);

        const isAdmin = Boolean(getAdminToken());
        if (isAdmin && Array.isArray(snapshot.historicalOrders)) {
            storage.writeJson(STORAGE_KEYS.HISTORICAL_ORDERS, snapshot.historicalOrders);
        }
        if (isAdmin && Array.isArray(snapshot.liveOrders)) syncAdminLiveOrders(snapshot);
        if (isAdmin && Array.isArray(snapshot.reservations)) {
            storage.writeJson(STORAGE_KEYS.RESERVATIONS, snapshot.reservations);
        }
        if (isAdmin && Array.isArray(snapshot.messages)) {
            storage.writeJson(STORAGE_KEYS.MESSAGES, snapshot.messages);
        }
        if (Array.isArray(snapshot.reviews)) storage.writeJson(STORAGE_KEYS.REVIEWS, snapshot.reviews);
        if (Array.isArray(snapshot.liveChat) && snapshot.liveChat.length > 0) {
            storage.writeJson(STORAGE_KEYS.LIVE_CHAT, snapshot.liveChat);
        }
        if (snapshot.dailySalesGoal !== undefined && snapshot.dailySalesGoal !== null) {
            storage.writeStorage(STORAGE_KEYS.DAILY_SALES_GOAL, snapshot.dailySalesGoal);
        }

        window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEYS.DB_SYNC_EVENT }));
        window.dispatchEvent(new CustomEvent('intipalka:db-sync', { detail: snapshot }));
    } catch (err) {
        console.warn('[IntipalkaApi] Error aplicando snapshot:', err);
    }
}

export async function syncActiveClientOrderIfPublic() {
    if (getAdminToken()) return;
    const activeObj = storage.readJson(STORAGE_KEYS.ACTIVE_ORDER, null);
    if (!activeObj || !activeObj.code) return;
    try {
        const latest = await apiRequest(`/pedidos/${encodeCode(activeObj.code)}`);
        if (latest) {
            storage.writeJson(STORAGE_KEYS.ACTIVE_ORDER, latest);
            window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEYS.ACTIVE_ORDER }));
        }
    } catch (err) {
        if (String(err.message || '').toLowerCase().includes('no encontrado')) {
            storage.removeStorage(STORAGE_KEYS.ACTIVE_ORDER);
            window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEYS.ACTIVE_ORDER }));
        }
    }
}
