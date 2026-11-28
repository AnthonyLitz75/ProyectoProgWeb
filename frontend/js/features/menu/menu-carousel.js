/* ============================================================
   features/menu/menu-carousel.js  –  Carruseles y Ordenamiento de Carta
   ============================================================ */

import { qs, qsa, clearChildren } from '../../core/dom.js';

export function initMobileCarouselTrackControls() {
    const track = qs('.carousel-track');
    const previous = qs('.carousel-prev');
    const next = qs('.carousel-next');
    const status = qs('.carousel-status');
    if (!track || !previous || !next || !status) return;

    const cards = qsa('.dish-card', track);
    if (!cards.length) return;

    const mobile = window.matchMedia('(max-width: 768px)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let scrollFrame = null;

    function offset(element) {
        return element.getBoundingClientRect().left
            - track.getBoundingClientRect().left + track.scrollLeft;
    }

    function currentIndex() {
        let nearest = 0;
        cards.forEach((card, index) => {
            if (Math.abs(offset(card) - 16 - track.scrollLeft)
                < Math.abs(offset(cards[nearest]) - 16 - track.scrollLeft)) {
                nearest = index;
            }
        });
        return nearest;
    }

    function updateControls() {
        if (!mobile.matches) return;
        const index = currentIndex();
        previous.disabled = index === 0;
        next.disabled = index === cards.length - 1;
        const message = `Plato ${index + 1} de ${cards.length}`;
        if (status.textContent !== message) status.textContent = message;
    }

    function goTo(index) {
        const card = cards[Math.max(0, Math.min(index, cards.length - 1))];
        track.scrollTo({
            left: offset(card) - 16,
            behavior: reducedMotion.matches ? 'instant' : 'smooth'
        });
    }

    previous.addEventListener('click', () => goTo(currentIndex() - 1));
    next.addEventListener('click', () => goTo(currentIndex() + 1));
    track.addEventListener('scroll', () => {
        cancelAnimationFrame(scrollFrame);
        scrollFrame = requestAnimationFrame(updateControls);
    }, { passive: true });
    track.addEventListener('keydown', event => {
        if (!mobile.matches || event.target !== track) return;
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
            event.preventDefault();
            goTo(currentIndex() + (event.key === 'ArrowRight' ? 1 : -1));
        }
    });
    window.addEventListener('resize', updateControls);
    updateControls();
}

export function rebuildCategoryCarousel(catSection) {
    const catKey = catSection.dataset.category || 'platos';
    const cards = qsa('.dish-card', catSection);
    if (!cards.length) return;

    if (cards.length > 3) {
        let carouselContainer = qs('.carousel-container', catSection);
        let trackEl = qs('.carousel-track', catSection);
        const oldGrid = qs('.menu-grid', catSection);

        if (!carouselContainer) {
            carouselContainer = document.createElement('div');
            carouselContainer.className = 'carousel-container';
            trackEl = document.createElement('div');
            trackEl.className = 'carousel-track';
            trackEl.id = `${catKey}-track`;
            trackEl.setAttribute('tabindex', '0');
            carouselContainer.appendChild(trackEl);

            if (oldGrid && oldGrid.parentNode === catSection) {
                catSection.replaceChild(carouselContainer, oldGrid);
            } else {
                catSection.appendChild(carouselContainer);
            }
        }

        if (!trackEl) return;
        clearChildren(trackEl);

        const totalPages = Math.ceil(cards.length / 3);
        for (let p = 0; p < totalPages; p++) {
            const pageNum = p + 1;
            const prevPage = p === 0 ? totalPages : p;
            const nextPage = p === totalPages - 1 ? 1 : p + 2;

            const pageEl = document.createElement('div');
            pageEl.className = 'carousel-page';
            pageEl.id = `${catKey}-pag-${pageNum}`;

            const leftArrow = document.createElement('a');
            leftArrow.href = `#${catKey}-pag-${prevPage}`;
            leftArrow.className = 'carousel-arrow arrow-left';
            leftArrow.title = 'Platos anteriores';
            leftArrow.textContent = '\u2039';
            pageEl.appendChild(leftArrow);

            cards.slice(p * 3, p * 3 + 3).forEach(c => pageEl.appendChild(c));

            const rightArrow = document.createElement('a');
            rightArrow.href = `#${catKey}-pag-${nextPage}`;
            rightArrow.className = 'carousel-arrow arrow-right';
            rightArrow.title = 'Siguientes platos';
            rightArrow.textContent = '\u203A';
            pageEl.appendChild(rightArrow);

            trackEl.appendChild(pageEl);
        }

        qsa('.carousel-arrow', trackEl).forEach(arrow => {
            arrow.addEventListener('click', ev => {
                ev.preventDefault();
                const targetPage = qs(arrow.getAttribute('href'), catSection);
                if (!targetPage) return;
                const targetOffset = targetPage.getBoundingClientRect().left
                    - trackEl.getBoundingClientRect().left + trackEl.scrollLeft;
                trackEl.scrollTo({ left: targetOffset, behavior: 'smooth' });
            });
        });
        return;
    }

    let gridEl = qs('.menu-grid', catSection);
    const oldCarousel = qs('.carousel-container', catSection);
    if (!gridEl) {
        gridEl = document.createElement('div');
        gridEl.className = 'menu-grid';
        if (oldCarousel && oldCarousel.parentNode === catSection) {
            catSection.replaceChild(gridEl, oldCarousel);
        } else {
            catSection.appendChild(gridEl);
        }
    }
    cards.forEach(c => gridEl.appendChild(c));
}

export function sortDishesInCarousels(sortMode) {
    qsa('.carousel-track').forEach(trackEl => {
        const pages = qsa('.carousel-page', trackEl);
        const cards = qsa('.dish-card', trackEl);
        if (!pages.length || !cards.length) return;

        cards.sort((a, b) => {
            if (sortMode === 'price-asc') {
                return parseFloat(a.dataset.price) - parseFloat(b.dataset.price);
            }
            if (sortMode === 'price-desc') {
                return parseFloat(b.dataset.price) - parseFloat(a.dataset.price);
            }
            return parseInt(a.dataset.originalIndex, 10) - parseInt(b.dataset.originalIndex, 10);
        });

        cards.forEach((card, idx) => {
            card.style.order = '';
            const targetPage = pages[Math.min(Math.floor(idx / 3), pages.length - 1)];
            const rightArrow = qs('.arrow-right', targetPage);
            if (rightArrow) targetPage.insertBefore(card, rightArrow);
            else targetPage.appendChild(card);
        });
    });
}
