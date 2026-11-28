/* ============================================================
   pages/reserva.js  –  Entrypoint de reserva.html
   Validación de formulario (antes validacion.js), restricciones de fecha/horario,
   croquis en vivo de 12 mesas, envío POST a PostgreSQL y buscador de reservas.
   ============================================================ */

import { onDomReady, qs, qsa, clearChildren, el } from '../core/dom.js';
import {
    STORAGE_KEYS,
    SESSION_KEYS,
    readJson,
    writeJson,
    writeSession
} from '../core/storage.js';
import { INITIAL_TABLES, ZONE_NAMES, OCCASION_NAMES } from '../core/defaults.js';
import { IntipalkaApi } from '../core/api-client.js';
import { initGlobalUi } from '../core/ui-global.js';
import { initReservationLookup } from '../components/reservation-lookup.js';
import { initClientChatWidget } from '../components/chat-widget.js';

function initReservationValidation(form) {
    form.noValidate = true;
    const fields = qsa('input, select, textarea', form);

    function validateRequiredField(field) {
        if (field.id === 'res-date') return;
        field.setCustomValidity('');
        if (field.required && !field.value.trim()) {
            field.setCustomValidity('Completa este campo.');
        }
    }

    fields.forEach(field => {
        field.addEventListener('input', () => validateRequiredField(field));
        field.addEventListener('change', () => validateRequiredField(field));
    });

    return () => fields.forEach(validateRequiredField);
}

function initReservationScheduleConstraints() {
    const resDateInput = document.getElementById('res-date');
    const resTimeSelect = document.getElementById('res-time');
    if (!resDateInput) return () => {};

    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    resDateInput.min = `${yyyy}-${mm}-${dd}`;

    function syncReservationScheduleConstraints() {
        resDateInput.setCustomValidity('');
        const val = resDateInput.value;
        if (!val) return;

        const day = new Date(`${val}T00:00:00`).getDay();
        if (day === 0) {
            resDateInput.setCustomValidity('Los domingos permanecemos cerrados. Selecciona una fecha de lunes a sábado.');
        }

        if (resTimeSelect) {
            [...resTimeSelect.options].forEach(opt => {
                if (!opt.value) return;
                const hourNum = parseInt(opt.value.split(':')[0], 10);
                opt.disabled = (day === 0) || (day === 6 && hourNum >= 13);
            });
            const selectedOpt = resTimeSelect.options[resTimeSelect.selectedIndex];
            if (selectedOpt && selectedOpt.disabled) {
                resTimeSelect.value = '';
            }
        }
    }

    resDateInput.addEventListener('change', syncReservationScheduleConstraints);
    resDateInput.addEventListener('input', syncReservationScheduleConstraints);
    return syncReservationScheduleConstraints;
}

function getLiveTablesForClient() {
    const parsed = readJson(STORAGE_KEYS.TABLES_MAP, null);
    if (Array.isArray(parsed) && parsed.length >= 12) return parsed;
    writeJson(STORAGE_KEYS.TABLES_MAP, INITIAL_TABLES);
    return INITIAL_TABLES;
}

function initReservationTablesAndSubmit(validateFields, syncDateConstraints) {
    const reservationFormEl = qs('.reservation-form');
    if (!reservationFormEl) return;

    const pickerWrap = document.createElement('div');
    pickerWrap.className = 'client-tables-picker-box';
    pickerWrap.innerHTML = `
        <div class="client-tables-picker-head">
            <div>
                <span class="client-tables-picker-title">🪑 Selecciona tu Mesa en el Croquis en Vivo (12 Mesas)</span>
                <small class="client-tables-picker-sub">Haz clic en cualquier mesa libre (verde) para elegir tu ubicación exacta.</small>
            </div>
            <div class="client-tables-legend">
                <span><i class="ct-dot ct-dot--libre"></i> Libre</span>
                <span><i class="ct-dot ct-dot--reservada"></i> Reservada</span>
                <span><i class="ct-dot ct-dot--ocupada"></i> Ocupada</span>
            </div>
        </div>
        <input type="hidden" name="table" id="resSelectedTableInput" value="">
        <div class="client-tables-grid" id="clientTablesPickerGrid"></div>
        <p class="client-table-picked-msg" id="clientTablePickedMsg">Selecciona una mesa disponible del croquis superior.</p>
    `;

    const notesGroup = document.getElementById('res-notes')?.closest('.form-group');
    if (notesGroup) {
        notesGroup.insertAdjacentElement('beforebegin', pickerWrap);
    } else {
        reservationFormEl.appendChild(pickerWrap);
    }

    const gridEl = qs('#clientTablesPickerGrid', pickerWrap);
    const hiddenInp = qs('#resSelectedTableInput', pickerWrap);
    const msgEl = qs('#clientTablePickedMsg', pickerWrap);
    const zoneSelect = document.getElementById('res-zone');

    function renderClientTablesPicker() {
        const tables = getLiveTablesForClient();
        if (!hiddenInp.value) {
            const firstFree = tables.find(t => (t.status || 'Libre') === 'Libre');
            if (firstFree) hiddenInp.value = firstFree.name;
        }

        clearChildren(gridEl);
        tables.forEach(tbl => {
            const status = tbl.status || 'Libre';
            const isFree = status === 'Libre';
            const isSelected = isFree && hiddenInp.value === tbl.name;

            const btn = el('button', {
                type: 'button',
                className: `client-table-tile is-${status.toLowerCase()} ${isSelected ? 'is-selected' : ''}`,
                disabled: !isFree
            },
                el('div', { className: 'ct-tile-top' },
                    el('strong', { textContent: tbl.name || '' }),
                    el('span', { textContent: `${Number(tbl.seats || 4)} pers.` })
                ),
                el('small', { className: 'ct-tile-zone', textContent: tbl.zone || '' }),
                el('span', { className: 'ct-tile-badge', textContent: isSelected ? '✔ Seleccionada' : status })
            );

            if (isFree) {
                btn.addEventListener('click', () => {
                    hiddenInp.value = tbl.name;
                    if (zoneSelect) {
                        const zLow = (tbl.zone || '').toLowerCase();
                        if (zLow.includes('terraza')) zoneSelect.value = 'terraza';
                        else if (zLow.includes('salón') || zLow.includes('salon')) zoneSelect.value = 'salon';
                        else if (zLow.includes('cava')) zoneSelect.value = 'cava';
                    }
                    renderClientTablesPicker();
                });
            }

            gridEl.appendChild(btn);
        });

        const currentSelected = tables.find(t => t.name === hiddenInp.value && (t.status || 'Libre') === 'Libre');
        clearChildren(msgEl);
        if (currentSelected) {
            msgEl.append(
                '✔ Mesa seleccionada: ',
                el('strong', { textContent: `🪑 ${currentSelected.name}` }),
                ` (${currentSelected.zone} · Capacidad ${Number(currentSelected.seats || 4)} personas)`
            );
        } else {
            msgEl.textContent = 'Selecciona una mesa disponible (en color verde) para tu reserva.';
        }
    }

    renderClientTablesPicker();
    window.addEventListener('storage', e => {
        if (e.key === STORAGE_KEYS.TABLES_MAP || e.key === STORAGE_KEYS.DB_SYNC_EVENT) {
            renderClientTablesPicker();
        }
    });

    reservationFormEl.addEventListener('submit', async e => {
        e.preventDefault();
        validateFields();
        syncDateConstraints();

        const statusEl = document.getElementById('resFormStatus');
        const showResError = msg => {
            if (!statusEl) return;
            statusEl.textContent = msg;
            statusEl.style.color = '#c62828';
            statusEl.hidden = false;
        };
        if (statusEl) statusEl.hidden = true;

        if (!reservationFormEl.checkValidity()) {
            reservationFormEl.reportValidity();
            return;
        }

        if (!hiddenInp.value) {
            showResError('Por favor selecciona una mesa libre en el croquis.');
            return;
        }

        const submitBtn = qs('button[type="submit"]', reservationFormEl);
        if (submitBtn) submitBtn.disabled = true;

        const payload = {
            name: document.getElementById('res-name')?.value.trim() || '',
            phone: document.getElementById('res-phone')?.value.trim() || '',
            email: document.getElementById('res-email')?.value.trim() || '',
            date: document.getElementById('res-date')?.value || '',
            time: document.getElementById('res-time')?.value || '12:00',
            guests: document.getElementById('res-guests')?.value || '2',
            zone: document.getElementById('res-zone')?.value || 'terraza',
            tableNumber: hiddenInp.value,
            occasion: document.getElementById('res-occasion')?.value || 'casual',
            notes: document.getElementById('res-notes')?.value.trim() || ''
        };

        let savedResObj = null;
        try {
            savedResObj = await IntipalkaApi.createReservation(payload);
            await IntipalkaApi.syncFromDatabase();
        } catch (err) {
            if (IntipalkaApi.isOnline()) {
                showResError(err.message || 'No se pudo registrar la reservación.');
                if (submitBtn) submitBtn.disabled = false;
                return;
            }
        }

        if (!savedResObj) {
            savedResObj = {
                ...payload,
                code: `#INT-${Math.floor(100000 + Math.random() * 900000)}`,
                zone: ZONE_NAMES[payload.zone] || payload.zone,
                occasion: OCCASION_NAMES[payload.occasion] || payload.occasion,
                status: 'Pendiente'
            };
        }

        writeSession(SESSION_KEYS.LAST_RESERVATION, JSON.stringify(savedResObj));

        const list = readJson(STORAGE_KEYS.RESERVATIONS, []);
        if (Array.isArray(list) && !list.some(r => r.code === savedResObj.code)) {
            list.unshift(savedResObj);
            writeJson(STORAGE_KEYS.RESERVATIONS, list);
        }

        const tablesList = readJson(STORAGE_KEYS.TABLES_MAP, []);
        const tMatch = Array.isArray(tablesList) ? tablesList.find(t => t.name === savedResObj.tableNumber) : null;
        if (tMatch) {
            tMatch.status = 'Reservada';
            tMatch.guest = `${savedResObj.name} (${savedResObj.time})`;
            writeJson(STORAGE_KEYS.TABLES_MAP, tablesList);
        }

        window.location.href = `confirmacion.html?code=${encodeURIComponent(savedResObj.code)}`;
    });
}

onDomReady(() => {
    initGlobalUi();
    const reservationFormEl = qs('.reservation-form');
    const validateFields = reservationFormEl ? initReservationValidation(reservationFormEl) : () => {};
    const syncDateConstraints = initReservationScheduleConstraints();
    initReservationTablesAndSubmit(validateFields, syncDateConstraints);
    initReservationLookup();
    initClientChatWidget();
});
