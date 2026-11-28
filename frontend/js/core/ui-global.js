/* ============================================================
   core/ui-global.js  –  UI global compartida en todas las páginas
   Navbar sticky/activo, Scroll Reveal, Back-to-top, Modo Oscuro
   y Modales informativos del footer.
   ============================================================ */

import { qs, qsa } from './dom.js';
import { STORAGE_KEYS, readStorage, writeStorage } from './storage.js';

const FOOTER_INFO = {
    terminos: {
        title: 'Términos y Condiciones',
        body: 'Las reservaciones en El Intipalka Restaurante S.A.C. (RUC 20512345678) cuentan con 15 minutos de tolerancia. Los pedidos en carta están sujetos a disponibilidad de stock diario.'
    },
    privacidad: {
        title: 'Política de Privacidad',
        body: 'Tus datos personales (nombre, teléfono y correo) se utilizan exclusivamente para gestionar tus reservaciones, pedidos y consultas en el restaurante.'
    },
    cookies: {
        title: 'Política de Cookies y Almacenamiento Local',
        body: 'Utilizamos almacenamiento local del navegador únicamente para conservar tu carrito de compras, platos favoritos, preferencia de tema claro/oscuro y seguimiento de pedido.'
    },
    uso: {
        title: 'Términos de Uso',
        body: 'El contenido, carta gastronómica e imágenes pertenecen a El Intipalka Restaurante & Viñedos (Carretera San José de los Molinos Km 11, Los Molinos, Ica).'
    },
    datos: {
        title: 'Tratamiento de Datos Personales',
        body: 'Para consultas, rectificación o eliminación de tus datos de reserva o contacto escríbenos a reservas@hotelvinasqueirolo.com o llama al (+51) 965 397 086.'
    },
    'social-facebook': {
        title: 'Canales Oficiales — Facebook',
        body: 'Comunícate con nuestro equipo de atención por teléfono al (+51) 965 397 086 o al correo reservas@hotelvinasqueirolo.com para eventos y novedades en Ica.'
    },
    'social-instagram': {
        title: 'Canales Oficiales — Instagram',
        body: 'Consulta nuestras experiencias de viñedo, maridaje y promociones vigentes directamente desde la sección de Promociones o escribiendo a reservas@hotelvinasqueirolo.com.'
    },
    'social-youtube': {
        title: 'Canales Oficiales — YouTube',
        body: 'Descubre más sobre nuestra propuesta gastronómica y enoturística en el Valle del Sol contactando a reservas@hotelvinasqueirolo.com.'
    }
};

/**
 * Configura el navbar sticky, el enlace activo por sección visible y el cierre móvil.
 * @returns {Element|null} Elemento .navbar si existe en la página.
 */
export function initNavbar() {
    const navbar = qs('.navbar');
    const navLinks = qsa('.nav-links a');
    const navLinksHash = qsa('.nav-links a[href^="#"]');
    const navToggle = document.getElementById('nav-toggle');
    const sections = qsa('main[id], section[id]');

    if (navbar) {
        window.addEventListener('scroll', () => {
            navbar.classList.toggle('navbar--scrolled', window.scrollY > 60);
        }, { passive: true });
    }

    if (navLinksHash.length && sections.length) {
        const sectionObserver = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                navLinksHash.forEach(link => {
                    link.classList.toggle(
                        'nav-active',
                        link.getAttribute('href') === `#${entry.target.id}`
                    );
                });
            });
        }, { rootMargin: '-40% 0px -55% 0px' });

        sections.forEach(sec => sectionObserver.observe(sec));
    }

    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            if (navToggle) navToggle.checked = false;
        });
    });

    return navbar;
}

/**
 * Anima la entrada de secciones y tarjetas al entrar en el viewport.
 */
export function initScrollReveal() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const revealTargets = qsa(`
        .history-content,
        .gastronomy-content,
        .tour-slides-wrapper,
        .testimonial-card,
        .dish-card,
        .contact-form-container,
        .contact-schedule-container,
        .reservation-card,
        .reservation-sidebar,
        .confirmation-card
    `);
    if (!revealTargets.length) return;

    revealTargets.forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(32px)';
        el.style.transition = 'opacity 0.65s ease, transform 0.65s ease';
    });

    const revealObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            const siblings = [...(entry.target.parentElement?.children || [])];
            const index = siblings.indexOf(entry.target);
            const delay = Math.min(index * 80, 320);

            setTimeout(() => {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }, delay);

            revealObserver.unobserve(entry.target);
        });
    }, { rootMargin: '0px 0px -60px 0px', threshold: 0.1 });

    revealTargets.forEach(el => revealObserver.observe(el));
}

/**
 * Crea y controla el botón flotante "Volver arriba".
 */
export function initBackToTop() {
    if (document.getElementById('back-to-top')) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const backTopBtn = document.createElement('button');
    backTopBtn.id = 'back-to-top';
    backTopBtn.className = 'back-to-top-btn';
    backTopBtn.setAttribute('aria-label', 'Volver al inicio');
    backTopBtn.textContent = '↑';
    document.body.appendChild(backTopBtn);

    window.addEventListener('scroll', () => {
        backTopBtn.classList.toggle('back-to-top-btn--visible', window.scrollY > 400);
    }, { passive: true });

    backTopBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'instant' : 'smooth' });
    });
}

/**
 * Inicializa y persiste la preferencia de modo claro / oscuro.
 * @param {Element|null} [navbarEl]
 */
export function initDarkMode(navbarEl = qs('.navbar')) {
    const rootHtml = document.documentElement;

    function getInitialTheme() {
        const saved = readStorage(STORAGE_KEYS.THEME);
        if (saved === 'dark' || saved === 'light') return saved;
        return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }

    let darkToggleBtn = qs('.dark-mode-toggle');
    if (!darkToggleBtn && navbarEl) {
        darkToggleBtn = document.createElement('button');
        darkToggleBtn.type = 'button';
        darkToggleBtn.className = 'dark-mode-toggle';
        navbarEl.appendChild(darkToggleBtn);
    }

    function applyTheme(theme) {
        if (theme === 'dark') {
            rootHtml.setAttribute('data-theme', 'dark');
        } else {
            rootHtml.removeAttribute('data-theme');
        }
        if (darkToggleBtn) {
            const isDark = theme === 'dark';
            darkToggleBtn.textContent = isDark ? '☀️' : '🌙';
            darkToggleBtn.setAttribute(
                'aria-label',
                isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
            );
            darkToggleBtn.setAttribute('aria-pressed', String(isDark));
            darkToggleBtn.title = isDark ? 'Modo claro' : 'Modo oscuro';
        }
    }

    applyTheme(getInitialTheme());

    if (darkToggleBtn) {
        darkToggleBtn.addEventListener('click', () => {
            const nextTheme = rootHtml.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
            writeStorage(STORAGE_KEYS.THEME, nextTheme);
            applyTheme(nextTheme);
        });
    }
}

/**
 * Activa los modales informativos para enlaces legales y canales del footer.
 */
export function initFooterModals() {
    const footerModalTriggers = qsa('[data-footer-modal]');
    if (!footerModalTriggers.length) return;

    const footerModal = document.createElement('div');
    footerModal.className = 'res-lookup-modal-backdrop';
    footerModal.hidden = true;
    footerModal.setAttribute('role', 'dialog');
    footerModal.setAttribute('aria-modal', 'true');
    footerModal.setAttribute('aria-labelledby', 'footerInfoModalTitle');
    footerModal.innerHTML = `
        <div class="res-lookup-modal res-lookup-card">
            <button type="button" class="res-lookup-modal-close" id="footerInfoCloseBtn" aria-label="Cerrar">✕</button>
            <span class="res-lookup-modal-tag">EL INTIPALKA · INFORMACIÓN</span>
            <h4 id="footerInfoModalTitle"></h4>
            <p id="footerInfoModalBody"></p>
        </div>
    `;
    document.body.appendChild(footerModal);

    const titleEl = qs('#footerInfoModalTitle', footerModal);
    const bodyEl = qs('#footerInfoModalBody', footerModal);
    const closeFooterBtn = qs('#footerInfoCloseBtn', footerModal);

    footerModalTriggers.forEach(link => {
        link.addEventListener('click', e => {
            const info = FOOTER_INFO[link.dataset.footerModal];
            if (!info) return;
            e.preventDefault();
            titleEl.textContent = info.title;
            bodyEl.textContent = info.body;
            footerModal.hidden = false;
            closeFooterBtn.focus();
        });
    });

    closeFooterBtn.addEventListener('click', () => { footerModal.hidden = true; });
    footerModal.addEventListener('click', e => {
        if (e.target === footerModal) footerModal.hidden = true;
    });
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && !footerModal.hidden) footerModal.hidden = true;
    });
}

/**
 * Inicializa toda la UI global compartida del sitio.
 */
export function initGlobalUi() {
    const navbar = initNavbar();
    initScrollReveal();
    initBackToTop();
    initDarkMode(navbar);
    initFooterModals();
}
