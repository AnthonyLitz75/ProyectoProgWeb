/* ============================================================
   features/admin/admin-receipt.js  –  Boleta de Venta Electrónica
   ============================================================ */

import { clearChildren, el } from '../../core/dom.js';
import { getOrderTableNumber } from './admin-shared.js';

export function initOrderReceiptModal() {
    const receiptBackdrop = document.getElementById('adminReceiptModalBackdrop');
    const receiptPaper = document.getElementById('adminReceiptPaperContent');
    const receiptPrintNow = document.getElementById('adminReceiptPrintNowBtn');
    const receiptCloseBtn = document.getElementById('adminReceiptCloseBtn');

    function closeOrderReceiptModal() {
        if (receiptBackdrop) receiptBackdrop.hidden = true;
    }

    if (receiptCloseBtn) receiptCloseBtn.addEventListener('click', closeOrderReceiptModal);
    if (receiptBackdrop) {
        receiptBackdrop.addEventListener('click', e => {
            if (e.target === receiptBackdrop) closeOrderReceiptModal();
        });
    }
    if (receiptPrintNow) {
        receiptPrintNow.addEventListener('click', () => window.print());
    }

    function openOrderReceiptModal(order) {
        if (!receiptBackdrop || !receiptPaper || !order) return;
        const total = Number(order.total || 0);
        const subtotalGravado = total / 1.18;
        const igvAmount = total - subtotalGravado;
        const isPaid = Boolean(order.paid || order.stage >= 3);

        clearChildren(receiptPaper);

        const brandHead = el('div', { className: 'receipt-brand-head' },
            el('img', { src: 'assets/icons/logo-intipalka.svg', alt: 'El Intipalka', width: '42', height: '42' }),
            el('h3', { id: 'receiptModalTitle', textContent: 'EL INTIPALKA — RESTAURANTE & VIÑEDOS' }),
            el('p', { textContent: 'RUC: 20512345678 · Carretera San José de los Molinos Km 11, Ica' }),
            el('div', { className: 'receipt-doc-box' },
                el('strong', { textContent: 'BOLETA DE VENTA ELECTRÓNICA' }),
                el('span', { textContent: order.code || '' })
            )
        );

        const metaGrid = el('div', { className: 'receipt-meta-grid' },
            el('div', {}, el('span', { textContent: 'Cliente:' }), ' ', el('strong', { textContent: order.clientName || '' })),
            el('div', {}, el('span', { textContent: 'Ubicación:' }), ' ', el('strong', { textContent: `🪑 ${getOrderTableNumber(order, 0)}` })),
            el('div', {}, el('span', { textContent: 'Fecha / Hora:' }), ' ', el('strong', { textContent: order.createdAt || 'Hoy' })),
            el('div', {}, el('span', { textContent: 'Método de Pago:' }), ' ', el('strong', { textContent: order.paymentMethod || '' })),
            el('div', {}, el('span', { textContent: 'Estado Cuenta:' }), ' ', el('strong', { textContent: isPaid ? '✔ PAGADO (CANCELADO)' : '⏳ PENDIENTE' }))
        );

        const tbody = el('tbody');
        (order.items || []).forEach(it => {
            const descCell = el('td', {}, it.name || '');
            if (it.customNote) {
                descCell.append(el('br'), el('small', { style: { color: '#666' }, textContent: `(${it.customNote})` }));
            }
            tbody.appendChild(
                el('tr', {},
                    el('td', { textContent: String(Number(it.qty || 1)) }),
                    descCell,
                    el('td', { style: { textAlign: 'right' }, textContent: `S/ ${Number(it.price || 0).toFixed(2)}` }),
                    el('td', { style: { textAlign: 'right' }, textContent: `S/ ${(Number(it.price || 0) * Number(it.qty || 1)).toFixed(2)}` })
                )
            );
        });

        const tableEl = el('table', { className: 'receipt-items-table' },
            el('thead', {},
                el('tr', {},
                    el('th', { textContent: 'Cant.' }),
                    el('th', { textContent: 'Descripción' }),
                    el('th', { style: { textAlign: 'right' }, textContent: 'P. Unit' }),
                    el('th', { style: { textAlign: 'right' }, textContent: 'Importe' })
                )
            ),
            tbody
        );

        const totalsBox = el('div', { className: 'receipt-totals-box' });
        if (order.couponCode) {
            totalsBox.appendChild(
                el('div', { className: 'receipt-tot-row' },
                    el('span', { textContent: `Cupón Aplicado (${order.couponCode}):` }),
                    ' ',
                    el('strong', { textContent: `− S/ ${Number(order.discountAmount || 0).toFixed(2)}` })
                )
            );
        }
        totalsBox.append(
            el('div', { className: 'receipt-tot-row' },
                el('span', { textContent: 'Op. Gravada (Sin IGV):' }), ' ', el('span', { textContent: `S/ ${subtotalGravado.toFixed(2)}` })
            ),
            el('div', { className: 'receipt-tot-row' },
                el('span', { textContent: 'I.G.V. (18%):' }), ' ', el('span', { textContent: `S/ ${igvAmount.toFixed(2)}` })
            ),
            el('div', { className: 'receipt-tot-row receipt-tot-final' },
                el('span', { textContent: 'IMPORTE TOTAL:' }), ' ', el('strong', { textContent: `S/ ${total.toFixed(2)}` })
            )
        );

        receiptPaper.append(
            brandHead,
            metaGrid,
            tableEl,
            totalsBox,
            el('p', { className: 'receipt-thanks-foot', textContent: '¡Gracias por su visita al Valle del Sol — El Intipalka!' })
        );
        receiptBackdrop.hidden = false;
    }

    return { openOrderReceiptModal, closeOrderReceiptModal };
}
