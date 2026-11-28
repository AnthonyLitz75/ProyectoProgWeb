/* ============================================================
   features/home/promo-modal.js  –  Modal de Promociones (index.html)
   ============================================================ */

import { qs } from '../../core/dom.js';

export function initPromoModal() {
    if (!qs('.hero-carousel')) return;

    const template = document.createElement('template');
    template.innerHTML = `
        <button type="button" class="promo-fab" id="promoFab" aria-label="Ver 3 promociones especiales">
            <span>🍷</span>
            <span>Promociones</span>
            <span class="promo-fab-count">3</span>
        </button>

        <div class="promo-modal-backdrop" id="promoModalBackdrop" role="dialog"
             aria-modal="true" aria-labelledby="promoModalTitle">
            <div class="promo-modal">
                <button type="button" class="promo-modal-close" id="promoModalClose" aria-label="Cerrar promociones">×</button>

                <div class="promo-modal-header">
                    <span class="promo-subtitle">EXPERIENCIAS DEL VALLE DEL SOL</span>
                    <h3 id="promoModalTitle">Promociones Exclusivas</h3>
                    <p>Selecciona tu experiencia favorita y menciónala al reservar tu mesa.</p>
                </div>

                <div class="promo-list">
                    <article class="promo-item">
                        <img src="assets/images/varios-vinos.jpg" alt="Copa de Vino Reserva" class="promo-item-img">
                        <div class="promo-item-info">
                            <span class="promo-tag">PROMO 1 • RESERVA ONLINE</span>
                            <h4>Copa de Vino Reserva de Cortesía</h4>
                            <p>
                                Reserva tu mesa online para almuerzo o cena y recibe una
                                <strong>copa de vino Intipalka Reserva</strong> de cortesía por comensal +
                                <strong>15% de dcto.</strong> en el Tour de Viñedos.
                            </p>
                        </div>
                    </article>

                    <article class="promo-item">
                        <img src="assets/images/postre-chocolate.jpg" alt="Cena Maridaje en Pareja" class="promo-item-img">
                        <div class="promo-item-info">
                            <span class="promo-tag">PROMO 2 • ESPECIAL PAREJAS</span>
                            <h4>Experiencia Romántica &amp; Postre de Cortesía</h4>
                            <p>
                                Por el consumo de 2 platos de fondo y 1 botella de
                                <strong>Intipalka Gran Reserva</strong>, recibe gratis nuestro
                                <em>Mousse de Cacao Peruano al 70%</em> o <em>Tarta Rústica</em> para compartir.
                            </p>
                        </div>
                    </article>

                    <article class="promo-item">
                        <img src="assets/images/bodegass.jpg" alt="Sunset y Cata Guiada" class="promo-item-img">
                        <div class="promo-item-info">
                            <span class="promo-tag">PROMO 3 • MARTES A JUEVES</span>
                            <h4>Sunset en el Viñedo &amp; Cata 20% OFF</h4>
                            <p>
                                Disfruta el atardecer iqueño entre las 3:00 pm y 6:00 pm con
                                <strong>20% de descuento</strong> en cata guiada de 4 cepas en cava subterránea
                                y piqueos regionales.
                            </p>
                        </div>
                    </article>
                </div>

                <div class="promo-modal-actions">
                    <a href="reserva.html" class="btn btn-reserve promo-btn-primary">Reservar con Promoción ↗</a>
                    <a href="menu.html" class="promo-btn-secondary">Explorar la Carta</a>
                </div>
            </div>
        </div>`;

    document.body.appendChild(template.content.cloneNode(true));

    const promoBackdrop = document.getElementById('promoModalBackdrop');
    const promoClose = document.getElementById('promoModalClose');
    const promoFab = document.getElementById('promoFab');

    function openPromoModal() {
        promoBackdrop.classList.add('promo-modal--open');
        promoClose.focus();
    }

    function closePromoModal() {
        promoBackdrop.classList.remove('promo-modal--open');
    }

    promoFab.addEventListener('click', openPromoModal);
    promoClose.addEventListener('click', closePromoModal);
    promoBackdrop.addEventListener('click', e => {
        if (e.target === promoBackdrop) closePromoModal();
    });

    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && promoBackdrop.classList.contains('promo-modal--open')) {
            closePromoModal();
        }
    });
}
