/* ============================================================
   features/menu/order-tracker.js  –  Seguimiento de Pedido en Vivo
   Persiste la comanda en PostgreSQL, actualiza estado de mesa y
   sincroniza las 4 etapas del tracker en tiempo real.
   ============================================================ */

import { qsa, clearChildren, el } from '../../core/dom.js';
import { STORAGE_KEYS, readJson, writeJson, removeStorage } from '../../core/storage.js';
import { IntipalkaApi } from '../../core/api-client.js';
import {
    getCart,
    getCartTotals,
    getAppliedCoupon,
    getSelectedPaymentMethod,
    showToast
} from './menu-state.js';

const STAGE_LABELS = [
    'Pedido Recibido',
    'En Cocina',
    'Control de Calidad',
    'Servido en Mesa (Completado)'
];

const STAGE_ETAS = [
    '22 - 25 min',
    '14 - 18 min',
    '5 - 8 min',
    '✔ Entregado en mesa'
];

/**
 * Inicializa el seguimiento en vivo de pedidos activos en menu.html.
 */
export function initOrderTracker() {
    const orderTrackFab = document.getElementById('orderTrackFab');
    const orderTrackFabText = document.getElementById('orderTrackFabText');
    const orderTrackerBackdrop = document.getElementById('orderTrackerBackdrop');
    const trackerModalClose = document.getElementById('trackerModalClose');
    const trackerOrderCode = document.getElementById('trackerOrderCode');
    const trackerClientName = document.getElementById('trackerClientName');
    const trackerPaymentMethod = document.getElementById('trackerPaymentMethod');
    const trackerEta = document.getElementById('trackerEta');
    const trackerProgressFill = document.getElementById('trackerProgressFill');
    const trackerStepsList = document.getElementById('trackerStepsList');
    const trackerItemsList = document.getElementById('trackerItemsList');
    const trackerTotalAmount = document.getElementById('trackerTotalAmount');
    const trackerCloseViewBtn = document.getElementById('trackerCloseViewBtn');

    let activeOrder = readJson(STORAGE_KEYS.ACTIVE_ORDER, null);

    function saveActiveOrder() {
        if (!activeOrder) {
            removeStorage(STORAGE_KEYS.ACTIVE_ORDER);
            return;
        }
        writeJson(STORAGE_KEYS.ACTIVE_ORDER, activeOrder);

        const history = readJson(STORAGE_KEYS.ORDERS_HISTORY, []);
        const existingIdx = Array.isArray(history)
            ? history.findIndex(o => o.code === activeOrder.code)
            : -1;
        if (existingIdx >= 0) {
            history[existingIdx] = { ...history[existingIdx], ...activeOrder };
        } else if (Array.isArray(history)) {
            history.unshift({
                ...activeOrder,
                createdAt: new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })
            });
        }
        writeJson(STORAGE_KEYS.ORDERS_HISTORY, history);
    }

    function renderOrderTracker() {
        if (!activeOrder) {
            if (orderTrackFab) orderTrackFab.hidden = true;
            return;
        }

        const isCancelled = Boolean(activeOrder.cancelled || activeOrder.stage === -1);

        if (orderTrackFab) {
            if (activeOrder.stage >= 3) {
                orderTrackFab.hidden = true;
            } else if (isCancelled) {
                orderTrackFab.hidden = false;
                orderTrackFabText.textContent = `✕ ${activeOrder.code} · Pedido Cancelado`;
            } else {
                orderTrackFab.hidden = false;
                orderTrackFabText.textContent =
                    `📍 ${activeOrder.code} · ${STAGE_LABELS[activeOrder.stage] || 'En curso'}`;
            }
        }

        trackerOrderCode.textContent = activeOrder.code;
        trackerClientName.textContent = activeOrder.tableNumber
            ? `${activeOrder.clientName || 'Cliente Intipalka'} · ${activeOrder.tableNumber}`
            : (activeOrder.clientName || 'Cliente Intipalka');
        trackerPaymentMethod.textContent = activeOrder.paid
            ? `${activeOrder.paymentMethod} · ✔ Pagado`
            : activeOrder.paymentMethod;
        trackerEta.textContent = isCancelled ? '✕ Pedido Cancelado' : (STAGE_ETAS[activeOrder.stage] || '15 min');
        trackerTotalAmount.textContent = `S/ ${Number(activeOrder.total).toFixed(2)}`;

        const progressPercent = isCancelled ? 0 : (((activeOrder.stage + 1) / 4) * 100);
        trackerProgressFill.style.width = `${progressPercent}%`;

        if (trackerStepsList) {
            qsa('.tracker-step', trackerStepsList).forEach(stepEl => {
                const idx = parseInt(stepEl.dataset.step, 10);
                const statusEl = stepEl.querySelector('.tracker-step-status');
                stepEl.classList.remove('is-completed', 'is-active');

                if (isCancelled) {
                    if (statusEl) statusEl.textContent = '✕ Cancelado';
                } else if (activeOrder.stage >= 3 || idx < activeOrder.stage) {
                    stepEl.classList.add('is-completed');
                    if (statusEl) statusEl.textContent = '✔ Completado';
                } else if (idx === activeOrder.stage) {
                    stepEl.classList.add('is-active');
                    if (statusEl) statusEl.textContent = '● En curso';
                } else if (statusEl) {
                    statusEl.textContent = 'Pendiente';
                }
            });
        }

        if (trackerItemsList) {
            clearChildren(trackerItemsList);
            activeOrder.items.forEach(item => {
                const labelChildren = [
                    el('strong', {}, `${item.qty}x`),
                    ` ${item.name || ''}`
                ];
                if (item.customNote) {
                    labelChildren.push(' ', el('em', {}, `(${item.customNote})`));
                }
                trackerItemsList.appendChild(
                    el('li', {},
                        el('span', {}, ...labelChildren),
                        el('span', {}, `S/ ${(item.price * item.qty).toFixed(2)}`)
                    )
                );
            });
        }
    }

    function closeOrderTrackerModal() {
        if (orderTrackerBackdrop) orderTrackerBackdrop.classList.remove('modal--open');
    }

    function syncActiveOrderFromStorage() {
        activeOrder = readJson(STORAGE_KEYS.ACTIVE_ORDER, null);
        if (!activeOrder && orderTrackerBackdrop?.classList.contains('modal--open')) {
            closeOrderTrackerModal();
        }
        if (activeOrder) {
            const history = readJson(STORAGE_KEYS.ORDERS_HISTORY, []);
            const found = Array.isArray(history) ? history.find(o => o.code === activeOrder.code) : null;
            if (found) {
                activeOrder.stage = found.stage;
                activeOrder.paid = found.paid;
                activeOrder.cancelled = found.cancelled;
            }
        }
        renderOrderTracker();
    }

    function openOrderTrackerModal() {
        syncActiveOrderFromStorage();
        if (!activeOrder || !orderTrackerBackdrop) return;
        orderTrackerBackdrop.classList.add('modal--open');
        trackerModalClose?.focus();
    }

    function startOrderTracking(clientName) {
        const cart = getCart();
        if (cart.length === 0) return null;

        const randomNum = Math.floor(1000 + Math.random() * 9000);
        const { discountAmount, finalTotal } = getCartTotals();
        const coupon = getAppliedCoupon();
        const paymentMethod = getSelectedPaymentMethod();
        const tableSelectEl = document.getElementById('clientTableSelect');
        const selectedTable = tableSelectEl ? tableSelectEl.value : 'Mesa 01';
        const opCodeInput = document.getElementById('digitalPayOpCode');
        const opCodeVal = (opCodeInput && paymentMethod.toLowerCase().includes('digital'))
            ? opCodeInput.value.trim()
            : '';
        const finalPaymentLabel = opCodeVal
            ? `${paymentMethod} · Op. #${opCodeVal}`
            : paymentMethod;

        const previousOrder = activeOrder ? { ...activeOrder } : null;
        const optimisticCode = `#INTI-${randomNum}`;

        activeOrder = {
            code: optimisticCode,
            clientName: clientName || 'Cliente Intipalka',
            tableNumber: selectedTable,
            paymentMethod: finalPaymentLabel,
            operationCode: opCodeVal,
            total: finalTotal,
            couponCode: coupon ? coupon.code : '',
            discountAmount,
            stage: 0,
            items: cart.map(i => ({ ...i }))
        };

        const tablesList = readJson(STORAGE_KEYS.TABLES_MAP, null);
        if (Array.isArray(tablesList)) {
            const foundTbl = tablesList.find(t => t.name === selectedTable);
            if (foundTbl) {
                foundTbl.status = 'Ocupada';
                foundTbl.guest = `${activeOrder.clientName} (${activeOrder.code})`;
                writeJson(STORAGE_KEYS.TABLES_MAP, tablesList);
            }
        }

        saveActiveOrder();
        renderOrderTracker();

        IntipalkaApi.createOrder({
            code: activeOrder.code,
            clientName: activeOrder.clientName,
            tableNumber: activeOrder.tableNumber,
            paymentMethod: activeOrder.paymentMethod,
            operationCode: activeOrder.operationCode,
            couponCode: activeOrder.couponCode,
            items: activeOrder.items.map(it => ({
                baseId: it.baseId || (it.id ? it.id.split('__')[0] : ''),
                name: it.name,
                qty: it.qty,
                price: it.price,
                customNote: it.customNote || ''
            }))
        })
            .then(savedOrder => {
                if (savedOrder && savedOrder.code) {
                    activeOrder = { ...activeOrder, ...savedOrder };
                    saveActiveOrder();
                    renderOrderTracker();
                }
                return IntipalkaApi.syncFromDatabase();
            })
            .catch(err => {
                if (IntipalkaApi.isOnline()) {
                    const currentHistory = readJson(STORAGE_KEYS.ORDERS_HISTORY, []);
                    if (Array.isArray(currentHistory)) {
                        writeJson(
                            STORAGE_KEYS.ORDERS_HISTORY,
                            currentHistory.filter(o => o.code !== optimisticCode)
                        );
                    }
                    activeOrder = previousOrder;
                    saveActiveOrder();
                    renderOrderTracker();
                    IntipalkaApi.syncFromDatabase()
                        .then(() => syncActiveOrderFromStorage())
                        .catch(() => {});
                }
                showToast(err?.message || 'No se pudo sincronizar tu pedido con el servidor');
            });

        return activeOrder;
    }

    if (orderTrackFab) orderTrackFab.addEventListener('click', openOrderTrackerModal);
    if (trackerModalClose) trackerModalClose.addEventListener('click', closeOrderTrackerModal);
    if (trackerCloseViewBtn) trackerCloseViewBtn.addEventListener('click', closeOrderTrackerModal);
    if (orderTrackerBackdrop) {
        orderTrackerBackdrop.addEventListener('click', e => {
            if (e.target === orderTrackerBackdrop) closeOrderTrackerModal();
        });
    }

    if (activeOrder) syncActiveOrderFromStorage();

    return {
        startOrderTracking,
        syncActiveOrderFromStorage,
        openOrderTrackerModal,
        closeOrderTrackerModal
    };
}
