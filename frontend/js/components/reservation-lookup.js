/* ============================================================
   components/reservation-lookup.js  –  Buscador de Reserva (#INT / #RES)
   Ventana modal reutilizada en reserva.html y confirmacion.html.
   ============================================================ */

import { qs, clearChildren, el } from '../core/dom.js';
import { STORAGE_KEYS, readJson } from '../core/storage.js';
import { INITIAL_RESERVATIONS } from '../core/defaults.js';
import { IntipalkaApi } from '../core/api-client.js';

function formatStatusLabel(status) {
    if (status === 'Pendiente') return '⏳ Pendiente de Aprobación';
    if (status === 'Confirmada') return '✔ Reserva Confirmada';
    if (status === 'En Mesa') return '🍽️ Cliente en Mesa';
    return `✕ ${status}`;
}

function resolveAssignedTable(found, foundIdx) {
    if (found.tableNumber) return found.tableNumber;
    const zoneLow = (found.zone || '').toLowerCase();
    if (zoneLow.includes('cava')) return 'Mesa 09';
    if (zoneLow.includes('terraza')) return 'Mesa 03';
    return `Mesa 0${(foundIdx % 6) + 2}`;
}

/**
 * Monta el buscador modal y el botón flotante de consulta de reservas.
 */
export function initReservationLookup() {
    const resLookupTarget = qs('.reservation-sidebar') || qs('.confirmation-card');
    if (!resLookupTarget) return;

    const triggerWrap = document.createElement('div');
    triggerWrap.className = 'res-lookup-trigger-wrap';
    triggerWrap.innerHTML = `
        <button type="button" class="res-lookup-open-btn" id="openResLookupModalBtn">
            <span class="res-lookup-open-icon">🔍</span>
            <span>
                <strong>Consultar Estado de mi Reserva</strong>
                <small>Verifica tu código #INT o #RES y tu mesa asignada</small>
            </span>
        </button>
    `;
    resLookupTarget.appendChild(triggerWrap);

    const floatBtn = document.createElement('button');
    floatBtn.type = 'button';
    floatBtn.className = 'res-lookup-fab';
    floatBtn.id = 'resLookupFabBtn';
    floatBtn.innerHTML = '🔍 <span>Consultar Reserva</span>';
    document.body.appendChild(floatBtn);

    const modalBackdrop = document.createElement('div');
    modalBackdrop.className = 'res-lookup-modal-backdrop';
    modalBackdrop.id = 'resLookupModalBackdrop';
    modalBackdrop.hidden = true;
    modalBackdrop.setAttribute('role', 'dialog');
    modalBackdrop.setAttribute('aria-modal', 'true');
    modalBackdrop.setAttribute('aria-labelledby', 'resLookupModalTitle');
    modalBackdrop.innerHTML = `
        <div class="res-lookup-modal res-lookup-card">
            <button type="button" class="res-lookup-modal-close" id="closeResLookupModalBtn" aria-label="Cerrar ventana">✕</button>
            <span class="res-lookup-modal-tag">VERIFICACIÓN EN TIEMPO REAL</span>
            <h4 id="resLookupModalTitle">🔍 Consultar Estado de mi Reserva</h4>
            <p>Ingresa tu código de comprobante (ej. <code>#INT-82696</code> o <code>#RES-8041</code>) para ver si ya fue confirmada por el Administrador y qué mesa tienes asignada:</p>
            <div class="res-lookup-row">
                <input type="text" id="resLookupInput" placeholder="Ej. #INT-82696 o #RES-8041" aria-label="Código de reserva">
                <button type="button" class="btn btn-dark" id="resLookupBtn">CONSULTAR</button>
            </div>
            <div class="res-lookup-result" id="resLookupResult" hidden></div>
        </div>
    `;
    document.body.appendChild(modalBackdrop);

    const openBtn = qs('#openResLookupModalBtn', triggerWrap);
    const closeBtn = qs('#closeResLookupModalBtn', modalBackdrop);
    const lookupInput = qs('#resLookupInput', modalBackdrop);
    const lookupBtn = qs('#resLookupBtn', modalBackdrop);
    const lookupResult = qs('#resLookupResult', modalBackdrop);

    function openResLookupModal() {
        modalBackdrop.hidden = false;
        setTimeout(() => lookupInput.focus(), 60);
    }

    function closeResLookupModal() {
        modalBackdrop.hidden = true;
    }

    openBtn.addEventListener('click', openResLookupModal);
    floatBtn.addEventListener('click', openResLookupModal);
    closeBtn.addEventListener('click', closeResLookupModal);
    modalBackdrop.addEventListener('click', e => {
        if (e.target === modalBackdrop) closeResLookupModal();
    });
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && !modalBackdrop.hidden) closeResLookupModal();
    });

    async function performReservationLookup() {
        let q = (lookupInput.value || '').trim().toUpperCase();
        if (!q) return;
        if (!q.startsWith('#')) q = `#${q}`;

        let found = null;
        let foundIdx = 0;

        try {
            found = await IntipalkaApi.lookupReservation(q);
        } catch (_) {
            found = null;
        }

        if (!found) {
            const saved = readJson(STORAGE_KEYS.RESERVATIONS, []);
            const list = Array.isArray(saved) && saved.length > 0 ? saved : INITIAL_RESERVATIONS;
            foundIdx = list.findIndex(r => (r.code || '').toUpperCase() === q);
            found = foundIdx >= 0 ? list[foundIdx] : null;
        }

        lookupResult.hidden = false;
        clearChildren(lookupResult);
        if (!found) {
            lookupResult.className = 'res-lookup-result is-not-found';
            lookupResult.append(
                '✕ No encontramos una reserva con el código ',
                el('strong', { textContent: q }),
                '. Verifica el código copiado.'
            );
            return;
        }

        const assignedTable = resolveAssignedTable(found, foundIdx);
        const st = found.status || 'Pendiente';
        lookupResult.className = 'res-lookup-result is-found';
        lookupResult.append(
            el('div', { className: 'res-lookup-found-head' },
                el('strong', { textContent: `${found.code || ''} · ${found.name || ''}` }),
                el('span', { className: 'res-lookup-status-tag', textContent: formatStatusLabel(st) })
            ),
            el('div', { className: 'res-lookup-found-meta' },
                `📅 ${found.date || ''} a las ${found.time || ''} hrs · 👥 ${found.guests || ''} comensal(es)`,
                el('br'),
                `📍 ${found.zone || ''} · `,
                el('strong', { textContent: `🪑 ${assignedTable}` })
            )
        );
    }

    lookupBtn.addEventListener('click', performReservationLookup);
    lookupInput.addEventListener('keydown', ev => {
        if (ev.key === 'Enter') {
            ev.preventDefault();
            performReservationLookup();
        }
    });

    window.addEventListener('storage', e => {
        if (e.key === STORAGE_KEYS.RESERVATIONS && !lookupResult.hidden && lookupInput.value.trim()) {
            performReservationLookup();
        }
    });
}
