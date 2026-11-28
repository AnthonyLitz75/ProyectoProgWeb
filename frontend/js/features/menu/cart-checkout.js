/* ============================================================
   features/menu/cart-checkout.js  –  Modal de Confirmación y WhatsApp
   ============================================================ */

import { clearChildren, el } from '../../core/dom.js';
import {
    getCart,
    getAppliedCoupon,
    getSelectedPaymentMethod,
    getCartTotals,
    showToast
} from './menu-state.js';

export function initCheckoutModal({
    closeDrawer,
    clearCart,
    onStartOrderTracking,
    onOpenTrackerModal
}) {
    const modalBackdrop = document.getElementById('orderModalBackdrop');
    const modalClose = document.getElementById('modalClose');
    const modalBody = document.getElementById('modalBody');
    const modalSummary = document.getElementById('modalSummary');
    const modalTotalEl = document.getElementById('modalTotal');
    const modalSuccess = document.getElementById('modalSuccess');
    const modalConfirmBtn = document.getElementById('modalConfirmBtn');
    const clientNameInput = document.getElementById('clientName');
    const modalSuccessMsg = document.getElementById('modalSuccessMsg');
    const openTrackerFromSuccess = document.getElementById('openTrackerFromSuccessBtn');

    function openModal() {
        const cart = getCart();
        const { discountAmount, finalTotal } = getCartTotals();
        const coupon = getAppliedCoupon();

        clearChildren(modalSummary);
        cart.forEach(item => {
            const labelNodes = [item.name || ''];
            if (item.customNote) {
                labelNodes.push(
                    ' ',
                    el('small', {
                        className: 'modal-item-note',
                        textContent: `(${item.customNote})`
                    })
                );
            }
            labelNodes.push(` × ${item.qty}`);
            modalSummary.appendChild(
                el('li', {},
                    el('span', {}, ...labelNodes),
                    el('span', {}, `S/ ${(item.price * item.qty).toFixed(2)}`)
                )
            );
        });

        if (coupon && discountAmount > 0) {
            modalSummary.appendChild(
                el('li', { className: 'modal-coupon-line' },
                    el('span', {}, `🎟️ Cupón (${coupon.code})`),
                    el('span', {}, `− S/ ${discountAmount.toFixed(2)}`)
                )
            );
        }

        modalTotalEl.textContent = `S/ ${finalTotal.toFixed(2)}`;
        modalBody.style.display = '';
        modalSuccess.classList.remove('modal-success--visible');
        clientNameInput.value = '';

        modalBackdrop.classList.add('modal--open');
        closeDrawer();
        setTimeout(() => clientNameInput.focus(), 350);
    }

    function closeModal() {
        modalBackdrop.classList.remove('modal--open');
    }

    function sendOrderViaWhatsapp() {
        const cart = getCart();
        if (cart.length === 0) {
            showToast('Agrega al menos un plato antes de enviar');
            return;
        }

        const name = clientNameInput ? clientNameInput.value.trim() : '';
        const order = onStartOrderTracking(name || 'Cliente WhatsApp');
        const orderCode = order?.code || '';

        const greeting = name
            ? `Hola *El Intipalka* 🍷, soy *${name}* (Pedido *${orderCode}*) y deseo realizar el siguiente pedido:`
            : `Hola *El Intipalka* 🍷, deseo realizar el siguiente pedido (*${orderCode}*):`;

        const { discountAmount, finalTotal } = getCartTotals();
        const coupon = getAppliedCoupon();
        const couponLine = (coupon && discountAmount > 0)
            ? `\n🎟️ *Cupón (${coupon.code}):* -S/ ${discountAmount.toFixed(2)}`
            : '';

        const lines = cart.map(item => {
            const noteStr = item.customNote ? ` _(${item.customNote})_` : '';
            return `• ${item.qty}x ${item.name}${noteStr} — S/ ${(item.price * item.qty).toFixed(2)}`;
        });
        const text = `${greeting}\n\n${lines.join('\n')}${couponLine}\n\n💳 *Método de pago:* ${getSelectedPaymentMethod()}\n*Total estimado: S/ ${finalTotal.toFixed(2)}*`;

        clearCart();

        const url = `https://api.whatsapp.com/send?phone=51965397086&text=${encodeURIComponent(text)}`;
        const link = el('a', { href: url, target: '_blank', rel: 'noopener noreferrer' });
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        closeDrawer();
        closeModal();
        onOpenTrackerModal();
        showToast('Redirigiendo a WhatsApp y activando seguimiento...');
    }

    modalClose.addEventListener('click', closeModal);
    modalBackdrop.addEventListener('click', e => {
        if (e.target === modalBackdrop) closeModal();
    });

    if (openTrackerFromSuccess) {
        openTrackerFromSuccess.addEventListener('click', () => {
            closeModal();
            onOpenTrackerModal();
        });
    }

    modalConfirmBtn.addEventListener('click', () => {
        const name = clientNameInput.value.trim();
        if (!name) {
            clientNameInput.style.borderColor = '#e53935';
            clientNameInput.focus();
            return;
        }
        clientNameInput.style.borderColor = '';

        const order = onStartOrderTracking(name);
        modalBody.style.display = 'none';
        modalSuccess.classList.add('modal-success--visible');
        modalSuccessMsg.textContent =
            `Gracias, ${name}. Tu pedido (${order?.code || ''}) con pago mediante ${getSelectedPaymentMethod()} está en preparación.`;

        setTimeout(() => {
            clearCart();
            if (modalBackdrop.classList.contains('modal--open')) {
                closeModal();
                onOpenTrackerModal();
            }
        }, 2200);
    });

    const modalWhatsappBtn = document.getElementById('modalWhatsappBtn');
    const cartWhatsappBtn = document.getElementById('cartWhatsappBtn');
    if (modalWhatsappBtn) modalWhatsappBtn.addEventListener('click', sendOrderViaWhatsapp);
    if (cartWhatsappBtn) cartWhatsappBtn.addEventListener('click', sendOrderViaWhatsapp);

    return {
        openModal,
        closeModal,
        isModalOpen: () => modalBackdrop.classList.contains('modal--open')
    };
}
