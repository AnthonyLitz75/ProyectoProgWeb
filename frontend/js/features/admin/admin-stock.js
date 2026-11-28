/* ============================================================
   features/admin/admin-stock.js  –  Control de Stock y Precios Inline
   ============================================================ */

import { qs, clearChildren, el, svgFromMarkup } from '../../core/dom.js';
import { STORAGE_KEYS, removeStorage } from '../../core/storage.js';
import { IntipalkaApi } from '../../core/api-client.js';
import {
    ADMIN_SVGS,
    showAdminToast,
    getRegisteredDishes,
    saveRegisteredDishes,
    getCustomPricesMap,
    saveCustomPricesMap,
    getAllDishes,
    getCustomStockMap,
    saveCustomStockMap
} from './admin-shared.js';

export function initStockModule({ onRenderAll }) {
    const stockTbody = document.getElementById('adminStockTableBody');
    const resetStockBtn = document.getElementById('adminResetStockBtn');

    function updateDishStock(dishId, computeNextQty, toastMessageBuilder) {
        const map = getCustomStockMap();
        const nextQty = computeNextQty(Number(map[dishId] ?? 0));
        map[dishId] = nextQty;
        saveCustomStockMap(map);
        IntipalkaApi.updateStock(dishId, nextQty).catch(err => {
            showAdminToast(err?.message || 'Error al actualizar stock en el servidor');
            IntipalkaApi.syncFromDatabase();
        });
        onRenderAll();
        showAdminToast(toastMessageBuilder(nextQty));
    }

    function openInlinePriceEditor(priceWrap, dish) {
        clearChildren(priceWrap);
        const inp = el('input', {
            type: 'number',
            step: '0.50',
            min: '1',
            className: 'admin-inline-price-input',
            value: dish.price.toFixed(2)
        });
        inp.setAttribute('aria-label', 'Nuevo precio');
        const okBtn = el('button', { type: 'button', className: 'admin-save-price-btn', textContent: 'OK' });
        priceWrap.append(inp, okBtn);
        inp.focus();
        inp.select();

        function commitNewPrice() {
            const val = parseFloat(inp.value);
            clearChildren(priceWrap);
            if (!isNaN(val) && val > 0) {
                const pMap = getCustomPricesMap();
                pMap[dish.id] = val;
                saveCustomPricesMap(pMap);

                const regList = getRegisteredDishes();
                const rMatch = regList.find(r => r.id === dish.id);
                if (rMatch) {
                    rMatch.price = val;
                    saveRegisteredDishes(regList);
                }
                IntipalkaApi.updatePrice(dish.id, val).catch(err => {
                    showAdminToast(err?.message || `Error al actualizar precio de "${dish.name}"`);
                    IntipalkaApi.syncFromDatabase();
                });
                onRenderAll();
                showAdminToast(`✔ Nuevo precio de "${dish.name}": S/ ${val.toFixed(2)}`);
            } else {
                onRenderAll();
            }
        }

        okBtn.addEventListener('click', commitNewPrice);
        inp.addEventListener('keydown', ev => {
            if (ev.key === 'Enter') commitNewPrice();
            if (ev.key === 'Escape') {
                clearChildren(priceWrap);
                onRenderAll();
            }
        });
    }

    function renderStockSection(stockMap, allDishes = getAllDishes()) {
        if (!stockTbody || qs('.admin-inline-price-input', stockTbody)) return;
        clearChildren(stockTbody);

        allDishes.forEach(dish => {
            const currentQty = Number(stockMap[dish.id] ?? dish.defaultStock);
            const isAvailable = currentQty > 0;

            const editPriceBtn = el('button', {
                type: 'button',
                className: 'admin-edit-price-btn',
                title: `Cambiar precio de ${dish.name}`
            }, svgFromMarkup(ADMIN_SVGS.edit), ' Precio');
            const priceWrap = el('div', { className: 'admin-price-edit-wrap' },
                el('span', { className: 'admin-price-display', textContent: `S/ ${Number(dish.price).toFixed(2)}` }),
                editPriceBtn
            );

            const decBtn = el('button', { type: 'button', className: 'stock-step-btn', textContent: '−' });
            const incBtn = el('button', { type: 'button', className: 'stock-step-btn', textContent: '+' });
            const toggleStockBtn = el('button', {
                type: 'button',
                className: `admin-toggle-stock-btn ${isAvailable ? 'btn-mark-soldout' : 'btn-mark-avail'}`,
                textContent: isAvailable ? 'Marcar Agotado' : 'Activar Disponible'
            });

            const tr = el('tr', {},
                el('td', {}, el('strong', { textContent: dish.name || '' })),
                el('td', {}, el('span', { className: 'admin-cat-pill', textContent: dish.category || '' })),
                el('td', {}, priceWrap),
                el('td', {},
                    el('div', { className: 'admin-stock-stepper' },
                        decBtn,
                        el('span', { className: 'stock-step-val', textContent: String(currentQty) }),
                        incBtn
                    )
                ),
                el('td', {},
                    el('span', {
                        className: `admin-status-badge ${isAvailable ? 'is-available' : 'is-soldout'}`,
                        textContent: isAvailable ? `● Disponible (${currentQty})` : '✕ Agotado'
                    })
                ),
                el('td', {}, toggleStockBtn)
            );

            editPriceBtn.addEventListener('click', () => openInlinePriceEditor(priceWrap, dish));
            decBtn.addEventListener('click', () => {
                updateDishStock(dish.id, q => Math.max(0, q - 1), q => `Stock de "${dish.name}": ${q} unidades`);
            });
            incBtn.addEventListener('click', () => {
                updateDishStock(dish.id, q => q + 1, q => `Stock de "${dish.name}": ${q} unidades`);
            });
            toggleStockBtn.addEventListener('click', () => {
                updateDishStock(
                    dish.id,
                    () => (isAvailable ? 0 : 8),
                    q => (q === 0
                        ? `"${dish.name}" marcado como AGOTADO en la carta`
                        : `"${dish.name}" habilitado como DISPONIBLE (8 uds.)`)
                );
            });

            stockTbody.appendChild(tr);
        });
    }

    if (resetStockBtn) {
        resetStockBtn.addEventListener('click', () => {
            removeStorage(STORAGE_KEYS.CUSTOM_STOCK);
            IntipalkaApi.resetStock()
                .then(() => IntipalkaApi.syncFromDatabase())
                .catch(err => showAdminToast(err?.message || 'Error al restaurar stock en el servidor'));
            onRenderAll();
            showAdminToast('Stock de todos los platos restaurado a sus valores iniciales');
        });
    }

    return { renderStockSection };
}
