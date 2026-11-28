/* ==========================================================================
   core/storage.js  –  Claves y acceso seguro a localStorage / sessionStorage
   ========================================================================== */

export const STORAGE_KEYS = Object.freeze({
    THEME: 'intipalka-theme',
    CART: 'intipalka-cart',
    FAVORITES: 'intipalka-favorites',
    CUSTOM_STOCK: 'intipalka-custom-stock',
    CUSTOM_PRICES: 'intipalka-custom-prices',
    DISH_OVERRIDES: 'intipalka-dish-overrides',
    REGISTERED_DISHES: 'intipalka-registered-dishes',
    FEATURED_DISHES: 'intipalka-featured-dishes',
    DELETED_DISHES: 'intipalka-deleted-dishes',
    TABLES_MAP: 'intipalka-tables-map',
    COUPONS: 'intipalka-coupons-list',
    ORDERS_HISTORY: 'intipalka-orders-history',
    HISTORICAL_ORDERS: 'intipalka-historical-orders',
    ACTIVE_ORDER: 'intipalka-active-order',
    RESERVATIONS: 'intipalka-reservations-list',
    MESSAGES: 'intipalka-messages-list',
    REVIEWS: 'intipalka-reviews-list',
    LIVE_CHAT: 'intipalka-live-chat',
    DAILY_SALES_GOAL: 'intipalka-daily-sales-goal',
    DB_SYNC_EVENT: 'intipalka-db-sync'
});

export const SESSION_KEYS = Object.freeze({
    ADMIN_LOGGED: 'intipalka-admin-logged',
    ADMIN_TOKEN: 'intipalka-admin-token',
    LAST_RESERVATION: 'intipalka-last-reservation'
});

export function readStorage(key, fallback = null) {
    try {
        const val = localStorage.getItem(key);
        return val !== null ? val : fallback;
    } catch (_) {
        return fallback;
    }
}

export function writeStorage(key, value) {
    try {
        localStorage.setItem(key, String(value));
    } catch (_) { }
}

export function removeStorage(key) {
    try {
        localStorage.removeItem(key);
    } catch (_) { }
}

export function readJson(key, fallback = null) {
    try {
        const raw = localStorage.getItem(key);
        if (raw === null) return fallback;
        return JSON.parse(raw);
    } catch (_) {
        return fallback;
    }
}

export function writeJson(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch (_) { }
}

export function readSession(key, fallback = '') {
    try {
        const val = sessionStorage.getItem(key);
        return val !== null ? val : fallback;
    } catch (_) {
        return fallback;
    }
}

export function writeSession(key, value) {
    try {
        sessionStorage.setItem(key, String(value));
    } catch (_) { }
}

export function removeSession(key) {
    try {
        sessionStorage.removeItem(key);
    } catch (_) { }
}
