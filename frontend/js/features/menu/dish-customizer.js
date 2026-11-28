/* ============================================================
   features/menu/dish-customizer.js  –  Personalizador de Platos
   Modal de 2 columnas con porción, ingredientes y maridaje sugerido.
   ============================================================ */

import { qs, qsa } from '../../core/dom.js';
import { getRemainingStock, showToast } from './menu-state.js';

function getSuggestedPairing(category, name) {
    const lower = name.toLowerCase();
    if (lower.includes('vino')) {
        return 'Ideal para acompañar carnes rojas, pastas artesanales o quesos maduros del valle.';
    }
    if (
        category.includes('Entradas') ||
        lower.includes('ceviche') ||
        lower.includes('tiradito') ||
        lower.includes('marisco') ||
        lower.includes('paella') ||
        lower.includes('camarones') ||
        lower.includes('langostino') ||
        lower.includes('calamar')
    ) {
        return 'Intipalka Sauvignon Blanc o Chardonnay bien frío, que realza la frescura marina.';
    }
    if (category.includes('Postres')) {
        return 'Cosecha Tardía Intipalka o Pisco Acholado Queirolo como digestivo.';
    }
    return 'Intipalka Malbec Reserva o Tannat Gran Reserva, crianza en barrica de roble.';
}

/**
 * Inicializa el modal personalizador de platos de la carta.
 */
export function initDishCustomizer({ onAddToCart }) {
    const dishModalBackdrop = document.getElementById('dishModalBackdrop');
    const dishModalClose = document.getElementById('dishModalClose');
    const dishModalImg = document.getElementById('dishModalImg');
    const dishModalCategory = document.getElementById('dishModalCategory');
    const dishModalTitle = document.getElementById('dishModalTitle');
    const dishModalPrice = document.getElementById('dishModalPrice');
    const dishModalDesc = document.getElementById('dishModalDesc');
    const dishModalPairing = document.getElementById('dishModalPairing');
    const dishModalDec = document.getElementById('dishModalDec');
    const dishModalInc = document.getElementById('dishModalInc');
    const dishModalQtyVal = document.getElementById('dishModalQtyVal');
    const dishModalAddBtn = document.getElementById('dishModalAddBtn');

    let activeDish = null;
    let modalQty = 1;

    function getCurrentCustomization() {
        if (!activeDish) return { unitPrice: 0, customNote: '' };

        let extraCost = 0;
        const details = [];

        const portionRadio = qs('input[name="dishPortion"]:checked', dishModalBackdrop);
        if (portionRadio) {
            extraCost += parseFloat(portionRadio.dataset.extra || '0');
            if (portionRadio.value !== 'Porción Estándar') {
                details.push(portionRadio.value);
            }
        }

        qsa('input[name="dishRemove"]:checked', dishModalBackdrop).forEach(cb => {
            details.push(cb.value);
        });

        qsa('input[name="dishExtra"]:checked', dishModalBackdrop).forEach(cb => {
            extraCost += parseFloat(cb.dataset.extra || '0');
            details.push(`+ ${cb.value}`);
        });

        const unitPrice = Math.max(10, activeDish.price + extraCost);
        return { unitPrice, customNote: details.join(' • ') };
    }

    function updateCustomizerPriceUI() {
        if (!activeDish) return;
        const { unitPrice } = getCurrentCustomization();
        const total = unitPrice * modalQty;
        const remaining = getRemainingStock(activeDish.id);
        const modalStockBadge = document.getElementById('dishModalStockBadge');

        dishModalPrice.textContent = `S/ ${unitPrice.toFixed(2)}`;

        if (remaining <= 0) {
            dishModalAddBtn.disabled = true;
            dishModalAddBtn.textContent = '✕ Plato Agotado';
            if (modalStockBadge) {
                modalStockBadge.className = 'stock-badge stock-badge--soldout';
                modalStockBadge.textContent = '✕ Agotado';
            }
            return;
        }

        dishModalAddBtn.disabled = false;
        dishModalAddBtn.textContent = `+ Agregar al pedido (S/ ${total.toFixed(2)})`;
        if (modalStockBadge) {
            modalStockBadge.className = 'stock-badge stock-badge--available';
            modalStockBadge.textContent = remaining <= 3
                ? `● Disponible (Quedan ${remaining})`
                : '● Disponible';
        }
    }

    qsa('input[name="dishPortion"], input[name="dishRemove"], input[name="dishExtra"]', dishModalBackdrop)
        .forEach(input => input.addEventListener('change', updateCustomizerPriceUI));

    function openDishModal(dishData) {
        activeDish = dishData;
        modalQty = 1;
        dishModalImg.src = dishData.img;
        dishModalImg.alt = dishData.name;
        dishModalCategory.textContent = dishData.category;
        dishModalTitle.textContent = dishData.name;
        dishModalDesc.textContent = dishData.desc;
        dishModalPairing.textContent = dishData.pairing || getSuggestedPairing(dishData.category, dishData.name);
        dishModalQtyVal.textContent = modalQty;

        const defaultPortion = qs('input[name="dishPortion"][value="Porción Estándar"]', dishModalBackdrop);
        if (defaultPortion) defaultPortion.checked = true;
        qsa('input[name="dishRemove"], input[name="dishExtra"]', dishModalBackdrop)
            .forEach(cb => { cb.checked = false; });

        updateCustomizerPriceUI();
        dishModalBackdrop.classList.add('modal--open');
        dishModalClose.focus();
    }

    function closeDishModal() {
        dishModalBackdrop.classList.remove('modal--open');
        activeDish = null;
    }

    dishModalClose.addEventListener('click', closeDishModal);
    dishModalBackdrop.addEventListener('click', e => {
        if (e.target === dishModalBackdrop) closeDishModal();
    });

    dishModalDec.addEventListener('click', () => {
        if (modalQty <= 1) return;
        modalQty--;
        dishModalQtyVal.textContent = modalQty;
        updateCustomizerPriceUI();
    });

    dishModalInc.addEventListener('click', () => {
        if (!activeDish) return;
        const remaining = getRemainingStock(activeDish.id);
        if (modalQty >= remaining) {
            showToast(`Solo quedan ${remaining} unidades disponibles de "${activeDish.name}"`);
            return;
        }
        modalQty++;
        dishModalQtyVal.textContent = modalQty;
        updateCustomizerPriceUI();
    });

    dishModalAddBtn.addEventListener('click', () => {
        if (!activeDish) return;
        const { unitPrice, customNote } = getCurrentCustomization();
        const customId = customNote
            ? `${activeDish.id}__${customNote.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
            : activeDish.id;

        onAddToCart({
            id: customId,
            baseId: activeDish.id,
            name: activeDish.name,
            price: unitPrice,
            img: activeDish.img,
            customNote,
            qtyToAdd: modalQty
        });
        closeDishModal();
    });

    return {
        openDishModal,
        closeDishModal,
        updateCustomizerPriceUI,
        hasActiveDish: () => Boolean(activeDish),
        isOpen: () => dishModalBackdrop.classList.contains('modal--open')
    };
}
