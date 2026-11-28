/* ============================================================
   features/menu/menu-dish-card.js  –  Tarjetas de Plato en la Carta
   ============================================================ */

import { sanitizeImageUrl, slugifyDishName, qs, el } from '../../core/dom.js';
import {
    getFavorites,
    toggleFavoriteState,
    getRemainingStock,
    showToast,
    flashBtn
} from './menu-state.js';

export function buildCustomDishCard(regDish) {
    const safeImg = sanitizeImageUrl(regDish.img);
    const imgEl = el('img', { src: safeImg, alt: regDish.name || 'Plato Intipalka' });
    const headerEl = el('div', { className: 'dish-header' },
        el('h3', { textContent: regDish.name }),
        el('span', { className: 'price', textContent: `S/ ${Number(regDish.price).toFixed(2)}` })
    );
    const infoEl = el('div', { className: 'dish-info' },
        headerEl,
        el('p', { textContent: regDish.desc || '' })
    );
    return el('div', {
        className: 'dish-card',
        dataset: {
            customDish: 'true',
            ...(regDish.pairing ? { pairing: regDish.pairing } : {})
        }
    }, imgEl, infoEl);
}

export function applyDishOverride(card, ov) {
    const nameEl = qs('h3', card);
    const descEl = qs('.dish-info p', card);
    const imgEl = qs('img', card);
    const addBtn = qs('.btn-add-cart', card);

    if (ov.name && nameEl) nameEl.textContent = ov.name;
    if (ov.desc && descEl) descEl.textContent = ov.desc;
    if (ov.img && imgEl) {
        const safeImg = sanitizeImageUrl(ov.img);
        imgEl.src = safeImg;
        if (addBtn) addBtn.dataset.img = safeImg;
    }
    if (ov.pairing) card.dataset.pairing = ov.pairing;
    if (ov.price !== undefined) {
        const newP = Number(ov.price);
        card.dataset.price = newP;
        const priceEl = qs('.price', card);
        if (priceEl) priceEl.textContent = `S/ ${newP.toFixed(2)}`;
    }
}

export function initializeDishCard(card, cardIndex, { getCurrentFilter, applyMenuFilter, onAddToCart, onOpenCustomizer }) {
    if (card.dataset.initialized === 'true') {
        card.dataset.originalIndex = cardIndex;
        return;
    }
    const nameEl = qs('h3', card);
    const priceEl = qs('.price', card);
    const imgEl = qs('img', card);
    const descEl = qs('.dish-info p', card);
    const catEl = qs('.category-title', card.closest('.menu-category') || document);
    if (!nameEl || !priceEl) return;

    const name = nameEl.textContent.trim();
    const price = parseFloat(priceEl.textContent.replace('S/', '').replace(',', '.').trim());
    const img = imgEl ? sanitizeImageUrl(imgEl.getAttribute('src') || imgEl.src) : '';
    const desc = descEl ? descEl.textContent.trim() : '';
    const category = catEl ? catEl.textContent.trim() : 'Especialidad de la Casa';
    const id = slugifyDishName(name);

    card.dataset.initialized = 'true';
    card.dataset.dishId = id;
    card.dataset.price = price;
    card.dataset.originalIndex = cardIndex;

    card.appendChild(el('span', { className: 'stock-badge stock-badge--card' }));

    const isFav = getFavorites().includes(id);
    const favBtn = el('button', {
        type: 'button',
        className: `btn-fav-dish${isFav ? ' is-fav' : ''}`,
        textContent: isFav ? '♥' : '♡',
        title: 'Guardar en favoritos'
    });
    favBtn.setAttribute('aria-label', isFav ? `Quitar ${name} de favoritos` : `Agregar ${name} a favoritos`);
    favBtn.setAttribute('aria-pressed', String(isFav));
    favBtn.addEventListener('click', e => {
        e.stopPropagation();
        toggleFavoriteState(id, name, favBtn);
        if (getCurrentFilter() === 'favoritos') applyMenuFilter();
    });
    card.appendChild(favBtn);

    const btn = el('button', {
        className: 'btn-add-cart',
        dataset: { id, name, price, img }
    });
    btn.setAttribute('aria-label', `Agregar ${name} al pedido`);

    const dishInfo = qs('.dish-info', card);
    if (dishInfo) dishInfo.appendChild(btn);
    else card.appendChild(btn);

    btn.addEventListener('click', e => {
        e.stopPropagation();
        if (getRemainingStock(id) <= 0) {
            showToast(`"${name}" se encuentra agotado temporalmente`);
            return;
        }
        const currentPrice = parseFloat(card.dataset.price) || price;
        const currentImg = sanitizeImageUrl((imgEl && imgEl.src) || btn.dataset.img || img);
        onAddToCart({ id, baseId: id, name, price: currentPrice, img: currentImg, qtyToAdd: 1 });
        flashBtn(btn);
    });

    card.style.cursor = 'pointer';
    card.setAttribute('title', 'Haz clic para ver el detalle y personalizar el plato');
    card.addEventListener('click', e => {
        if (e.target.closest('.btn-add-cart') || e.target.closest('.btn-fav-dish')) return;
        const currentPrice = parseFloat(card.dataset.price) || price;
        const currentImg = sanitizeImageUrl((imgEl && imgEl.src) || img);
        const pairing = card.dataset.pairing || '';
        onOpenCustomizer({ id, name, price: currentPrice, img: currentImg, desc, category, pairing });
    });
}
