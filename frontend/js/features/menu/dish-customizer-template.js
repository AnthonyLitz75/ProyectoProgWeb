/* ============================================================
   features/menu/dish-customizer-template.js
   Plantilla del modal de detalle y personalización de platos.
   ============================================================ */

export function getDishCustomizerMarkup() {
    return `
        <div class="dish-modal-backdrop" id="dishModalBackdrop" role="dialog"
             aria-modal="true" aria-labelledby="dishModalTitle">
            <div class="dish-modal dish-modal--customizer">
                <button class="dish-modal-close" id="dishModalClose" aria-label="Cerrar personalización">×</button>

                <div class="dish-modal-grid">
                    <div class="dish-modal-left">
                        <div class="dish-modal-img-wrap">
                            <img id="dishModalImg" src="" alt="">
                            <span class="dish-modal-badge" id="dishModalCategory">Especialidad</span>
                            <span class="stock-badge" id="dishModalStockBadge">● Disponible</span>
                        </div>
                        <div class="dish-modal-info-box">
                            <div class="dish-modal-header">
                                <h3 id="dishModalTitle">Nombre del Plato</h3>
                                <span class="dish-modal-price" id="dishModalPrice">S/ 0.00</span>
                            </div>
                            <p class="dish-modal-desc" id="dishModalDesc"></p>
                            <div class="dish-modal-pairing">
                                <span class="pairing-icon">🍷</span>
                                <div>
                                    <strong>Maridaje sugerido:</strong>
                                    <p id="dishModalPairing">Intipalka Sauvignon Blanc o Malbec Reserva.</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="dish-modal-right">
                        <h4 class="customizer-main-title">Personaliza tu plato</h4>

                        <div class="custom-group">
                            <span class="custom-group-title">1. Tamaño de porción <small>(Obligatorio)</small></span>
                            <label class="custom-option">
                                <input type="radio" name="dishPortion" value="Porción Estándar" data-extra="0" checked>
                                <span class="custom-option-label">Porción Estándar</span>
                                <span class="custom-option-price">Incluido</span>
                            </label>
                            <label class="custom-option">
                                <input type="radio" name="dishPortion" value="Porción Pequeña" data-extra="-8">
                                <span class="custom-option-label">Porción Pequeña (Media)</span>
                                <span class="custom-option-price">− S/ 8.00</span>
                            </label>
                            <label class="custom-option">
                                <input type="radio" name="dishPortion" value="Porción Grande" data-extra="14">
                                <span class="custom-option-label">Porción Grande (Para compartir)</span>
                                <span class="custom-option-price">+ S/ 14.00</span>
                            </label>
                        </div>

                        <div class="custom-group">
                            <span class="custom-group-title">2. ¿Deseas quitar algún ingrediente? <small>(Opcional)</small></span>
                            <label class="custom-option">
                                <input type="checkbox" name="dishRemove" value="Sin cebolla">
                                <span class="custom-option-label">Sin cebolla</span>
                                <span class="custom-option-tag">Sin costo</span>
                            </label>
                            <label class="custom-option">
                                <input type="checkbox" name="dishRemove" value="Sin picante">
                                <span class="custom-option-label">Sin picante (sin ají)</span>
                                <span class="custom-option-tag">Sin costo</span>
                            </label>
                            <label class="custom-option">
                                <input type="checkbox" name="dishRemove" value="Sin culantro">
                                <span class="custom-option-label">Sin culantro / hierbas</span>
                                <span class="custom-option-tag">Sin costo</span>
                            </label>
                            <label class="custom-option">
                                <input type="checkbox" name="dishRemove" value="Salsa aparte">
                                <span class="custom-option-label">Salsas o aliño aparte</span>
                                <span class="custom-option-tag">Sin costo</span>
                            </label>
                        </div>

                        <div class="custom-group">
                            <span class="custom-group-title">3. Ingredientes adicionales <small>(Opcional)</small></span>
                            <label class="custom-option">
                                <input type="checkbox" name="dishExtra" value="Guarnición extra (papas/camote)" data-extra="6">
                                <span class="custom-option-label">Guarnición extra (papas nativas / camote)</span>
                                <span class="custom-option-price">+ S/ 6.00</span>
                            </label>
                            <label class="custom-option">
                                <input type="checkbox" name="dishExtra" value="Palta Hass en láminas" data-extra="5">
                                <span class="custom-option-label">Palta Hass en láminas</span>
                                <span class="custom-option-price">+ S/ 5.00</span>
                            </label>
                            <label class="custom-option">
                                <input type="checkbox" name="dishExtra" value="Queso andino / parmesano extra" data-extra="5">
                                <span class="custom-option-label">Queso andino / parmesano extra</span>
                                <span class="custom-option-price">+ S/ 5.00</span>
                            </label>
                            <label class="custom-option">
                                <input type="checkbox" name="dishExtra" value="Copa Vino Intipalka Reserva" data-extra="24">
                                <span class="custom-option-label">Copa de Vino Intipalka Reserva</span>
                                <span class="custom-option-price">+ S/ 24.00</span>
                            </label>
                        </div>

                        <div class="dish-modal-actions">
                            <div class="dish-modal-qty">
                                <button type="button" id="dishModalDec" aria-label="Disminuir cantidad">−</button>
                                <span id="dishModalQtyVal">1</span>
                                <button type="button" id="dishModalInc" aria-label="Aumentar cantidad">+</button>
                            </div>
                            <button type="button" class="dish-modal-add-btn" id="dishModalAddBtn">
                                + Agregar al pedido
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>`;
}
