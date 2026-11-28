/* ============================================================
   pages/confirmacion.js  –  Entrypoint de confirmacion.html
   Muestra el comprobante de reserva, consulta el backend por ?code=,
   permite copiar/imprimir y sincroniza cambios de estado en vivo.
   ============================================================ */

import { onDomReady, qs, clearChildren, el } from '../core/dom.js';
import { STORAGE_KEYS, SESSION_KEYS, readJson, readSession } from '../core/storage.js';
import { ZONE_NAMES, OCCASION_NAMES } from '../core/defaults.js';
import { IntipalkaApi } from '../core/api-client.js';
import { initGlobalUi } from '../core/ui-global.js';
import { initReservationLookup } from '../components/reservation-lookup.js';
import { initClientChatWidget } from '../components/chat-widget.js';

function formatVoucherStatus(status) {
    if (status === 'Confirmada') return 'Confirmada';
    if (status && status !== 'Pendiente') return status;
    return 'Pendiente de Aprobación';
}

function initConfirmationPage() {
    const printReceiptBtn = document.getElementById('printReceiptBtn');
    if (printReceiptBtn) {
        printReceiptBtn.addEventListener('click', () => window.print());
    }

    const confirmationCard = qs('.confirmation-card');
    if (!confirmationCard) return;

    const params = new URLSearchParams(window.location.search);
    const codeParam = params.get('code');

    let resData = null;
    try {
        const lastRaw = readSession(SESSION_KEYS.LAST_RESERVATION);
        if (lastRaw) {
            const parsed = JSON.parse(lastRaw);
            if (!codeParam || parsed.code === codeParam) {
                resData = parsed;
            }
        }
        if (!resData && codeParam) {
            const list = readJson(STORAGE_KEYS.RESERVATIONS, []);
            resData = Array.isArray(list) ? (list.find(r => r.code === codeParam) || null) : null;
        }
    } catch (_) {}

    const name = resData?.name || params.get('name');
    const date = resData?.date || params.get('date');
    const time = resData?.time || params.get('time');
    const guests = resData?.guests || params.get('guests');
    const zone = resData?.zone || params.get('zone');
    const occasion = resData?.occasion || params.get('occasion');
    const chosenTable = resData?.tableNumber || params.get('table') || 'Mesa 02';
    const voucherCode = resData?.code || codeParam || `#INT-${Math.floor(100000 + Math.random() * 900000)}`;
    const voucherStatus = formatVoucherStatus(resData?.status);

    if (name) {
        const titleEl = qs('.confirmation-title', confirmationCard);
        if (titleEl) {
            titleEl.textContent = `¡Gracias, ${name}! Tu reserva está registrada`;
        }
    }

    function renderSummaryDetailsList(listEl, rows) {
        clearChildren(listEl);
        rows.forEach(([label, val]) => {
            listEl.appendChild(el('li', {}, el('span', { textContent: label }), ' ', el('strong', { textContent: val })));
        });
    }

    const summaryBox = el('div', { className: 'confirmation-summary-box' });
    const hasDetails = Boolean(name || date || time || guests || zone || occasion || chosenTable);

    summaryBox.appendChild(
        el('div', { className: 'voucher-header' },
            el('div', { className: 'voucher-header-left' },
                el('span', { className: 'voucher-label', textContent: 'COMPROBANTE DE SOLICITUD' }),
                el('div', { className: 'voucher-code-row' },
                    el('strong', { className: 'voucher-code', id: 'voucherCodeText', textContent: voucherCode }),
                    el('button', {
                        type: 'button',
                        className: 'voucher-copy-btn',
                        id: 'voucherCopyBtn',
                        title: 'Copiar código de comprobante',
                        textContent: '📋 Copiar'
                    })
                )
            ),
            el('span', { className: 'voucher-status-pill', textContent: voucherStatus })
        )
    );

    if (hasDetails) {
        const listEl = el('ul', { className: 'confirmation-summary-list' });
        const rows = [];
        if (name) rows.push(['Titular:', name]);
        rows.push(['Mesa Asignada:', `🪑 ${chosenTable}`]);
        if (date) rows.push(['Fecha:', date]);
        if (time) rows.push(['Horario:', `${time} hrs`]);
        if (guests) rows.push(['Personas:', `${guests} comensal(es)`]);
        if (zone) rows.push(['Ambiente:', ZONE_NAMES[zone] || zone]);
        if (occasion) rows.push(['Motivo:', OCCASION_NAMES[occasion] || occasion]);
        renderSummaryDetailsList(listEl, rows);
        summaryBox.append(el('h4', { textContent: '📋 Resumen de tu Reservación:' }), listEl);
    }

    if (!resData && codeParam) {
        IntipalkaApi.lookupReservation(codeParam)
            .then(found => {
                if (!found) return;
                const titleEl = qs('.confirmation-title', confirmationCard);
                if (titleEl && found.name) {
                    titleEl.textContent = `¡Gracias, ${found.name}! Tu reserva está registrada`;
                }
                const pill = qs('.voucher-status-pill', summaryBox);
                if (pill) {
                    pill.textContent = found.status === 'Pendiente' ? 'Pendiente de Aprobación' : found.status;
                }
                const listEl = qs('.confirmation-summary-list', summaryBox);
                if (listEl) {
                    renderSummaryDetailsList(listEl, [
                        ['Titular:', found.name || ''],
                        ['Mesa Asignada:', `🪑 ${found.tableNumber || 'Mesa 02'}`],
                        ['Fecha:', found.date || ''],
                        ['Horario:', `${found.time || ''} hrs`],
                        ['Personas:', `${found.guests || ''} comensal(es)`],
                        ['Ambiente:', found.zone || ''],
                        ['Motivo:', found.occasion || '']
                    ]);
                }
            })
            .catch(() => {});
    }

    const infoBox = qs('.confirmation-info-box', confirmationCard);
    if (infoBox) {
        infoBox.insertAdjacentElement('beforebegin', summaryBox);
    }

    const copyBtn = qs('#voucherCopyBtn', summaryBox);
    if (copyBtn) {
        copyBtn.addEventListener('click', () => {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(voucherCode).catch(() => {});
            }
            copyBtn.textContent = '✓ ¡Copiado!';
            copyBtn.classList.add('is-copied');
            setTimeout(() => {
                copyBtn.textContent = '📋 Copiar';
                copyBtn.classList.remove('is-copied');
            }, 2000);
        });
    }

    window.addEventListener('storage', e => {
        if (e.key === STORAGE_KEYS.RESERVATIONS || e.key === STORAGE_KEYS.DB_SYNC_EVENT) {
            const list = readJson(STORAGE_KEYS.RESERVATIONS, []);
            const found = Array.isArray(list) ? list.find(r => r.code === voucherCode) : null;
            const pill = qs('.voucher-status-pill', summaryBox);
            if (found && pill) {
                pill.textContent = found.status === 'Pendiente' ? 'Pendiente de Aprobación' : found.status;
            }
        }
    });
}

onDomReady(() => {
    initGlobalUi();
    initConfirmationPage();
    initReservationLookup();
    initClientChatWidget();
});
