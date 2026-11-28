/* ============================================================
   pages/menu.js  –  Entrypoint de menu.html
   Conecta UI global, chat en vivo, catálogo/carruseles,
   personalizador de platos, carrito lateral y seguimiento en vivo.
   ============================================================ */

import { onDomReady } from '../core/dom.js';
import { STORAGE_KEYS } from '../core/storage.js';
import '../core/api-client.js';
import { initGlobalUi } from '../core/ui-global.js';
import { initClientChatWidget } from '../components/chat-widget.js';
import { mountMenuOverlays } from '../features/menu/menu-templates.js';
import { initDishCustomizer } from '../features/menu/dish-customizer.js';
import { initMenuCatalog } from '../features/menu/menu-catalog.js';
import { initOrderTracker } from '../features/menu/order-tracker.js';
import { initCartDrawer } from '../features/menu/cart-drawer.js';

const CATALOG_SYNC_KEYS = new Set([
    STORAGE_KEYS.DB_SYNC_EVENT,
    STORAGE_KEYS.REGISTERED_DISHES,
    STORAGE_KEYS.CUSTOM_PRICES,
    STORAGE_KEYS.DISH_OVERRIDES,
    STORAGE_KEYS.DELETED_DISHES,
    STORAGE_KEYS.FEATURED_DISHES
]);

onDomReady(() => {
    initGlobalUi();
    initClientChatWidget();
    mountMenuOverlays();

    let cartController = null;
    const customizer = initDishCustomizer({
        onAddToCart: item => cartController?.addToCart(item)
    });

    const catalog = initMenuCatalog({
        onAddToCart: item => cartController?.addToCart(item),
        onOpenCustomizer: dishData => customizer.openDishModal(dishData)
    });

    const tracker = initOrderTracker();

    cartController = initCartDrawer({
        onCartChanged: () => {
            catalog.updateAllStockBadges();
            if (customizer.hasActiveDish()) customizer.updateCustomizerPriceUI();
        },
        onStartOrderTracking: clientName => tracker.startOrderTracking(clientName),
        onOpenTrackerModal: () => tracker.openOrderTrackerModal(),
        isDishModalOpen: () => customizer.isOpen(),
        onCloseDishModal: () => customizer.closeDishModal()
    });

    function refreshMenuOnFocus() {
        catalog.syncRegisteredDishesAndCarousels();
        catalog.updateAllStockBadges();
        catalog.applyMenuFilter();
        if (customizer.hasActiveDish()) customizer.updateCustomizerPriceUI();
        tracker.syncActiveOrderFromStorage();
    }

    window.addEventListener('storage', e => {
        if (CATALOG_SYNC_KEYS.has(e.key)) {
            catalog.syncRegisteredDishesAndCarousels();
            catalog.updateAllStockBadges();
            catalog.applyMenuFilter();
        }
        if (e.key === STORAGE_KEYS.DB_SYNC_EVENT || e.key === STORAGE_KEYS.CUSTOM_STOCK) {
            catalog.updateAllStockBadges();
            if (customizer.hasActiveDish()) customizer.updateCustomizerPriceUI();
        }
        if (
            e.key === STORAGE_KEYS.DB_SYNC_EVENT ||
            e.key === STORAGE_KEYS.ACTIVE_ORDER ||
            e.key === STORAGE_KEYS.ORDERS_HISTORY
        ) {
            tracker.syncActiveOrderFromStorage();
        }
    });

    window.addEventListener('focus', refreshMenuOnFocus);
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) refreshMenuOnFocus();
    });
});
