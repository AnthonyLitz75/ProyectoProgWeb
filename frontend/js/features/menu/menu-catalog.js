/* ============================================================
   features/menu/menu-catalog.js  –  Carta, Filtros y Sincronización
   ============================================================ */

import { qs, qsa, el, clearChildren, svgFromMarkup } from '../../core/dom.js';
import { STORAGE_KEYS, readJson } from '../../core/storage.js';
import {
    ADD_BTN_SVG,
    DEFAULT_FEATURED_DISHES,
    getFavorites,
    updateFavBadge,
    getRemainingStock,
    showToast
} from './menu-state.js';
import {
    initMobileCarouselTrackControls,
    rebuildCategoryCarousel,
    sortDishesInCarousels
} from './menu-carousel.js';
import {
    buildCustomDishCard,
    applyDishOverride,
    initializeDishCard
} from './menu-dish-card.js';

/**
 * Inicializa la carta interactiva, sincronización de platos, filtros y carruseles.
 */
export function initMenuCatalog({ onAddToCart, onOpenCustomizer }) {
    const filterBtns = qsa('.menu-filter-btn');
    const searchInput = document.getElementById('menuSearchInput');
    const sortSelect = document.getElementById('menuSortSelect');
    const categories = qsa('.menu-category');
    const noResultsMsg = document.getElementById('menuNoResults');

    let currentFilter = 'todos';

    function applyMenuFilter() {
        const query = (searchInput ? searchInput.value : '').trim().toLowerCase();
        const sortMode = sortSelect ? sortSelect.value : 'default';
        const isFavFilter = currentFilter === 'favoritos';
        const favorites = getFavorites();
        let totalVisibleCards = 0;

        qsa('.carousel-track').forEach(trackEl => {
            trackEl.classList.toggle('carousel-track--searching', query.length > 0 || isFavFilter);
        });
        sortDishesInCarousels(sortMode);

        categories.forEach(catSection => {
            const catKey = catSection.dataset.category || '';
            const matchesCategory = currentFilter === 'todos' || isFavFilter || currentFilter === catKey;

            if (!matchesCategory) {
                catSection.hidden = true;
                return;
            }

            let visibleInCat = 0;
            qsa('.dish-card', catSection).forEach(card => {
                const text = card.textContent.toLowerCase();
                const dishId = card.dataset.dishId || '';
                const priceVal = parseFloat(card.dataset.price || '0');
                const show = (!query || text.includes(query)) && (!isFavFilter || favorites.includes(dishId));

                card.style.display = show ? '' : 'none';

                if (catKey !== 'fuertes' || query.length > 0 || isFavFilter) {
                    if (sortMode === 'price-asc') card.style.order = String(Math.round(priceVal * 100));
                    else if (sortMode === 'price-desc') card.style.order = String(-Math.round(priceVal * 100));
                    else card.style.order = '';
                }

                if (show) visibleInCat++;
            });

            catSection.hidden = visibleInCat === 0;
            totalVisibleCards += visibleInCat;
        });

        if (noResultsMsg) {
            noResultsMsg.textContent = totalVisibleCards === 0 && isFavFilter && !query
                ? 'Aún no tienes platos en tu lista de favoritos. Haz clic en el corazón (♡) de tus platos preferidos para guardarlos aquí.'
                : 'No encontramos platos que coincidan con tu búsqueda. Intenta con otra palabra.';
            noResultsMsg.hidden = totalVisibleCards > 0;
        }
    }

    function syncRegisteredDishesAndCarousels() {
        qsa('.dish-card[data-custom-dish="true"]').forEach(node => {
            if (node.parentNode) node.parentNode.removeChild(node);
        });

        const regList = readJson(STORAGE_KEYS.REGISTERED_DISHES, []);
        if (Array.isArray(regList)) {
            regList.forEach(regDish => {
                if (!regDish || !regDish.name) return;
                const catLower = (regDish.category || '').toLowerCase();
                let targetCatKey = 'entradas';
                if (catLower.includes('fuerte')) targetCatKey = 'fuertes';
                else if (catLower.includes('postre') || catLower.includes('maridaje')) targetCatKey = 'postres';

                const catSection = qs(`.menu-category[data-category="${targetCatKey}"]`);
                if (!catSection) return;

                const existingNames = qsa('.dish-card h3', catSection).map(h => h.textContent.trim().toLowerCase());
                if (existingNames.includes(regDish.name.trim().toLowerCase())) return;

                const holder = qs('.carousel-track', catSection) || qs('.menu-grid', catSection) || catSection;
                holder.appendChild(buildCustomDishCard(regDish));
            });
        }

        const customPrices = readJson(STORAGE_KEYS.CUSTOM_PRICES, {}) || {};
        const dishOverrides = readJson(STORAGE_KEYS.DISH_OVERRIDES, {}) || {};
        const deletedDishes = readJson(STORAGE_KEYS.DELETED_DISHES, []);
        const parsedFeatured = readJson(STORAGE_KEYS.FEATURED_DISHES, null);
        const featuredDishes = Array.isArray(parsedFeatured) ? parsedFeatured : DEFAULT_FEATURED_DISHES;

        qsa('.dish-card').forEach((card, idx) => {
            initializeDishCard(card, idx, {
                getCurrentFilter: () => currentFilter,
                applyMenuFilter,
                onAddToCart,
                onOpenCustomizer
            });
            const dishId = card.dataset.dishId;
            if (!dishId) return;

            if (Array.isArray(deletedDishes) && deletedDishes.includes(dishId)) {
                if (card.parentNode) card.parentNode.removeChild(card);
                return;
            }

            let ribbonEl = qs('.chef-featured-ribbon', card);
            if (featuredDishes.includes(dishId)) {
                if (!ribbonEl) {
                    card.appendChild(el('span', {
                        className: 'chef-featured-ribbon',
                        textContent: '★ Recomendación del Chef'
                    }));
                }
            } else if (ribbonEl && ribbonEl.parentNode === card) {
                card.removeChild(ribbonEl);
            }

            const ov = dishOverrides[dishId];
            if (ov) applyDishOverride(card, ov);

            if (customPrices[dishId] !== undefined) {
                const newP = Number(customPrices[dishId]);
                card.dataset.price = newP;
                const priceEl = qs('.price', card);
                if (priceEl) priceEl.textContent = `S/ ${newP.toFixed(2)}`;
                const addBtn = qs('.btn-add-cart', card);
                if (addBtn) addBtn.dataset.price = newP;
            }
        });

        categories.forEach(catSection => rebuildCategoryCarousel(catSection));
    }

    function updateAllStockBadges() {
        qsa('.dish-card').forEach(card => {
            const baseId = card.dataset.dishId;
            if (!baseId) return;
            const remaining = getRemainingStock(baseId);
            const badgeEl = qs('.stock-badge--card', card);
            const btn = qs('.btn-add-cart', card);

            if (remaining <= 0) {
                card.classList.add('dish-card--soldout');
                if (badgeEl) {
                    badgeEl.className = 'stock-badge stock-badge--card stock-badge--soldout';
                    badgeEl.textContent = '✕ Agotado';
                }
                if (btn) {
                    btn.disabled = true;
                    btn.textContent = '✕ Agotado';
                }
                return;
            }

            card.classList.remove('dish-card--soldout');
            if (badgeEl) {
                badgeEl.className = 'stock-badge stock-badge--card stock-badge--available';
                badgeEl.textContent = remaining <= 3 ? `● Disponible (${remaining})` : '● Disponible';
            }
            if (btn && !btn.classList.contains('btn-added')) {
                btn.disabled = false;
                clearChildren(btn);
                btn.appendChild(svgFromMarkup(ADD_BTN_SVG));
                btn.appendChild(document.createTextNode(' Agregar al pedido'));
            }
        });
    }

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter || 'todos';
            applyMenuFilter();
        });
    });

    if (searchInput) searchInput.addEventListener('input', applyMenuFilter);

    if (sortSelect) {
        sortSelect.addEventListener('change', () => {
            applyMenuFilter();
            const label = sortSelect.options[sortSelect.selectedIndex].text;
            showToast(`Ordenado por: ${label}`);
        });
    }

    syncRegisteredDishesAndCarousels();
    initMobileCarouselTrackControls();
    updateFavBadge();
    updateAllStockBadges();

    return {
        syncRegisteredDishesAndCarousels,
        updateAllStockBadges,
        applyMenuFilter
    };
}
