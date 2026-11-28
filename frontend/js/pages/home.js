/* ============================================================
   pages/home.js  –  Entrypoint de index.html
   Carruseles Hero/Tours, Formulario de Contacto, Modal de Promociones,
   Horario en Vivo, Reseñas (#testimonios) y Chat en Vivo.
   ============================================================ */

import { onDomReady, qs, qsa, el } from '../core/dom.js';
import { STORAGE_KEYS, readJson, writeJson } from '../core/storage.js';
import { IntipalkaApi } from '../core/api-client.js';
import { initGlobalUi } from '../core/ui-global.js';
import { initHeroCarousel, initTourCarousel } from '../components/hero-tours-carousel.js';
import { initClientChatWidget } from '../components/chat-widget.js';
import { initPromoModal } from '../features/home/promo-modal.js';
import { initLiveScheduleStatus } from '../features/home/live-schedule.js';
import { initTestimonialsReviews } from '../features/home/reviews-widget.js';

function initContactForm() {
    const contactForm = qs('.contact-form');
    if (!contactForm) return;

    contactForm.noValidate = true;
    const fields = qsa('input, textarea', contactForm);

    const rules = {
        name: {
            test: v => v.trim().length >= 2,
            msg: 'Ingresa tu nombre completo (mínimo 2 caracteres).'
        },
        email: {
            test: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()),
            msg: 'Ingresa un correo electrónico válido (ej: nombre@ejemplo.com).'
        },
        message: {
            test: v => v.trim().length >= 10,
            msg: 'Tu consulta debe tener al menos 10 caracteres.'
        }
    };

    fields.forEach(field => {
        if (!field.nextElementSibling?.classList.contains('field-error')) {
            const errEl = el('span', { className: 'field-error', role: 'alert' });
            errEl.setAttribute('aria-live', 'polite');
            field.insertAdjacentElement('afterend', errEl);
        }
    });

    function validateField(field) {
        const rule = rules[field.name];
        const errEl = field.nextElementSibling;
        if (!rule) return true;

        const ok = rule.test(field.value);
        field.classList.toggle('field--error', !ok);
        field.classList.toggle('field--success', ok && field.value.trim() !== '');

        if (errEl?.classList.contains('field-error')) {
            errEl.textContent = ok ? '' : rule.msg;
        }
        return ok;
    }

    fields.forEach(field => {
        field.addEventListener('input', () => validateField(field));
        field.addEventListener('blur', () => validateField(field));
    });

    contactForm.addEventListener('submit', e => {
        e.preventDefault();

        let allValid = true;
        fields.forEach(field => { if (!validateField(field)) allValid = false; });

        if (!allValid) {
            const firstError = qs('.field--error', contactForm);
            if (firstError) firstError.focus();
            return;
        }

        const nameVal = qs('[name="name"]', contactForm)?.value.trim() || 'Cliente';
        const emailVal = qs('[name="email"]', contactForm)?.value.trim() || '';
        const textVal = qs('[name="message"]', contactForm)?.value.trim() || '';

        IntipalkaApi.createContactMessage(nameVal, emailVal, textVal)
            .then(() => IntipalkaApi.syncFromDatabase())
            .catch(() => {});

        const msgList = readJson(STORAGE_KEYS.MESSAGES, []);
        msgList.unshift({
            id: `#MSJ-${Math.floor(1000 + Math.random() * 9000)}`,
            name: nameVal,
            email: emailVal,
            message: textVal,
            createdAt: new Date().toLocaleString('es-PE', {
                day: '2-digit', month: '2-digit', year: 'numeric',
                hour: '2-digit', minute: '2-digit'
            }),
            status: 'Pendiente'
        });
        writeJson(STORAGE_KEYS.MESSAGES, msgList);

        let status = qs('.form-status', contactForm);
        if (!status) {
            status = el('p', { className: 'form-status', role: 'status' });
            contactForm.appendChild(status);
        }

        status.textContent = '✔ ¡Mensaje enviado! Te responderemos a la brevedad.';
        status.classList.add('form-status--success');

        contactForm.reset();
        fields.forEach(field => {
            field.classList.remove('field--error', 'field--success');
            const errEl = field.nextElementSibling;
            if (errEl?.classList.contains('field-error')) errEl.textContent = '';
        });
    });
}

onDomReady(() => {
    initGlobalUi();
    initHeroCarousel();
    initTourCarousel();
    initContactForm();
    initPromoModal();
    initLiveScheduleStatus();
    initTestimonialsReviews();
    initClientChatWidget();
});
