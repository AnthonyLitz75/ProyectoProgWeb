/* ============================================================
   features/home/reviews-widget.js  –  Reseñas y Testimonios
   ============================================================ */

import { qs, qsa, clearChildren, el } from '../../core/dom.js';
import { STORAGE_KEYS, readStorage, readJson, writeJson } from '../../core/storage.js';
import { IntipalkaApi } from '../../core/api-client.js';

const INITIAL_REVIEWS = [
    {
        id: '#REV-501',
        name: 'Camila Benavides',
        dish: 'Lomo Saltado al Pisco & Vino Tannat',
        stars: 5,
        comment: 'La vista a los viñedos al atardecer y el Lomo Saltado al Pisco fueron espectaculares. Atención de primera.',
        createdAt: 'Hoy · 01:15 p. m.',
        published: true
    },
    {
        id: '#REV-498',
        name: 'Sebastián Alarcón',
        dish: 'Tour de Bodega & Paella Marina',
        stars: 5,
        comment: 'Excelente maridaje con Intipalka Reserva. Muy recomendado para ir en pareja o familia.',
        createdAt: 'Ayer · 06:20 p. m.',
        published: true
    }
];

function buildReviewFormWidget() {
    const widget = el('div', { className: 'client-review-widget' });
    const template = document.createElement('template');
    template.innerHTML = `
        <div class="client-review-cta">
            <button type="button" class="btn btn-gold" id="toggleReviewFormBtn">
                ★ Dejar mi Opinión y Calificar Experiencia
            </button>
        </div>
        <form class="client-review-form" id="clientReviewForm" hidden novalidate>
            <h4>Comparte tu experiencia en El Intipalka</h4>
            <div class="client-review-row">
                <div class="client-review-field">
                    <label for="revClientName">Tu nombre</label>
                    <input type="text" id="revClientName" placeholder="Ej. Lucía Paredes" required>
                </div>
                <div class="client-review-field">
                    <label for="revClientDish">Plato o Tour favorito</label>
                    <input type="text" id="revClientDish" placeholder="Ej. Lomo Saltado al Pisco / Cata Reserva" required>
                </div>
                <div class="client-review-field">
                    <label for="revClientStars">Calificación</label>
                    <select id="revClientStars">
                        <option value="5">★★★★★ (5/5 Excelente)</option>
                        <option value="4">★★★★☆ (4/5 Muy bueno)</option>
                        <option value="3">★★★☆☆ (3/5 Bueno)</option>
                        <option value="2">★★☆☆☆ (2/5 Regular)</option>
                        <option value="1">★☆☆☆☆ (1/5 Por mejorar)</option>
                    </select>
                </div>
            </div>
            <div class="client-review-field">
                <label for="revClientComment">Tu comentario</label>
                <textarea id="revClientComment" rows="3" placeholder="Cuéntanos qué te pareció la gastronomía, los vinos o la atención..." required></textarea>
            </div>
            <div class="client-review-actions">
                <button type="submit" class="btn btn-dark">Publicar Reseña ↗</button>
                <span class="client-review-feedback" id="clientReviewFeedback"></span>
            </div>
        </form>`;
    widget.appendChild(template.content.cloneNode(true));
    return widget;
}

function buildReviewCard(rev) {
    const initials = (rev.name || 'CI')
        .split(/\s+/)
        .map(w => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
    const starCount = Math.max(1, Math.min(5, Number(rev.stars || 5)));
    const starsText = '★'.repeat(starCount) + '☆'.repeat(5 - starCount);

    return el('div', { className: 'testimonial-card', dataset: { customReview: 'true' } },
        el('div', { className: 'card-quote-mark', textContent: '“' }),
        el('div', { className: 'testimonial-stars', textContent: starsText }),
        el('p', { className: 'testimonial-text', textContent: rev.comment || '' }),
        el('div', { className: 'testimonial-author' },
            el('div', { className: 'author-avatar', textContent: initials }),
            el('div', { className: 'author-info' },
                el('h4', { textContent: rev.name || '' }),
                el('span', { textContent: rev.dish || 'Comensal Verificado' })
            )
        )
    );
}

export function initTestimonialsReviews() {
    const testimonialsSection = document.getElementById('testimonios');
    const initialTestimGrid = testimonialsSection ? qs('.testimonials-grid', testimonialsSection) : null;
    if (!testimonialsSection || !initialTestimGrid) return;

    const baseTestimonialCards = qsa('.testimonial-card', initialTestimGrid);

    function getSavedReviews() {
        if (readStorage(STORAGE_KEYS.REVIEWS) !== null) {
            const parsed = readJson(STORAGE_KEYS.REVIEWS, null);
            if (Array.isArray(parsed)) return parsed;
        }
        writeJson(STORAGE_KEYS.REVIEWS, INITIAL_REVIEWS);
        return [...INITIAL_REVIEWS];
    }

    const reviewBoxWrap = buildReviewFormWidget();
    testimonialsSection.appendChild(reviewBoxWrap);

    function renderReviewsCarousel(allCards, scrollToLastPage) {
        let carouselWrap = qs('.testimonials-carousel-container', testimonialsSection);
        let trackEl = qs('.testimonials-carousel-track', testimonialsSection);
        const oldGrid = qs('.testimonials-grid', testimonialsSection);

        if (!carouselWrap) {
            carouselWrap = el('div', { className: 'testimonials-carousel-container' });
            trackEl = el('div', { className: 'testimonials-carousel-track', tabindex: '0' });
            carouselWrap.appendChild(trackEl);

            if (oldGrid && oldGrid.parentNode === testimonialsSection) {
                testimonialsSection.replaceChild(carouselWrap, oldGrid);
            } else {
                const headerEl = qs('.testimonials-header', testimonialsSection);
                if (headerEl) headerEl.insertAdjacentElement('afterend', carouselWrap);
                else testimonialsSection.insertBefore(carouselWrap, testimonialsSection.firstChild);
            }
        }

        clearChildren(trackEl);
        const totalPages = Math.ceil(allCards.length / 3);
        for (let p = 0; p < totalPages; p++) {
            const pageNum = p + 1;
            const prevPage = p === 0 ? totalPages : p;
            const nextPage = p === totalPages - 1 ? 1 : p + 2;

            const pageEl = el('div', { className: 'testimonials-carousel-page', id: `opiniones-pag-${pageNum}` });
            pageEl.appendChild(el('a', {
                href: `#opiniones-pag-${prevPage}`,
                className: 'testimonials-arrow arrow-left',
                title: 'Opiniones anteriores',
                textContent: '\u2039'
            }));

            allCards.slice(p * 3, p * 3 + 3).forEach(c => {
                c.style.opacity = '1';
                c.style.transform = 'none';
                pageEl.appendChild(c);
            });

            pageEl.appendChild(el('a', {
                href: `#opiniones-pag-${nextPage}`,
                className: 'testimonials-arrow arrow-right',
                title: 'Siguientes opiniones',
                textContent: '\u203A'
            }));
            trackEl.appendChild(pageEl);
        }

        qsa('.testimonials-arrow', trackEl).forEach(arrow => {
            arrow.addEventListener('click', ev => {
                ev.preventDefault();
                const targetPage = qs(arrow.getAttribute('href'), testimonialsSection);
                if (!targetPage) return;
                const targetOffset = targetPage.getBoundingClientRect().left
                    - trackEl.getBoundingClientRect().left + trackEl.scrollLeft;
                trackEl.scrollTo({ left: targetOffset, behavior: 'smooth' });
            });
        });

        if (scrollToLastPage && trackEl.lastElementChild) {
            const lastPage = trackEl.lastElementChild;
            setTimeout(() => {
                const targetOffset = lastPage.getBoundingClientRect().left
                    - trackEl.getBoundingClientRect().left + trackEl.scrollLeft;
                trackEl.scrollTo({ left: targetOffset, behavior: 'smooth' });
            }, 60);
        }
    }

    function renderPublishedReviews(scrollToLastPage = false) {
        const list = getSavedReviews().filter(r => r && r.published);
        const customCards = list.map(buildReviewCard);
        const allCards = [...baseTestimonialCards, ...customCards];

        if (allCards.length > 3) {
            renderReviewsCarousel(allCards, scrollToLastPage);
            return;
        }

        let gridEl = qs('.testimonials-grid', testimonialsSection);
        const oldCarousel = qs('.testimonials-carousel-container', testimonialsSection);
        if (!gridEl) {
            gridEl = el('div', { className: 'testimonials-grid' });
            if (oldCarousel && oldCarousel.parentNode === testimonialsSection) {
                testimonialsSection.replaceChild(gridEl, oldCarousel);
            } else {
                testimonialsSection.insertBefore(gridEl, reviewBoxWrap);
            }
        }
        clearChildren(gridEl);
        allCards.forEach(c => {
            c.style.opacity = '1';
            c.style.transform = 'none';
            gridEl.appendChild(c);
        });
    }

    const toggleBtn = qs('#toggleReviewFormBtn', reviewBoxWrap);
    const revForm = qs('#clientReviewForm', reviewBoxWrap);
    const feedback = qs('#clientReviewFeedback', reviewBoxWrap);

    toggleBtn.addEventListener('click', () => {
        revForm.hidden = !revForm.hidden;
        if (!revForm.hidden) qs('#revClientName', revForm)?.focus();
    });

    revForm.addEventListener('submit', e => {
        e.preventDefault();
        const name = qs('#revClientName', revForm).value.trim();
        const dish = qs('#revClientDish', revForm).value.trim();
        const stars = parseInt(qs('#revClientStars', revForm).value, 10) || 5;
        const comment = qs('#revClientComment', revForm).value.trim();

        if (!name || !comment) {
            feedback.textContent = 'Por favor escribe tu nombre y tu comentario.';
            feedback.style.color = '#c62828';
            return;
        }

        const dishVal = dish || 'Comensal El Intipalka';
        const list = getSavedReviews();
        list.push({
            id: `#REV-${Math.floor(100 + Math.random() * 900)}`,
            name,
            dish: dishVal,
            stars,
            comment,
            createdAt: 'Hace instantes',
            published: true
        });
        writeJson(STORAGE_KEYS.REVIEWS, list);

        IntipalkaApi.createReview(name, dishVal, stars, comment)
            .then(() => IntipalkaApi.syncFromDatabase())
            .catch(() => {
                feedback.textContent = '⚠ Reseña guardada localmente (sin conexión al servidor).';
            });

        revForm.reset();
        feedback.textContent = '✔ ¡Gracias! Tu reseña se agregó a continuación. Usa las flechas ‹ › para desplazarte.';
        feedback.style.color = '#1e7e4e';
        renderPublishedReviews(true);
    });

    renderPublishedReviews(false);
    window.addEventListener('storage', e => {
        if (e.key === STORAGE_KEYS.REVIEWS || e.key === STORAGE_KEYS.DB_SYNC_EVENT) {
            renderPublishedReviews(false);
        }
    });
}
