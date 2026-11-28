/* ============================================================
   features/admin/admin-dishes-stock.js  –  Gestión de Carta Admin
   ============================================================ */

import { sanitizeImageUrl, qs, clearChildren, el, svgFromMarkup } from '../../core/dom.js';
import { DISH_CATALOG } from '../../core/defaults.js';
import { IntipalkaApi } from '../../core/api-client.js';
import {
    ADMIN_SVGS,
    showAdminToast,
    slugifyDishName,
    getRegisteredDishes,
    saveRegisteredDishes,
    getCustomPricesMap,
    saveCustomPricesMap,
    getDishOverridesMap,
    saveDishOverridesMap,
    getDeletedDishesList,
    saveDeletedDishesList,
    getFeaturedDishesList,
    saveFeaturedDishesList,
    getCustomStockMap,
    saveCustomStockMap
} from './admin-shared.js';
import { initCouponsModule } from './admin-coupons.js';
import { initStockModule } from './admin-stock.js';

function readImageFileAsDataUrl(file) {
    return new Promise(resolve => {
        if (!file) {
            resolve('assets/images/comida_1.jpg');
            return;
        }
        const reader = new FileReader();
        reader.onload = e => {
            const rawDataUrl = e.target.result;
            const img = new Image();
            img.onload = () => {
                const maxW = 640;
                const scale = img.width > maxW ? maxW / img.width : 1;
                const canvas = document.createElement('canvas');
                canvas.width = Math.round(img.width * scale);
                canvas.height = Math.round(img.height * scale);
                canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL('image/jpeg', 0.82));
            };
            img.onerror = () => resolve(rawDataUrl);
            img.src = rawDataUrl;
        };
        reader.onerror = () => resolve('assets/images/comida_1.jpg');
        reader.readAsDataURL(file);
    });
}

function buildRegisteredDishCard(dish, isFeatured) {
    const metaChildren = [
        el('span', { className: 'admin-cat-pill', textContent: dish.category || '' }),
        el('span', { className: 'registered-dish-price', textContent: `S/ ${Number(dish.price).toFixed(2)}` })
    ];
    if (isFeatured) {
        metaChildren.push(el('span', { className: 'admin-chef-pill', textContent: '★ Recomendación del Chef' }));
    }

    const featBtn = el('button', {
        type: 'button',
        className: `res-act-btn ${isFeatured ? 'is-chef-active' : ''}`,
        dataset: { action: 'toggle-featured' },
        title: 'Destacar o quitar etiqueta de Recomendación del Chef en la Carta',
        textContent: isFeatured ? '★ Destacado Chef' : '☆ Destacar Plato'
    });
    const editBtn = el('button', {
        type: 'button',
        className: 'res-act-btn',
        dataset: { action: 'edit-dish' },
        title: 'Editar nombre, precio o descripción de este plato'
    }, svgFromMarkup(ADMIN_SVGS.edit), ' Editar plato');
    const delBtn = el('button', {
        type: 'button',
        className: 'res-act-btn res-act-cancel',
        dataset: { action: 'delete-dish' },
        title: 'Eliminar plato de la carta'
    }, svgFromMarkup(ADMIN_SVGS.trash), ' Eliminar plato');

    const item = el('article', { className: 'registered-dish-item' },
        el('div', { className: 'registered-dish-left' },
            el('img', {
                src: sanitizeImageUrl(dish.img),
                alt: dish.name || 'Plato',
                className: 'registered-dish-thumb'
            }),
            el('div', { className: 'registered-dish-info' },
                el('h4', { textContent: dish.name || '' }),
                el('div', { className: 'registered-dish-meta' }, ...metaChildren),
                el('p', { textContent: dish.desc || '' })
            )
        ),
        el('div', { className: 'admin-res-actions' }, featBtn, editBtn, delBtn)
    );

    return { item, featBtn, editBtn, delBtn };
}

export function initDishesStockModule({ onRenderAll }) {
    const regDishesListEl = document.getElementById('adminRegisteredDishesList');
    const newDishForm = document.getElementById('adminNewDishForm');
    const { renderCouponsSection } = initCouponsModule();
    const { renderStockSection } = initStockModule({ onRenderAll });

    function loadDishIntoForm(dish) {
        if (!newDishForm) return;
        const nameInput = document.getElementById('dishNameInput');
        const priceInput = document.getElementById('dishPriceInput');
        const catInput = document.getElementById('dishCategoryInput');
        const descInput = document.getElementById('dishDescInput');
        const saveBtn = qs('.admin-btn-save-dish', newDishForm);

        if (nameInput) nameInput.value = dish.name;
        if (priceInput) priceInput.value = Number(dish.price).toFixed(2);
        if (catInput) catInput.value = dish.category;
        if (descInput) descInput.value = dish.desc || '';

        newDishForm.dataset.editingId = dish.id;
        newDishForm.dataset.editingImg = dish.img || 'assets/images/comida_1.jpg';
        if (saveBtn) saveBtn.textContent = 'Actualizar plato';

        newDishForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
        nameInput?.focus();
        showAdminToast(`Editando "${dish.name}" — modifica los campos y pulsa Actualizar plato`);
    }

    function renderRegisteredDishesSection(regDishes) {
        renderCouponsSection();
        if (!regDishesListEl) return;
        clearChildren(regDishesListEl);

        if (regDishes.length === 0) {
            regDishesListEl.appendChild(
                el('p', {
                    className: 'admin-empty-msg',
                    textContent: 'Aún no has registrado nuevos platos desde este formulario.'
                })
            );
            return;
        }

        const featuredList = getFeaturedDishesList();
        const grid = el('div', { className: 'registered-dishes-grid' });

        regDishes.forEach(dish => {
            const isFeatured = featuredList.includes(dish.id);
            const { item, featBtn, editBtn, delBtn } = buildRegisteredDishCard(dish, isFeatured);

            featBtn.addEventListener('click', () => {
                const currentFeat = getFeaturedDishesList();
                const pos = currentFeat.indexOf(dish.id);
                IntipalkaApi.toggleFeatured(dish.id).catch(err => {
                    showAdminToast(err?.message || `Error al actualizar destacado de "${dish.name}"`);
                    IntipalkaApi.syncFromDatabase();
                });
                if (pos >= 0) {
                    currentFeat.splice(pos, 1);
                    saveFeaturedDishesList(currentFeat);
                    onRenderAll();
                    showAdminToast(`Se quitó la etiqueta "Recomendación del Chef" de "${dish.name}"`);
                } else {
                    currentFeat.push(dish.id);
                    saveFeaturedDishesList(currentFeat);
                    onRenderAll();
                    showAdminToast(`★ "${dish.name}" destacado como Recomendación del Chef en la Carta`);
                }
            });

            editBtn.addEventListener('click', () => loadDishIntoForm(dish));

            delBtn.addEventListener('click', () => {
                if (item.parentNode === grid) grid.removeChild(item);
                IntipalkaApi.deleteDish(dish.id).catch(err => {
                    showAdminToast(err?.message || `Error al eliminar "${dish.name}"`);
                    IntipalkaApi.syncFromDatabase();
                });
                if (DISH_CATALOG.some(d => d.id === dish.id)) {
                    const delList = getDeletedDishesList();
                    if (!delList.includes(dish.id)) {
                        delList.push(dish.id);
                        saveDeletedDishesList(delList);
                    }
                } else {
                    saveRegisteredDishes(getRegisteredDishes().filter(d => d.id !== dish.id));
                }
                onRenderAll();
                showAdminToast(`Plato "${dish.name}" eliminado de la carta`);
            });

            grid.appendChild(item);
        });

        regDishesListEl.appendChild(grid);
    }

    if (newDishForm) {
        newDishForm.addEventListener('submit', async e => {
            e.preventDefault();
            const name = document.getElementById('dishNameInput')?.value.trim() || '';
            const price = parseFloat(document.getElementById('dishPriceInput')?.value || '');
            const category = document.getElementById('dishCategoryInput')?.value.trim() || '';
            const desc = document.getElementById('dishDescInput')?.value.trim() || '';
            const file = document.getElementById('dishImageInput')?.files?.[0] || null;
            const saveBtn = qs('.admin-btn-save-dish', newDishForm);

            if (!name || isNaN(price) || price <= 0 || !category || !desc) {
                showAdminToast('Por favor completa el nombre, precio, categoría y descripción del plato');
                return;
            }

            const editingId = newDishForm.dataset.editingId || '';
            let imgDataUrl = newDishForm.dataset.editingImg || 'assets/images/comida_1.jpg';
            if (file) {
                if (IntipalkaApi.isOnline()) {
                    try {
                        imgDataUrl = await IntipalkaApi.uploadDishImage(file);
                    } catch (_) {
                        imgDataUrl = await readImageFileAsDataUrl(file);
                    }
                } else {
                    imgDataUrl = await readImageFileAsDataUrl(file);
                }
            }

            const isEditingBase = Boolean(editingId && DISH_CATALOG.some(d => d.id === editingId));
            const id = editingId || slugifyDishName(name) || `plato-${Date.now()}`;
            const newDish = { id, name, price, category, desc, img: imgDataUrl, defaultStock: 10 };

            if (isEditingBase) {
                const ovMap = getDishOverridesMap();
                ovMap[editingId] = { name, price, category, desc, img: imgDataUrl };
                saveDishOverridesMap(ovMap);
            } else {
                const list = getRegisteredDishes();
                const existingIdx = editingId
                    ? list.findIndex(d => d.id === editingId)
                    : list.findIndex(d => d.id === id);
                if (existingIdx >= 0) list[existingIdx] = newDish;
                else list.push(newDish);
                saveRegisteredDishes(list);
            }

            const priceMap = getCustomPricesMap();
            priceMap[id] = price;
            saveCustomPricesMap(priceMap);

            const stockMap = getCustomStockMap();
            if (stockMap[id] === undefined) stockMap[id] = 10;
            saveCustomStockMap(stockMap);

            IntipalkaApi.saveDish({ id, name, price, category, desc, img: imgDataUrl, stock: stockMap[id] })
                .then(() => IntipalkaApi.syncFromDatabase())
                .catch(err => {
                    showAdminToast(err?.message || `Error al guardar "${name}" en PostgreSQL`);
                    IntipalkaApi.syncFromDatabase();
                });

            delete newDishForm.dataset.editingId;
            delete newDishForm.dataset.editingImg;
            if (saveBtn) saveBtn.textContent = 'Guardar plato';

            newDishForm.reset();
            onRenderAll();
            showAdminToast(`✔ Plato "${name}" guardado y actualizado en la carta`);
        });
    }

    return { renderRegisteredDishesSection, renderCouponsSection, renderStockSection };
}
