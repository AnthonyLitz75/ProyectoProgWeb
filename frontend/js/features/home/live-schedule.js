/* ============================================================
   features/home/live-schedule.js  –  Estado del Horario en Vivo
   ============================================================ */

import { qs, qsa, clearChildren, el } from '../../core/dom.js';

export function initLiveScheduleStatus() {
    const scheduleContainer = qs('.contact-schedule-container');
    const scheduleTable = qs('.schedule-table');
    if (!scheduleContainer || !scheduleTable) return;

    const statusBanner = el('div', { className: 'live-schedule-status' });
    statusBanner.setAttribute('aria-live', 'polite');
    scheduleTable.insertAdjacentElement('beforebegin', statusBanner);

    function updateLiveScheduleStatus() {
        const now = new Date();
        const day = now.getDay();
        const decHours = now.getHours() + (now.getMinutes() / 60);

        let isOpen = false;
        let detailText = '';

        if (day >= 1 && day <= 5) {
            if (decHours >= 8 && decHours < 17.5) {
                isOpen = true;
                detailText = 'Atendiendo hoy hasta las 5:30 pm';
            } else if (decHours < 8) {
                detailText = 'Abre hoy a las 8:00 am';
            } else {
                detailText = day === 5 ? 'Abre mañana sábado a las 9:00 am' : 'Abre mañana a las 8:00 am';
            }
        } else if (day === 6) {
            if (decHours >= 9 && decHours < 13) {
                isOpen = true;
                detailText = 'Atendiendo hoy hasta la 1:00 pm';
            } else if (decHours < 9) {
                detailText = 'Abre hoy sábado a las 9:00 am';
            } else {
                detailText = 'Abre el lunes a las 8:00 am';
            }
        } else {
            detailText = 'Descanso dominical • Abre mañana lunes a las 8:00 am';
        }

        const timeStr = now.toLocaleTimeString('es-PE', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        });

        statusBanner.className = `live-schedule-status ${isOpen ? 'is-open' : 'is-closed'}`;
        clearChildren(statusBanner);
        statusBanner.append(
            el('div', { className: 'live-status-top' },
                el('span', { className: 'live-status-pill' },
                    el('span', { className: 'live-pulse-dot', 'aria-hidden': 'true' }),
                    isOpen ? ' ABIERTO AHORA' : ' CERRADO AHORA'
                ),
                el('span', { className: 'live-clock', textContent: `Hora local: ${timeStr}` })
            ),
            el('p', { className: 'live-status-detail', textContent: detailText })
        );

        const rows = qsa('tbody tr', scheduleTable);
        const activeRowIndex = (day >= 1 && day <= 5) ? 0 : (day === 6 ? 1 : 2);

        rows.forEach((row, idx) => {
            const isTodayRow = (idx === activeRowIndex);
            row.classList.toggle('schedule-row--today', isTodayRow);
            const th = qs('th', row);
            if (th && isTodayRow && !qs('.today-badge', th)) {
                th.append(' ', el('span', { className: 'today-badge', textContent: 'HOY' }));
            }
        });
    }

    updateLiveScheduleStatus();
    setInterval(updateLiveScheduleStatus, 30000);
}
