/* ============================================================
   features/menu/cart-drawer.js  –  Carrito Lateral y Cupones
   ============================================================ */

import {
    sanitizeImageUrl,
    qs,
    qsa,
    el,
    clearChildren,
    svgFromMarkup
} from '../../core/dom.js';
import {
    getCart,
    setCart,
    saveCart,
    getRemainingStock,
    getAvailableCoupons,
    getAppliedCoupon,
    setAppliedCoupon,
    setSelectedPaymentMethod,
    getCartTotals,
    showToast
} from './menu-state.js';
import { initCheckoutModal } from './cart-checkout.js';

const PAYMENT_HELPER_TEXTS = {
    'Efectivo': 'Pago en efectivo al recibir tu pedido o directamente en mesa.',
    'Tarjeta (Visa / Mastercard)': 'Aceptamos todas las tarjetas Visa, Mastercard y Amex (POS inalámbrico).',
    'Pago Digital (Yape / Plin)': 'Yape / Plin oficial El Intipalka: 965 397 086 (a nombre de Viñas Queirolo).'
};

const EMPTY_CART_SVG = `<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#888" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>`;

function buildCartItemRow(item, onChangeQty, onRemove) {
    const img = el('img', {
        className: 'cart-item-img',
        src: sanitizeImageUrl(item.img),
        alt: item.name || 'Plato'
    });
    img.addEventListener('error', () => { img.style.display = 'none'; });

    const infoChildren = [el('p', { className: 'cart-item-name', textContent: item.name })];
    if (item.customNote) {
        infoChildren.push(el('p', { className: 'cart-item-custom', textContent: item.customNote }));
    }
    infoChildren.push(el('p', {
        className: 'cart-item-price',
        textContent: `S/ ${Number(item.price).toFixed(2)} c/u`
    }));

    const decBtn = el('button', { className: 'qty-btn qty-dec', textContent: '−', onclick: () => onChangeQty(item.id, -1) });
    decBtn.setAttribute('aria-label', 'Quitar uno');
    const incBtn = el('button', { className: 'qty-btn qty-inc', textContent: '+', onclick: () => onChangeQty(item.id, +1) });
    incBtn.setAttribute('aria-label', 'Agregar uno');

    const removeBtn = el('button', {
        className: 'cart-item-remove',
        textContent: 'Eliminar',
        onclick: () => onRemove(item.id)
    });
    removeBtn.setAttribute('aria-label', `Eliminar ${item.name}`);

    return el('div', { className: 'cart-item', dataset: { id: item.id } },
        img,
        el('div', {}, ...infoChildren),
        el('div', { className: 'cart-item-controls' },
            el('div', { className: 'qty-controls' },
                decBtn,
                el('span', { className: 'qty-value', textContent: String(item.qty) }),
                incBtn
            ),
            removeBtn
        )
    );
}

/**
 * Inicializa el drawer lateral del carrito, cupones, pagos, confirmación y WhatsApp.
 */
export function initCartDrawer({
    onCartChanged,
    onStartOrderTracking,
    onOpenTrackerModal,
    isDishModalOpen,
    onCloseDishModal
}) {
    const drawer = document.getElementById('cartDrawer');
    const overlay = document.getElementById('cartOverlay');
    const fab = document.getElementById('cartFab');
    const closeBtn = document.getElementById('cartClose');
    const itemsEl = document.getElementById('cartItems');
    const totalEl = document.getElementById('cartTotal');
    const badge = document.getElementById('cartBadge');
    const checkoutBtn = document.getElementById('cartCheckoutBtn');
    const clearBtn = document.getElementById('cartClearBtn');

    const couponInput = document.getElementById('cartCouponInput');
    const couponApplyBtn = document.getElementById('cartCouponApplyBtn');
    const couponStatusEl = document.getElementById('cartCouponStatus');

    function renderCart() {
        const cart = getCart();
        saveCart();
        if (onCartChanged) onCartChanged();

        const totalQty = cart.reduce((s, i) => s + i.qty, 0);
        badge.textContent = totalQty;
        badge.dataset.count = totalQty;

        const { discountAmount, finalTotal } = getCartTotals();
        const coupon = getAppliedCoupon();
        totalEl.textContent = `S/ ${finalTotal.toFixed(2)}`;
        if (couponStatusEl && coupon) {
            couponStatusEl.hidden = false;
            couponStatusEl.className = 'cart-coupon-status is-ok';
            couponStatusEl.textContent = `✔ Cupón ${coupon.code} aplicado (−S/ ${discountAmount.toFixed(2)})`;
        }

        checkoutBtn.disabled = cart.length === 0;
        const cartWaBtn = document.getElementById('cartWhatsappBtn');
        if (cartWaBtn) cartWaBtn.disabled = cart.length === 0;

        clearChildren(itemsEl);
        if (cart.length === 0) {
            itemsEl.appendChild(
                el('div', { className: 'cart-empty' },
                    svgFromMarkup(EMPTY_CART_SVG),
                    el('p', {}, 'Tu pedido está vacío.', el('br'), '¡Elige tus platos favoritos!')
                )
            );
            return;
        }

        cart.forEach(item => {
            itemsEl.appendChild(buildCartItemRow(item, changeQty, removeItem));
        });
    }

    function addToCart({ id, baseId, name, price, img, customNote = '', qtyToAdd = 1 }) {
        const resolvedBaseId = baseId || id.split('__')[0];
        const remaining = getRemainingStock(resolvedBaseId);
        if (remaining <= 0) {
            showToast(`"${name}" está agotado`);
            return;
        }

        const finalQtyToAdd = Math.min(qtyToAdd, remaining);
        const cart = getCart();
        const existing = cart.find(i => i.id === id);
        if (existing) existing.qty += finalQtyToAdd;
        else cart.push({ id, baseId: resolvedBaseId, name, price, img, customNote, qty: finalQtyToAdd });

        renderCart();
        showToast(
            finalQtyToAdd > 1
                ? `${finalQtyToAdd}x "${name}" agregados al pedido`
                : `"${name}" agregado al pedido`
        );
    }

    function changeQty(id, delta) {
        const cart = getCart();
        const item = cart.find(i => i.id === id);
        if (!item) return;

        if (delta > 0) {
            const resolvedBaseId = item.baseId || item.id.split('__')[0];
            if (getRemainingStock(resolvedBaseId) <= 0) {
                showToast(`No hay más stock disponible de "${item.name}"`);
                return;
            }
        }

        item.qty += delta;
        if (item.qty <= 0) setCart(cart.filter(i => i.id !== id));
        renderCart();
    }

    function removeItem(id) {
        const rowNode = qs(`.cart-item[data-id="${CSS.escape(id)}"]`, itemsEl);
        if (rowNode && rowNode.parentNode === itemsEl) itemsEl.removeChild(rowNode);
        setCart(getCart().filter(i => i.id !== id));
        renderCart();
    }

    function clearCart() {
        clearChildren(itemsEl);
        setCart([]);
        renderCart();
    }

    function syncPaymentMethod(methodValue) {
        setSelectedPaymentMethod(methodValue);
        qsa('input[name="drawerPaymentMethod"], input[name="modalPaymentMethod"]').forEach(radio => {
            const isMatch = radio.value === methodValue;
            radio.checked = isMatch;
            const pill = radio.closest('.payment-pill');
            if (pill) pill.classList.toggle('active', isMatch);
        });

        const helperText = PAYMENT_HELPER_TEXTS[methodValue] || '';
        const drawerHelper = document.getElementById('drawerPaymentHelper');
        const modalHelper = document.getElementById('modalPaymentHelper');
        const qrBoxEl = document.getElementById('modalYapePlinQrBox');
        if (drawerHelper) drawerHelper.textContent = helperText;
        if (modalHelper) modalHelper.textContent = helperText;
        if (qrBoxEl) qrBoxEl.hidden = !methodValue.toLowerCase().includes('digital');
    }

    function openDrawer() {
        drawer.classList.add('cart-drawer--open');
        overlay.classList.add('cart-overlay--visible');
        overlay.setAttribute('aria-hidden', 'false');
        closeBtn.focus();
    }

    function closeDrawer() {
        drawer.classList.remove('cart-drawer--open');
        overlay.classList.remove('cart-overlay--visible');
        overlay.setAttribute('aria-hidden', 'true');
        fab.focus();
    }

    const checkout = initCheckoutModal({
        closeDrawer,
        clearCart,
        onStartOrderTracking,
        onOpenTrackerModal
    });

    const copyYapePhoneBtn = document.getElementById('copyYapePhoneBtn');
    if (copyYapePhoneBtn) {
        copyYapePhoneBtn.addEventListener('click', () => {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText('965397086').catch(() => {});
            }
            copyYapePhoneBtn.textContent = '✓ Copiado';
            setTimeout(() => { copyYapePhoneBtn.textContent = '📋 Copiar'; }, 1800);
        });
    }

    qsa('input[name="drawerPaymentMethod"], input[name="modalPaymentMethod"]').forEach(radio => {
        radio.addEventListener('change', e => syncPaymentMethod(e.target.value));
    });

    if (couponApplyBtn && couponInput && couponStatusEl) {
        couponApplyBtn.addEventListener('click', () => {
            const code = couponInput.value.trim().toUpperCase();
            if (!code) {
                setAppliedCoupon(null);
                couponStatusEl.hidden = true;
                renderCart();
                return;
            }
            const match = getAvailableCoupons().find(c => c.code.toUpperCase() === code && c.active);
            if (!match) {
                setAppliedCoupon(null);
                couponStatusEl.hidden = false;
                couponStatusEl.className = 'cart-coupon-status is-error';
                couponStatusEl.textContent = '✕ Cupón no válido o inactivo.';
                renderCart();
                return;
            }
            setAppliedCoupon(match);
            renderCart();
            showToast(`🎟️ Cupón ${match.code} aplicado a tu pedido`);
        });
    }

    fab.addEventListener('click', openDrawer);
    closeBtn.addEventListener('click', closeDrawer);
    overlay.addEventListener('click', closeDrawer);
    clearBtn.addEventListener('click', clearCart);
    checkoutBtn.addEventListener('click', checkout.openModal);

    document.addEventListener('keydown', e => {
        if (e.key !== 'Escape') return;
        if (drawer.classList.contains('cart-drawer--open')) closeDrawer();
        if (checkout.isModalOpen()) checkout.closeModal();
        if (isDishModalOpen && isDishModalOpen()) onCloseDishModal();
    });

    renderCart();
    return { addToCart, renderCart, clearCart, openDrawer, closeDrawer };
}
