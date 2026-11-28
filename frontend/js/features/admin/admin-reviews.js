/* ============================================================
   features/admin/admin-reviews.js  –  Moderación de Reseñas
   ============================================================ */

import { clearChildren, el, svgFromMarkup } from '../../core/dom.js';
import { IntipalkaApi } from '../../core/api-client.js';
import { ADMIN_SVGS, showAdminToast, getReviewsList, saveReviewsList } from './admin-shared.js';

export function initReviewsModule() {
    function renderReviewsSection() {
        const reviewsListEl = document.getElementById('adminReviewsList');
        if (!reviewsListEl) return;
        clearChildren(reviewsListEl);

        const reviews = getReviewsList();
        if (reviews.length === 0) {
            reviewsListEl.appendChild(
                el('p', { className: 'admin-empty-msg', textContent: 'Aún no hay reseñas registradas.' })
            );
            return;
        }

        reviews.forEach(rev => {
            const isPub = Boolean(rev.published);
            const starCount = Math.max(1, Math.min(5, Number(rev.stars || 5)));
            const starsStr = '★'.repeat(starCount) + '☆'.repeat(5 - starCount);

            const toggleBtn = el('button', {
                type: 'button',
                className: `admin-stage-btn ${isPub ? 'is-current' : ''}`,
                textContent: isPub ? '✔ Publicada en index.html (Ocultar)' : 'Publicar en index.html'
            });
            const deleteBtn = el('button', {
                type: 'button',
                className: 'res-act-btn res-act-cancel'
            }, svgFromMarkup(ADMIN_SVGS.trash), ' Eliminar');

            const card = el('article', { className: `admin-order-card ${isPub ? 'stage-3' : ''}` },
                el('div', { className: 'admin-order-top' },
                    el('div', {},
                        el('span', { className: 'admin-order-code', textContent: rev.id || '#REV' }),
                        el('strong', { className: 'admin-order-client', textContent: rev.name || '' }),
                        el('span', { className: 'admin-review-stars', textContent: starsStr }),
                        el('span', {
                            className: 'admin-order-time',
                            textContent: `${rev.dish || 'Experiencia El Intipalka'} · ${rev.createdAt || 'Hoy'}`
                        })
                    ),
                    el('div', { className: 'admin-order-right' },
                        el('span', {
                            className: `admin-status-badge ${isPub ? 'is-available' : 'is-soldout'}`,
                            textContent: isPub ? '✔ Publicada en Web' : '● Oculta / Pendiente'
                        })
                    )
                ),
                el('div', {
                    className: 'admin-order-items',
                    style: { marginBottom: '12px', lineHeight: '1.55' },
                    textContent: `"${rev.comment || ''}"`
                }),
                el('div', { className: 'admin-order-footer' },
                    el('span', {
                        className: 'admin-stage-label',
                        textContent: 'Visibilidad en la sección Opiniones de index.html:'
                    }),
                    el('div', { className: 'admin-stage-group' }, toggleBtn, deleteBtn)
                )
            );

            toggleBtn.addEventListener('click', () => {
                const list = getReviewsList();
                const target = list.find(r => r.id === rev.id);
                if (!target) return;
                target.published = !target.published;
                saveReviewsList(list);
                IntipalkaApi.toggleReview(rev.id).catch(err => {
                    showAdminToast(err?.message || `Error al actualizar reseña ${rev.id}`);
                    IntipalkaApi.syncFromDatabase();
                });
                renderReviewsSection();
                showAdminToast(
                    target.published
                        ? `Reseña de ${rev.name} publicada en index.html`
                        : `Reseña de ${rev.name} ocultada de index.html`
                );
            });

            deleteBtn.addEventListener('click', () => {
                if (card.parentNode === reviewsListEl) reviewsListEl.removeChild(card);
                saveReviewsList(getReviewsList().filter(r => r.id !== rev.id));
                IntipalkaApi.deleteReview(rev.id).catch(err => {
                    showAdminToast(err?.message || `Error al eliminar reseña ${rev.id}`);
                    IntipalkaApi.syncFromDatabase();
                });
                renderReviewsSection();
                showAdminToast(`Reseña de ${rev.name} eliminada`);
            });

            reviewsListEl.appendChild(card);
        });
    }

    return { renderReviewsSection };
}
