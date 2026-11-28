/* ============================================================
   features/admin/admin-shared.js  –  Estado, Persistencia y Utilidades
   ============================================================ */

import { slugifyDishName } from '../../core/dom.js';
import {
    STORAGE_KEYS,
    readJson,
    writeJson,
    readStorage
} from '../../core/storage.js';
import {
    DISH_CATALOG,
    INITIAL_TABLES,
    INITIAL_COUPONS,
    INITIAL_RESERVATIONS
} from '../../core/defaults.js';
import {
    STAGE_LABELS,
    DEFAULT_FEATURED_DISHES,
    ADMIN_SVGS,
    INITIAL_DEMO_ORDERS,
    INITIAL_REGISTERED_DISHES,
    INITIAL_MESSAGES,
    INITIAL_REVIEWS,
    BASE_HISTORICAL_ORDERS,
    INITIAL_LIVE_CHAT
} from './admin-defaults.js';

export { STAGE_LABELS, DEFAULT_FEATURED_DISHES, ADMIN_SVGS, slugifyDishName };

let toastTimer = null;

export function showAdminToast(msg) {
    const adminToast = document.getElementById('adminToast');
    const adminToastMsg = document.getElementById('adminToastMsg');
    if (!adminToast || !adminToastMsg) return;
    adminToastMsg.textContent = msg;
    adminToast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        adminToast.classList.remove('is-visible');
    }, 2800);
}

export function playKitchenChime() {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const now = ctx.currentTime;

        const playTone = (freq, startAt, dur, peak) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + startAt);
            gain.gain.setValueAtTime(peak, now + startAt);
            gain.gain.exponentialRampToValueAtTime(0.001, now + startAt + dur);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + startAt);
            osc.stop(now + startAt + dur);
        };

        playTone(880, 0, 0.45, 0.22);
        playTone(1174.66, 0.16, 0.69, 0.24);
    } catch (_) { /* audio opcional */ }
}

export function getOrderTableNumber(order, fallbackIdx) {
    if (order && order.tableNumber) return order.tableNumber;
    const nameStr = (order && order.clientName) ? String(order.clientName) : '';
    const match = nameStr.match(/Mesa\s*0?(\d+)/i);
    if (match) {
        const num = parseInt(match[1], 10);
        return `Mesa ${num < 10 ? '0' + num : num}`;
    }
    if (order && order.code === '#INTI-4812') return 'Mesa 05';
    if (order && order.code === '#INTI-4795') return 'Mesa 08';
    const fallbackNum = ((fallbackIdx || 0) % 12) + 1;
    return `Mesa ${fallbackNum < 10 ? '0' + fallbackNum : fallbackNum}`;
}

function getOrSeedArray(key, fallback) {
    if (readStorage(key) !== null) {
        const parsed = readJson(key, null);
        if (Array.isArray(parsed)) return parsed;
    }
    const copy = fallback.map(item => ({ ...item }));
    writeJson(key, copy);
    return copy;
}

export function getOrders() {
    if (readStorage(STORAGE_KEYS.ORDERS_HISTORY) !== null) {
        const parsed = readJson(STORAGE_KEYS.ORDERS_HISTORY, null);
        if (Array.isArray(parsed)) return parsed;
    }
    const initialOrders = INITIAL_DEMO_ORDERS.map(o => ({ ...o }));
    const activeObj = readJson(STORAGE_KEYS.ACTIVE_ORDER, null);
    if (activeObj && !initialOrders.some(o => o.code === activeObj.code)) {
        initialOrders.unshift({ ...activeObj, createdAt: 'Hace instantes' });
    }
    writeJson(STORAGE_KEYS.ORDERS_HISTORY, initialOrders);
    return initialOrders;
}

export function saveOrders(orders) {
    writeJson(STORAGE_KEYS.ORDERS_HISTORY, orders);
    const activeObj = readJson(STORAGE_KEYS.ACTIVE_ORDER, null);
    if (activeObj) {
        const match = orders.find(o => o.code === activeObj.code);
        if (match) writeJson(STORAGE_KEYS.ACTIVE_ORDER, match);
    }
}

export const getRegisteredDishes = () => getOrSeedArray(STORAGE_KEYS.REGISTERED_DISHES, INITIAL_REGISTERED_DISHES);
export const saveRegisteredDishes = list => writeJson(STORAGE_KEYS.REGISTERED_DISHES, list);

export const getCustomPricesMap = () => readJson(STORAGE_KEYS.CUSTOM_PRICES, {}) || {};
export const saveCustomPricesMap = map => writeJson(STORAGE_KEYS.CUSTOM_PRICES, map);

export const getDishOverridesMap = () => readJson(STORAGE_KEYS.DISH_OVERRIDES, {}) || {};
export const saveDishOverridesMap = map => writeJson(STORAGE_KEYS.DISH_OVERRIDES, map);

export function getDeletedDishesList() {
    const parsed = readJson(STORAGE_KEYS.DELETED_DISHES, []);
    return Array.isArray(parsed) ? parsed : [];
}
export const saveDeletedDishesList = list => writeJson(STORAGE_KEYS.DELETED_DISHES, list);

export function getFeaturedDishesList() {
    const parsed = readJson(STORAGE_KEYS.FEATURED_DISHES, null);
    if (Array.isArray(parsed)) return parsed;
    writeJson(STORAGE_KEYS.FEATURED_DISHES, DEFAULT_FEATURED_DISHES);
    return [...DEFAULT_FEATURED_DISHES];
}
export const saveFeaturedDishesList = list => writeJson(STORAGE_KEYS.FEATURED_DISHES, list);

export function getAllDishes() {
    const reg = getRegisteredDishes();
    const priceOverrides = getCustomPricesMap();
    const dishOverrides = getDishOverridesMap();
    const deletedList = getDeletedDishesList();

    const mergeDish = (d, isBaseCatalog) => {
        const ov = dishOverrides[d.id] || {};
        const finalPrice = priceOverrides[d.id] !== undefined
            ? Number(priceOverrides[d.id])
            : (ov.price !== undefined ? Number(ov.price) : Number(d.price));
        return {
            ...d,
            name: ov.name || d.name,
            category: ov.category || d.category,
            price: finalPrice,
            desc: ov.desc || d.desc || '',
            img: ov.img || d.img || 'assets/images/comida_1.jpg',
            pairing: ov.pairing || d.pairing || '',
            defaultStock: d.defaultStock ?? 8,
            isBaseCatalog
        };
    };

    const combined = DISH_CATALOG
        .filter(d => !deletedList.includes(d.id))
        .map(d => mergeDish(d, true));

    reg.forEach(rd => {
        if (!combined.some(d => d.id === rd.id)) {
            combined.push(mergeDish(rd, false));
        }
    });
    return combined;
}

export function getCustomStockMap() {
    const map = {};
    getAllDishes().forEach(d => { map[d.id] = d.defaultStock; });
    const saved = readJson(STORAGE_KEYS.CUSTOM_STOCK, {});
    if (saved && typeof saved === 'object') Object.assign(map, saved);
    return map;
}
export const saveCustomStockMap = map => writeJson(STORAGE_KEYS.CUSTOM_STOCK, map);

export function getTablesMap() {
    const parsed = readJson(STORAGE_KEYS.TABLES_MAP, null);
    if (Array.isArray(parsed) && parsed.length >= 12) return parsed;
    const copy = INITIAL_TABLES.map(t => ({ ...t }));
    writeJson(STORAGE_KEYS.TABLES_MAP, copy);
    return copy;
}
export const saveTablesMap = tables => writeJson(STORAGE_KEYS.TABLES_MAP, tables);

export const getReservations = () => getOrSeedArray(STORAGE_KEYS.RESERVATIONS, INITIAL_RESERVATIONS);
export const saveReservations = list => writeJson(STORAGE_KEYS.RESERVATIONS, list);

export const getMessages = () => getOrSeedArray(STORAGE_KEYS.MESSAGES, INITIAL_MESSAGES);
export const saveMessages = list => writeJson(STORAGE_KEYS.MESSAGES, list);

export const getCouponsList = () => getOrSeedArray(STORAGE_KEYS.COUPONS, INITIAL_COUPONS);
export const saveCouponsList = list => writeJson(STORAGE_KEYS.COUPONS, list);

export const getReviewsList = () => getOrSeedArray(STORAGE_KEYS.REVIEWS, INITIAL_REVIEWS);
export const saveReviewsList = list => writeJson(STORAGE_KEYS.REVIEWS, list);

export function getLiveChatMessages() {
    const parsed = readJson(STORAGE_KEYS.LIVE_CHAT, null);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    return INITIAL_LIVE_CHAT;
}
export const saveLiveChatMessages = list => writeJson(STORAGE_KEYS.LIVE_CHAT, list);

export function getHistoricalOrders() {
    const parsed = readJson(STORAGE_KEYS.HISTORICAL_ORDERS, null);
    return Array.isArray(parsed) ? parsed : BASE_HISTORICAL_ORDERS;
}
