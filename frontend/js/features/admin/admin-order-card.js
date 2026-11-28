/* ============================================================
   features/admin/admin-order-card.js  –  Tarjeta de Comanda Admin
   ============================================================ */

import { el, svgFromMarkup } from '../../core/dom.js';
import { STAGE_LABELS, ADMIN_SVGS, getOrderTableNumber } from './admin-shared.js';

export function buildOrderCard(order, orderIdx) {
    const isPaid = Boolean(order.paid);
    const tableNum = getOrderTableNumber(order, orderIdx);

    const leftHeader = [
        el('span', { className: 'admin-order-code', textContent: order.code || '' }),
        el('strong', { className: 'admin-order-client' }, svgFromMarkup(ADMIN_SVGS.user), ` ${order.clientName || ''}`),
        el('span', { className: 'admin-table-num-badge', title: 'Mesa donde se encuentra el cliente', textContent: `🪑 ${tableNum}` }),
        el('span', { className: 'admin-order-time' }, svgFromMarkup(ADMIN_SVGS.clock), ` ${order.createdAt || 'Hoy'}`)
    ];
    if (order.couponCode) {
        leftHeader.push(el('span', { className: 'admin-cat-pill', textContent: `Cupón: ${order.couponCode}` }));
    }

    const paidPill = el('span', {
        className: `admin-paid-toggle-btn ${isPaid ? 'is-paid' : 'is-unpaid'}`,
        dataset: { action: 'toggle-paid' },
        title: 'Haz clic para cambiar el estado de pago'
    }, svgFromMarkup(isPaid ? ADMIN_SVGS.check : ADMIN_SVGS.clock), isPaid ? ' PAGADO (CANCELADO)' : ' PENDIENTE DE PAGO');

    const itemsUl = el('ul', { className: 'admin-order-items' });
    (order.items || []).forEach(it => {
        const labelParts = [el('strong', { textContent: `${Number(it.qty || 1)}x` }), ` ${it.name || ''}`];
        if (it.customNote) {
            labelParts.push(' ', el('em', { className: 'admin-item-note', textContent: `(${it.customNote})` }));
        }
        itemsUl.appendChild(
            el('li', {},
                el('span', {}, ...labelParts),
                el('span', { textContent: `S/ ${(Number(it.price || 0) * Number(it.qty || 1)).toFixed(2)}` })
            )
        );
    });

    const stageButtons = STAGE_LABELS.map((label, idx) =>
        el('button', {
            type: 'button',
            className: `admin-stage-btn ${order.stage === idx ? 'is-current' : ''}`,
            dataset: { code: order.code || '', stage: String(idx) },
            textContent: label
        })
    );

    const togglePaidBtn = el('button', {
        type: 'button',
        className: `admin-stage-btn admin-stage-btn--paid ${isPaid ? 'is-paid-active' : ''}`,
        dataset: { action: 'toggle-paid' },
        title: 'Marcar cuando el cliente ya pagó (canceló) su pedido'
    }, svgFromMarkup(isPaid ? ADMIN_SVGS.check : ADMIN_SVGS.dollar), isPaid ? ' Pedido Pagado (Cancelado)' : ' Marcar Pedido Pagado');

    const receiptBtn = el('button', {
        type: 'button',
        className: 'admin-stage-btn',
        dataset: { action: 'print-receipt' },
        title: 'Generar e imprimir Boleta de Venta Electrónica de este pedido'
    }, svgFromMarkup(ADMIN_SVGS.printer), ' Imprimir Boleta');

    const deleteBtn = el('button', {
        type: 'button',
        className: 'admin-stage-btn res-act-cancel',
        dataset: { action: 'delete-order' },
        title: 'Eliminar pedido cuando el cliente ya fue atendido y se retiró'
    }, svgFromMarkup(ADMIN_SVGS.trash), ' Liberar mesa / Eliminar');

    return el('article', {
        className: `admin-order-card stage-${order.stage} ${isPaid ? 'is-order-paid' : ''}`
    },
        el('div', { className: 'admin-order-top' },
            el('div', {}, ...leftHeader),
            el('div', { className: 'admin-order-right' },
                el('span', { className: 'admin-payment-tag' }, svgFromMarkup(ADMIN_SVGS.card), ` ${order.paymentMethod || ''}`),
                paidPill,
                el('strong', { className: 'admin-order-total', textContent: `S/ ${Number(order.total || 0).toFixed(2)}` })
            )
        ),
        itemsUl,
        el('div', { className: 'admin-order-footer' },
            el('span', { className: 'admin-stage-label', textContent: 'Cambiar estado del seguimiento y pago:' }),
            el('div', { className: 'admin-stage-group' }, ...stageButtons, togglePaidBtn, receiptBtn, deleteBtn)
        )
    );
}
