/* ============================================================
   features/admin/admin-orders.js  –  Pedidos en Vivo y Alertas
   ============================================================ */

import { qs, qsa, clearChildren, el } from '../../core/dom.js';
import {
    STORAGE_KEYS,
    readJson,
    writeJson,
    removeStorage
} from '../../core/storage.js';
import { IntipalkaApi } from '../../core/api-client.js';
import {
    STAGE_LABELS,
    showAdminToast,
    playKitchenChime,
    getOrders,
    saveOrders,
    slugifyDishName
} from './admin-shared.js';
import { initOrderReceiptModal } from './admin-receipt.js';
import { buildOrderCard } from './admin-order-card.js';

/**
 * Inicializa la pestaña de Pedidos en Vivo, alertas en tiempo real y boleta.
 */
export function initOrdersModule({ onRenderAll }) {
    const ordersListEl = document.getElementById('adminOrdersList');
    const addDemoOrderBtn = document.getElementById('adminAddDemoOrderBtn');
    const { openOrderReceiptModal } = initOrderReceiptModal();

    function renderLiveAlertsPanel(allDishes, stockMap, validOrders, msgList) {
        const alertsPanel = document.getElementById('adminLiveAlertsPanel');
        if (!alertsPanel) return;

        const soldOutList = allDishes.filter(d => Number(stockMap[d.id] ?? d.defaultStock) <= 0);
        const lowStockList = allDishes.filter(d => {
            const q = Number(stockMap[d.id] ?? d.defaultStock);
            return q > 0 && q <= 3;
        });
        const unpaidOrders = validOrders.filter(o => !o.paid);
        const pendingMsgs = msgList.filter(m => m.status !== 'Respondido');

        const alerts = [];
        if (soldOutList.length > 0) {
            alerts.push({
                type: 'critical',
                tab: 'stock',
                title: `Alerta de Stock Agotado (${soldOutList.length})`,
                desc: soldOutList.map(d => d.name).join(', ')
            });
        }
        if (lowStockList.length > 0) {
            alerts.push({
                type: 'warning',
                tab: 'stock',
                title: `Stock Bajo por Agotarse (${lowStockList.length})`,
                desc: lowStockList.map(d => `${d.name} (${stockMap[d.id]} uds.)`).join(', ')
            });
        }
        if (unpaidOrders.length > 0) {
            alerts.push({
                type: 'info',
                tab: 'pedidos',
                title: `Cuentas Pendientes de Pago (${unpaidOrders.length})`,
                desc: unpaidOrders.map(o => `${o.code} (${o.clientName})`).join(' · ')
            });
        }
        if (pendingMsgs.length > 0) {
            alerts.push({
                type: 'msg',
                tab: 'mensajes',
                title: `Consultas sin Responder (${pendingMsgs.length})`,
                desc: 'Mensajes pendientes en el buzón de atención al cliente'
            });
        }

        clearChildren(alertsPanel);
        alerts.forEach(al => {
            const pill = el('button', {
                type: 'button',
                className: `admin-alert-chip admin-alert-chip--${al.type}`
            },
                el('span', { className: 'admin-alert-dot' }),
                el('div', { className: 'admin-alert-text' },
                    el('strong', { textContent: `${al.title}: ` }),
                    el('span', { textContent: al.desc })
                )
            );
            pill.addEventListener('click', () => qs(`.admin-nav-btn[data-tab="${al.tab}"]`)?.click());
            alertsPanel.appendChild(pill);
        });
    }

    function renderOrdersSection(orders) {
        if (!ordersListEl) return;
        clearChildren(ordersListEl);

        if (orders.length === 0) {
            ordersListEl.appendChild(
                el('p', { className: 'admin-empty-msg', textContent: 'No hay pedidos registrados en este momento.' })
            );
            return;
        }

        orders.forEach((order, orderIdx) => {
            const card = buildOrderCard(order, orderIdx);

            qs('[data-action="print-receipt"]', card)?.addEventListener('click', () => openOrderReceiptModal(order));

            qsa('.admin-stage-btn[data-stage]', card).forEach(btn => {
                btn.addEventListener('click', () => {
                    const newStage = parseInt(btn.dataset.stage, 10);
                    const allOrders = getOrders();
                    const target = allOrders.find(o => o.code === order.code);
                    if (!target) return;
                    target.stage = newStage;
                    saveOrders(allOrders);
                    writeJson(STORAGE_KEYS.ACTIVE_ORDER, target);
                    IntipalkaApi.updateOrderStage(order.code, newStage).catch(err => {
                        showAdminToast(err?.message || `Error al actualizar etapa de ${order.code}`);
                        IntipalkaApi.syncFromDatabase();
                    });
                    onRenderAll();
                    showAdminToast(`Pedido ${order.code} marcado en: ${STAGE_LABELS[newStage]}`);
                });
            });

            qsa('[data-action="toggle-paid"]', card).forEach(btn => {
                btn.addEventListener('click', () => {
                    const allOrders = getOrders();
                    const target = allOrders.find(o => o.code === order.code);
                    if (!target) return;
                    target.paid = !target.paid;
                    saveOrders(allOrders);
                    const activeObj = readJson(STORAGE_KEYS.ACTIVE_ORDER, null);
                    if (activeObj && activeObj.code === order.code) {
                        activeObj.paid = target.paid;
                        writeJson(STORAGE_KEYS.ACTIVE_ORDER, activeObj);
                    }
                    IntipalkaApi.toggleOrderPaid(order.code).catch(err => {
                        showAdminToast(err?.message || `Error al actualizar pago de ${order.code}`);
                        IntipalkaApi.syncFromDatabase();
                    });
                    onRenderAll();
                    showAdminToast(
                        target.paid
                            ? `Pedido ${order.code} marcado como PAGADO (Cancelado)`
                            : `Pedido ${order.code} marcado como Pendiente de Pago`
                    );
                });
            });

            qs('[data-action="delete-order"]', card)?.addEventListener('click', () => {
                if (card.parentNode === ordersListEl) ordersListEl.removeChild(card);
                saveOrders(getOrders().filter(o => o.code !== order.code));
                const activeObj = readJson(STORAGE_KEYS.ACTIVE_ORDER, null);
                if (activeObj && activeObj.code === order.code) {
                    removeStorage(STORAGE_KEYS.ACTIVE_ORDER);
                }
                IntipalkaApi.deleteOrder(order.code)
                    .then(() => IntipalkaApi.syncFromDatabase())
                    .catch(err => {
                        showAdminToast(err?.message || `Error al eliminar pedido ${order.code}`);
                        IntipalkaApi.syncFromDatabase();
                    });
                onRenderAll();
                showAdminToast(`Mesa liberada · Pedido ${order.code} eliminado`);
            });

            ordersListEl.appendChild(card);
        });
    }

    if (addDemoOrderBtn) {
        addDemoOrderBtn.addEventListener('click', () => {
            const orders = getOrders();
            const randomCode = `#INTI-${Math.floor(1000 + Math.random() * 9000)}`;
            const newDemo = {
                code: randomCode,
                clientName: 'Andrea Gómez (Mesa 4)',
                paymentMethod: 'Efectivo',
                total: 114.00,
                stage: 0,
                createdAt: new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' }),
                items: [
                    { baseId: 'lomo-saltado-al-pisco', name: 'Lomo Saltado al Pisco', qty: 1, price: 68, customNote: '+ Guarnición extra (papas/camote)' },
                    { baseId: 'tiradito-en-crema-de-aji-amarillo', name: 'Tiradito en Crema de Ají Amarillo', qty: 1, price: 46, customNote: 'Sin culantro' }
                ]
            };
            orders.unshift(newDemo);
            saveOrders(orders);
            writeJson(STORAGE_KEYS.ACTIVE_ORDER, newDemo);
            IntipalkaApi.createOrder({
                code: newDemo.code,
                clientName: newDemo.clientName,
                tableNumber: 'Mesa 04',
                paymentMethod: newDemo.paymentMethod,
                items: newDemo.items.map(it => ({
                    baseId: slugifyDishName(it.name),
                    name: it.name,
                    qty: it.qty,
                    price: it.price,
                    customNote: it.customNote || ''
                }))
            })
                .then(() => IntipalkaApi.syncFromDatabase())
                .catch(err => {
                    showAdminToast(err?.message || `Error al registrar comanda ${randomCode}`);
                    IntipalkaApi.syncFromDatabase();
                });

            playKitchenChime();
            onRenderAll();
            ordersListEl?.firstElementChild?.classList.add('admin-order-card--new-flash');
            showAdminToast(`🔔 Nueva comanda recibida: ${randomCode}`);
        });
    }

    return { renderLiveAlertsPanel, renderOrdersSection };
}
