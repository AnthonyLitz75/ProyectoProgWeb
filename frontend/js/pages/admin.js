/* ============================================================
   pages/admin.js  –  Entrypoint de admin.html
   Orquesta sesión, KPIs y los módulos administrativos:
   Pedidos, Carta/Cupones/Stock, Mesas/Reservas, Comunicaciones y Reportes.
   ============================================================ */

import { onDomReady } from '../core/dom.js';
import { STORAGE_KEYS } from '../core/storage.js';
import '../core/api-client.js';
import { initGlobalUi } from '../core/ui-global.js';
import {
    playKitchenChime,
    getOrders,
    getAllDishes,
    getCustomStockMap,
    getReservations,
    getMessages
} from '../features/admin/admin-shared.js';
import { initAdminShell } from '../features/admin/admin-auth.js';
import { initOrdersModule } from '../features/admin/admin-orders.js';
import { initDishesStockModule } from '../features/admin/admin-dishes-stock.js';
import { initReservationsModule } from '../features/admin/admin-reservations.js';
import { initCommsModule } from '../features/admin/admin-comms.js';
import { initReportsModule } from '../features/admin/admin-reports.js';

onDomReady(() => {
    initGlobalUi();

    const kpiTotalSales = document.getElementById('kpiTotalSales');
    const kpiActiveOrders = document.getElementById('kpiActiveOrders');
    const kpiStockSummary = document.getElementById('kpiStockSummary');
    const kpiTotalRes = document.getElementById('kpiTotalReservations');

    const navBadgeOrders = document.getElementById('navBadgeOrders');
    const navBadgeDishes = document.getElementById('navBadgeDishes');
    const navBadgeSoldout = document.getElementById('navBadgeSoldout');
    const navBadgeRes = document.getElementById('navBadgeRes');
    const navBadgeMsgs = document.getElementById('navBadgeMsgs');

    let ordersMod = null;
    let dishesStockMod = null;
    let reservationsMod = null;
    let commsMod = null;
    let reportsMod = null;

    function renderAll() {
        const orders = getOrders();
        const allDishes = getAllDishes();
        const stockMap = getCustomStockMap();
        const resList = getReservations();
        const msgList = getMessages();

        const validOrders = orders.filter(o => !o.cancelled && o.stage !== -1);
        const totalSales = validOrders.reduce((s, o) => s + Number(o.total || 0), 0);
        const activeCount = validOrders.filter(o => o.stage < 3).length;
        const availableDishes = allDishes.filter(d => Number(stockMap[d.id]) > 0).length;
        const soldOutDishes = allDishes.length - availableDishes;
        const pendingMsgs = msgList.filter(m => m.status !== 'Respondido').length;

        if (kpiTotalSales) kpiTotalSales.textContent = `S/ ${totalSales.toFixed(2)}`;
        if (kpiActiveOrders) kpiActiveOrders.textContent = activeCount;
        if (kpiStockSummary) kpiStockSummary.textContent = `${availableDishes} Disp. / ${soldOutDishes} Agot.`;
        if (kpiTotalRes) kpiTotalRes.textContent = resList.length;

        if (navBadgeOrders) navBadgeOrders.textContent = activeCount;
        if (navBadgeDishes) navBadgeDishes.textContent = allDishes.length;
        if (navBadgeSoldout) navBadgeSoldout.textContent = soldOutDishes;
        if (navBadgeRes) navBadgeRes.textContent = resList.length;
        if (navBadgeMsgs) navBadgeMsgs.textContent = pendingMsgs;

        ordersMod?.renderLiveAlertsPanel(allDishes, stockMap, validOrders, msgList);
        ordersMod?.renderOrdersSection(orders);
        dishesStockMod?.renderRegisteredDishesSection(allDishes);
        dishesStockMod?.renderStockSection(stockMap, allDishes);
        reservationsMod?.renderReservationsSection(resList);
        commsMod?.renderMessagesSection(msgList);
        reportsMod?.renderReportsSection(orders, allDishes);
    }

    ordersMod = initOrdersModule({ onRenderAll: renderAll });
    dishesStockMod = initDishesStockModule({ onRenderAll: renderAll });
    reservationsMod = initReservationsModule({ onRenderAll: renderAll });
    commsMod = initCommsModule({ onRenderAll: renderAll });
    reportsMod = initReportsModule();

    initAdminShell({ onRenderAll: renderAll });

    window.addEventListener('storage', e => {
        if (e.key === STORAGE_KEYS.ORDERS_HISTORY || e.key === STORAGE_KEYS.ACTIVE_ORDER) {
            playKitchenChime();
        }
        renderAll();
    });
    window.addEventListener('focus', renderAll);
});
