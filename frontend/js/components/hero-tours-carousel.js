/* ============================================================
   components/hero-tours-carousel.js  –  Carruseles de Inicio
   Unifica la lógica compartida del Hero principal y la sección #tours.
   ============================================================ */

import { qs, qsa } from '../core/dom.js';

function setupSlideCarousel({
    rootSelector,
    slideSelector,
    activeSlideClass,
    dotsSelector,
    dotExtraClass = '',
    prevSelector,
    nextSelector,
    dotAriaPrefix,
    autoDelayMs = 0,
    enableKeyboard = false
}) {
    const root = qs(rootSelector);
    if (!root) return null;

    const slides = qsa(slideSelector, root);
    const dotsWrapper = qs(dotsSelector, root);
    if (!slides.length || !dotsWrapper) return null;

    const btnPrev = qs(prevSelector, root);
    const btnNext = qs(nextSelector, root);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let current = 0;
    let timer = null;

    const dots = slides.map((_, i) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = dotExtraClass ? `carousel-dot ${dotExtraClass}` : 'carousel-dot';
        dot.setAttribute('aria-label', `${dotAriaPrefix} ${i + 1}`);
        dotsWrapper.appendChild(dot);
        return dot;
    });

    function goTo(index) {
        slides[current].classList.remove(activeSlideClass);
        dots[current].classList.remove('carousel-dot--active');
        current = (index + slides.length) % slides.length;
        slides[current].classList.add(activeSlideClass);
        dots[current].classList.add('carousel-dot--active');
    }

    function stopAuto() {
        if (timer) clearInterval(timer);
        timer = null;
    }

    function startAuto() {
        if (!autoDelayMs || reducedMotion) return;
        stopAuto();
        timer = setInterval(() => goTo(current + 1), autoDelayMs);
    }

    dots.forEach((dot, i) => {
        dot.addEventListener('click', () => {
            stopAuto();
            goTo(i);
            startAuto();
        });
    });

    if (btnNext) {
        btnNext.addEventListener('click', () => {
            stopAuto();
            goTo(current + 1);
            startAuto();
        });
    }
    if (btnPrev) {
        btnPrev.addEventListener('click', () => {
            stopAuto();
            goTo(current - 1);
            startAuto();
        });
    }

    if (autoDelayMs) {
        root.addEventListener('mouseenter', stopAuto);
        root.addEventListener('mouseleave', startAuto);
        root.addEventListener('focusin', stopAuto);
        root.addEventListener('focusout', startAuto);
    }

    if (enableKeyboard) {
        root.addEventListener('keydown', e => {
            if (e.key === 'ArrowRight') { stopAuto(); goTo(current + 1); startAuto(); }
            if (e.key === 'ArrowLeft') { stopAuto(); goTo(current - 1); startAuto(); }
        });
    }

    goTo(0);
    startAuto();
    return root;
}

/**
 * Inicializa el carrusel automático del Hero de portada.
 */
export function initHeroCarousel() {
    return setupSlideCarousel({
        rootSelector: '.hero-carousel',
        slideSelector: '.hero-slide',
        activeSlideClass: 'hero-slide--active',
        dotsSelector: '.carousel-dots',
        prevSelector: '.carousel-btn-prev',
        nextSelector: '.carousel-btn-next',
        dotAriaPrefix: 'Ir a imagen',
        autoDelayMs: 5000,
        enableKeyboard: true
    });
}

/**
 * Inicializa el carrusel de experiencias y tours en #tours.
 */
export function initTourCarousel() {
    return setupSlideCarousel({
        rootSelector: '.tour-carousel',
        slideSelector: '.tour-slide',
        activeSlideClass: 'tour-slide--active',
        dotsSelector: '.tour-dots',
        dotExtraClass: 'tour-dot',
        prevSelector: '.tour-btn-prev',
        nextSelector: '.tour-btn-next',
        dotAriaPrefix: 'Ver tour'
    });
}
