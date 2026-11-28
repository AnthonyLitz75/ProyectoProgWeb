/* ============================================================
   features/menu/menu-state.js  –  Estado compartido de Carta y Carrito
   Gestiona carrito, favoritos, stock, cupones, método de pago y toast.
   ============================================================ */

import { qs, clearChildren, svgFromMarkup } from '../../core/dom.js';
import { STORAGE_KEYS, readJson, writeJson } from '../../core/storage.js';
import { INITIAL_STOCK, INITIAL_COUPONS } from '../../core/defaults.js';

export const DEFAULT_FEATURED_DISHES = [
    'lomo-saltado-al-pisco',
    'ceviche-clasico',
    'paella-marina-al-pisco'
];

export const ADD_BTN_SVG = `
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
         stroke="currentColor" stroke-width="2.5" stroke-linecap="round"
         stroke-linejoin="round" aria-hidden="true">
        <line x1="12" y1="5" x2="12" y2="19"/>
        <line x1="5" y1="12" x2="19" y2="12"/>
    </svg>`;

let cart = loadArrayState(STORAGE_KEYS.CART);
let favorites = loadArrayState(STORAGE_KEYS.FAVORITES);
let appliedCoupon = null;
let selectedPaymentMethod = 'Efectivo';
let toastTimer = null;

function loadArrayState(key) {
    const parsed = readJson(key, []);
    return Array.isArray(parsed) ? parsed : [];
}

export function getCart() {
    return cart;
}

export function setCart(nextCart) {
    cart = Array.isArray(nextCart) ? nextCart : [];
}

export function saveCart() {
    writeJson(STORAGE_KEYS.CART, cart);
}

export function getFavorites() {
    return favorites;
}

export function updateFavBadge() {
    const favCountBadge = document.getElementById('favCountBadge');
    if (favCountBadge) {
        favCountBadge.textContent = favorites.length;
    }
    writeJson(STORAGE_KEYS.FAVORITES, favorites);
}

/**
 * Alterna un plato en la lista de favoritos y actualiza el botón visual.
 * @returns {boolean} True si quedó guardado como favorito.
 */
export function toggleFavoriteState(id, name, favBtn) {
    const idx = favorites.indexOf(id);
    const isNowFav = idx === -1;

    if (isNowFav) {
        favorites.push(id);
        showToast(`♥ "${name}" guardado en tus favoritos`);
    } else {
        favorites.splice(idx, 1);
        showToast(`"${name}" quitado de favoritos`);
    }

    favBtn.classList.toggle('is-fav', isNowFav);
    favBtn.textContent = isNowFav ? '♥' : '♡';
    favBtn.setAttribute(
        'aria-label',
        isNowFav ? `Quitar ${name} de favoritos` : `Agregar ${name} a favoritos`
    );
    favBtn.setAttribute('aria-pressed', String(isNowFav));
    updateFavBadge();
    return isNowFav;
}

export function getInitialStock(baseId) {
    const customMap = readJson(STORAGE_KEYS.CUSTOM_STOCK, {});
    if (customMap && Object.prototype.hasOwnProperty.call(customMap, baseId)) {
        return Number(customMap[baseId]);
    }
    return Object.prototype.hasOwnProperty.call(INITIAL_STOCK, baseId)
        ? INITIAL_STOCK[baseId]
        : 8;
}

export function getCartQtyForBaseDish(baseId) {
    return cart.reduce((sum, item) => {
        const itemBaseId = item.baseId || item.id.split('__')[0];
        return itemBaseId === baseId ? sum + item.qty : sum;
    }, 0);
}

export function getRemainingStock(baseId) {
    return Math.max(0, getInitialStock(baseId) - getCartQtyForBaseDish(baseId));
}

export function getAvailableCoupons() {
    const parsed = readJson(STORAGE_KEYS.COUPONS, null);
    return Array.isArray(parsed) ? parsed : INITIAL_COUPONS;
}

export function getAppliedCoupon() {
    return appliedCoupon;
}

export function setAppliedCoupon(coupon) {
    appliedCoupon = coupon || null;
}

export function getSelectedPaymentMethod() {
    return selectedPaymentMethod;
}

export function setSelectedPaymentMethod(method) {
    selectedPaymentMethod = method || 'Efectivo';
}

export function getCartTotals() {
    const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
    let discountAmount = 0;
    if (appliedCoupon && subtotal > 0) {
        discountAmount = appliedCoupon.type === 'percent'
            ? subtotal * (Number(appliedCoupon.value) / 100)
            : Math.min(subtotal, Number(appliedCoupon.value));
    }
    const finalTotal = Math.max(0, subtotal - discountAmount);
    return { subtotal, discountAmount, finalTotal };
}

export function showToast(msg) {
    const toast = document.getElementById('cartToast');
    const toastMsg = document.getElementById('cartToastMsg');
    if (!toast || !toastMsg) return;
    toastMsg.textContent = msg;
    toast.classList.add('cart-toast--visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toast.classList.remove('cart-toast--visible');
    }, 2500);
}

export function flashBtn(btn) {
    if (!btn) return;
    btn.classList.add('btn-add-cart--added');
    btn.textContent = '✔ Agregado';
    setTimeout(() => {
        btn.classList.remove('btn-add-cart--added');
        clearChildren(btn);
        btn.appendChild(svgFromMarkup(ADD_BTN_SVG));
        btn.appendChild(document.createTextNode(' Agregar al pedido'));
    }, 1200);
}
