/* ============================================================
   features/menu/menu-templates.js  –  Plantillas del Carrito y Seguimiento
   Inyecta contenedores estáticos y puebla opciones dinámicas por DOM.
   ============================================================ */

import { clearChildren, el } from '../../core/dom.js';
import { INITIAL_TABLES } from '../../core/defaults.js';
import { getDishCustomizerMarkup } from './dish-customizer-template.js';

function populateTableSelectOptions() {
    const select = document.getElementById('clientTableSelect');
    if (!select) return;
    clearChildren(select);
    INITIAL_TABLES.forEach(tbl => {
        const label = `🪑 ${tbl.name} — ${tbl.zone} (${tbl.seats} pers.)`;
        select.appendChild(el('option', { value: tbl.name, textContent: label }));
    });
}

function appendTemplateMarkup(markup) {
    const template = document.createElement('template');
    template.innerHTML = markup;
    document.body.appendChild(template.content.cloneNode(true));
}

/**
 * Inyecta los contenedores de UI del carrito, seguimiento y personalizador.
 */
export function mountMenuOverlays() {
    if (document.getElementById('cartDrawer')) return;

    appendTemplateMarkup(`
        <div class="cart-overlay" id="cartOverlay" aria-hidden="true"></div>

        <aside class="cart-drawer" id="cartDrawer" aria-label="Tu pedido">
            <div class="cart-header">
                <h2>🛒 Tu Pedido</h2>
                <button class="cart-close-btn" id="cartClose" aria-label="Cerrar pedido">×</button>
            </div>

            <div class="cart-items" id="cartItems"></div>

            <div class="cart-footer" id="cartFooter">
                <div class="payment-method-box">
                    <span class="payment-method-title">Método de pago</span>
                    <div class="payment-options" role="radiogroup" aria-label="Método de pago">
                        <label class="payment-pill active">
                            <input type="radio" name="drawerPaymentMethod" value="Efectivo" checked>
                            <span>💵 Efectivo</span>
                        </label>
                        <label class="payment-pill">
                            <input type="radio" name="drawerPaymentMethod" value="Tarjeta (Visa / Mastercard)">
                            <span>💳 Tarjeta</span>
                        </label>
                        <label class="payment-pill">
                            <input type="radio" name="drawerPaymentMethod" value="Pago Digital (Yape / Plin)">
                            <span>📱 Yape / Plin</span>
                        </label>
                    </div>
                    <p class="payment-helper-msg" id="drawerPaymentHelper">
                        Pago en efectivo al recibir tu pedido o en mesa.
                    </p>
                </div>

                <div class="cart-coupon-box">
                    <div class="cart-coupon-row">
                        <input type="text" id="cartCouponInput" placeholder="🎟️ Cupón (Ej. INTIPALKA15)" aria-label="Código de cupón de descuento" style="text-transform:uppercase;">
                        <button type="button" id="cartCouponApplyBtn">Aplicar</button>
                    </div>
                    <p class="cart-coupon-status" id="cartCouponStatus" hidden></p>
                </div>

                <div class="cart-total-row">
                    <span class="cart-total-label">Total estimado</span>
                    <span class="cart-total-amount" id="cartTotal">S/ 0.00</span>
                </div>
                <button class="cart-checkout-btn" id="cartCheckoutBtn">
                    Confirmar Pedido ↗
                </button>
                <button type="button" class="modal-whatsapp-btn" id="cartWhatsappBtn">
                    📲 Enviar pedido por WhatsApp
                </button>
                <button class="cart-clear-btn" id="cartClearBtn">
                    Vaciar pedido
                </button>
            </div>
        </aside>

        <button class="cart-fab" id="cartFab" aria-label="Ver tu pedido">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
                 stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
                 aria-hidden="true">
                <circle cx="9" cy="21" r="1"/>
                <circle cx="20" cy="21" r="1"/>
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
            </svg>
            <span>Mi pedido</span>
            <span class="cart-fab-badge" id="cartBadge" data-count="0">0</span>
        </button>

        <div class="cart-toast" id="cartToast" role="status" aria-live="polite">
            <span class="cart-toast-icon">✔</span>
            <span id="cartToastMsg">Plato agregado al pedido</span>
        </div>

        <div class="order-modal-backdrop" id="orderModalBackdrop" role="dialog"
             aria-modal="true" aria-labelledby="orderModalTitle">
            <div class="order-modal">
                <div class="modal-header">
                    <h3 id="orderModalTitle">Confirmar Pedido</h3>
                    <button class="modal-close" id="modalClose" aria-label="Cerrar">×</button>
                </div>
                <div class="modal-body" id="modalBody">
                    <ul class="modal-order-summary" id="modalSummary"></ul>
                    <div class="modal-total">
                        <span>Total</span>
                        <span id="modalTotal">S/ 0.00</span>
                    </div>
                    <div class="modal-name-field">
                        <label for="clientName">Tu nombre (para el pedido)</label>
                        <input type="text" id="clientName" placeholder="Ej: María García" autocomplete="name">
                    </div>

                    <div class="modal-name-field" style="margin-top: 10px;">
                        <label for="clientTableSelect">¿En qué número de mesa te encuentras?</label>
                        <select id="clientTableSelect" class="checkout-table-select"></select>
                    </div>

                    <div class="payment-method-box payment-method-box--modal">
                        <span class="payment-method-title">Selecciona tu método de pago</span>
                        <div class="payment-options" role="radiogroup" aria-label="Método de pago">
                            <label class="payment-pill active">
                                <input type="radio" name="modalPaymentMethod" value="Efectivo" checked>
                                <span>💵 Efectivo</span>
                            </label>
                            <label class="payment-pill">
                                <input type="radio" name="modalPaymentMethod" value="Tarjeta (Visa / Mastercard)">
                                <span>💳 Tarjeta</span>
                            </label>
                            <label class="payment-pill">
                                <input type="radio" name="modalPaymentMethod" value="Pago Digital (Yape / Plin)">
                                <span>📱 Pago Digital</span>
                            </label>
                        </div>
                        <p class="payment-helper-msg" id="modalPaymentHelper">
                            Pago en efectivo al recibir tu pedido o en mesa.
                        </p>

                        <div class="yape-plin-qr-box" id="modalYapePlinQrBox" hidden>
                            <div class="yape-plin-qr-left">
                                <div class="yape-plin-qr-frame" aria-label="Código QR de Pago Digital El Intipalka">
                                    <svg viewBox="0 0 100 100" width="96" height="96" fill="#3b2225" aria-hidden="true">
                                        <rect width="100" height="100" rx="8" fill="#ffffff"/>
                                        <path d="M10 10h26v26H10zM15 15v16h16V15zM20 20h6v6h-6zM64 10h26v26H64zM69 15v16h16V15zM74 20h6v6h-6zM10 64h26v26H10zM15 69v16h16V69zM20 74h6v6h-6z"/>
                                        <path d="M42 12h6v6h-6zM52 12h6v12h-6zM42 24h10v6H42zM42 36h6v12h-6zM52 42h12v6H52zM12 42h12v6H12zM30 42h6v6h-6zM18 52h18v6H18zM68 42h10v6H68zM82 42h8v12h-8zM64 54h14v6H64zM42 54h16v6H42zM42 66h6v12h-6zM54 66h12v6H54zM72 66h16v6H72zM48 78h10v12H48zM64 78h12v12H64zM82 78h8v12h-8z"/>
                                    </svg>
                                </div>
                                <span class="yape-plin-qr-tag">Escanea con Yape o Plin</span>
                            </div>
                            <div class="yape-plin-qr-right">
                                <div class="yape-plin-badges">
                                    <span class="yp-pill yp-pill--yape">💜 Yape</span>
                                    <span class="yp-pill yp-pill--plin">🩵 Plin</span>
                                </div>
                                <p class="yape-plin-owner">Titular: <strong>El Intipalka Restaurante S.A.C.</strong></p>
                                <div class="yape-plin-phone-row">
                                    <strong id="yapePlinPhoneText">965 397 086</strong>
                                    <button type="button" class="yape-plin-copy-btn" id="copyYapePhoneBtn">📋 Copiar</button>
                                </div>
                                <div class="yape-plin-op-field">
                                    <label for="digitalPayOpCode">N.° de operación (últimos 4 dígitos):</label>
                                    <input type="text" id="digitalPayOpCode" maxlength="6" placeholder="Ej: 4829" inputmode="numeric">
                                </div>
                            </div>
                        </div>
                    </div>

                    <button class="modal-confirm-btn" id="modalConfirmBtn">
                        ¡Confirmar mi pedido!
                    </button>
                    <button type="button" class="modal-whatsapp-btn" id="modalWhatsappBtn">
                        📲 Enviar pedido por WhatsApp
                    </button>
                </div>
                <div class="modal-success" id="modalSuccess">
                    <div class="modal-success-icon">🎉</div>
                    <h3>¡Pedido recibido!</h3>
                    <p id="modalSuccessMsg">Gracias. En breve nuestro equipo atenderá tu pedido.</p>
                    <button type="button" class="tracker-open-btn" id="openTrackerFromSuccessBtn">
                        📍 Hacer seguimiento de mi pedido en vivo
                    </button>
                </div>
            </div>
        </div>

        <button type="button" class="order-track-fab" id="orderTrackFab" aria-label="Seguir mi pedido en vivo" hidden>
            <span class="track-fab-pulse"></span>
            <span class="track-fab-text" id="orderTrackFabText">📍 Seguir pedido</span>
        </button>

        <div class="order-modal-backdrop" id="orderTrackerBackdrop" role="dialog"
             aria-modal="true" aria-labelledby="trackerModalTitle">
            <div class="order-modal tracker-modal">
                <div class="modal-header tracker-header">
                    <div>
                        <span class="tracker-code-badge" id="trackerOrderCode">#INTI-0000</span>
                        <h3 id="trackerModalTitle">Seguimiento de tu Pedido</h3>
                    </div>
                    <button class="modal-close" id="trackerModalClose" aria-label="Cerrar seguimiento">×</button>
                </div>

                <div class="tracker-body">
                    <div class="tracker-meta-bar">
                        <div class="tracker-meta-item">
                            <span class="tracker-meta-label">Cliente</span>
                            <strong id="trackerClientName">Invitado</strong>
                        </div>
                        <div class="tracker-meta-item">
                            <span class="tracker-meta-label">Pago</span>
                            <strong id="trackerPaymentMethod">Efectivo</strong>
                        </div>
                        <div class="tracker-meta-item">
                            <span class="tracker-meta-label">Tiempo est.</span>
                            <strong id="trackerEta">20 - 25 min</strong>
                        </div>
                    </div>

                    <div class="tracker-progress-track" aria-hidden="true">
                        <div class="tracker-progress-fill" id="trackerProgressFill" style="width: 25%;"></div>
                    </div>

                    <p class="tracker-manual-hint">
                        📡 Estado actualizado en tiempo real desde la cocina y administración de El Intipalka.
                    </p>

                    <ol class="tracker-steps" id="trackerStepsList">
                        <li class="tracker-step is-active" data-step="0">
                            <div class="tracker-step-icon">📝</div>
                            <div class="tracker-step-info">
                                <h4>1. Pedido Recibido</h4>
                                <p>Tu orden fue confirmada y enviada a comanda.</p>
                            </div>
                            <span class="tracker-step-status">● En curso</span>
                        </li>
                        <li class="tracker-step" data-step="1">
                            <div class="tracker-step-icon">👨‍🍳</div>
                            <div class="tracker-step-info">
                                <h4>2. En Cocina (Preparando)</h4>
                                <p>Nuestros chefs están preparando tus platos con insumos frescos del valle.</p>
                            </div>
                            <span class="tracker-step-status">Pendiente</span>
                        </li>
                        <li class="tracker-step" data-step="2">
                            <div class="tracker-step-icon">🍷</div>
                            <div class="tracker-step-info">
                                <h4>3. Control de Calidad y Presentación</h4>
                                <p>Verificando presentación, guarniciones personalizadas y temperatura ideal.</p>
                            </div>
                            <span class="tracker-step-status">Pendiente</span>
                        </li>
                        <li class="tracker-step" data-step="3">
                            <div class="tracker-step-icon">🍽️</div>
                            <div class="tracker-step-info">
                                <h4>4. Pedido Servido en Mesa</h4>
                                <p>Tu pedido ya fue entregado en tu mesa. ¡Buen provecho!</p>
                            </div>
                            <span class="tracker-step-status">Pendiente</span>
                        </li>
                    </ol>

                    <div class="tracker-items-box">
                        <span class="tracker-items-title">Detalle de tu pedido (<span id="trackerTotalAmount">S/ 0.00</span>)</span>
                        <ul class="tracker-items-list" id="trackerItemsList"></ul>
                    </div>

                    <div class="tracker-actions">
                        <button type="button" class="tracker-finish-btn" id="trackerCloseViewBtn">
                            Cerrar ventana de seguimiento
                        </button>
                    </div>
                </div>
            </div>
        </div>
        ${getDishCustomizerMarkup()}`);

    populateTableSelectOptions();
}
