/* ============================================================
   features/admin/admin-reports-charts.js  –  Gráficos SVG del Admin
   ============================================================ */

import { clearChildren, el, svgFromMarkup } from '../../core/dom.js';
import {
    getOrderTableNumber,
    getOrders,
    getTablesMap,
    getCustomStockMap
} from './admin-shared.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}, ...children) {
    const node = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([k, v]) => {
        if (v !== undefined && v !== null) node.setAttribute(k, String(v));
    });
    children.forEach(c => {
        if (c instanceof Node) node.appendChild(c);
        else if (c !== null && c !== undefined) node.appendChild(document.createTextNode(String(c)));
    });
    return node;
}

const ICONS = {
    bar: '<svg class="admin-svg-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#85182a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
    pie: '<svg class="admin-svg-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#d97706" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/></svg>',
    ops: '<svg class="admin-svg-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#186337" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20v-6M6 20V10M18 20V4"/></svg>'
};

function renderTopDishesBarChart(barCardEl, statsArray, totalRevenue) {
    if (!barCardEl) return;
    const top6 = [...statsArray]
        .sort((a, b) => (b.revenue - a.revenue) || (b.qtySold - a.qtySold))
        .slice(0, 6);
    const maxRev = Math.max(1, ...top6.map(d => d.revenue));

    const colsRow = el('div', {
        className: 'vbar-columns-row',
        style: { display: 'grid', gridTemplateColumns: 'repeat(6,minmax(0,1fr))', gap: '8px', alignItems: 'end', height: '100%' }
    });
    const labelsRow = el('div', {
        className: 'vbar-labels-row',
        style: { display: 'grid', gridTemplateColumns: 'repeat(6,minmax(0,1fr))', gap: '6px', paddingTop: '8px', textAlign: 'center' }
    });

    top6.forEach((d, idx) => {
        const heightPct = Math.max(8, Math.round((d.revenue / maxRev) * 100));
        const sharePct = totalRevenue > 0 ? Math.round((d.revenue / totalRevenue) * 100) : 0;
        const shortName = d.name.length > 18 ? `${d.name.slice(0, 17)}…` : d.name;

        colsRow.appendChild(
            el('div', {
                className: `vbar-col-item ${idx === 0 ? 'is-leader' : ''}`,
                style: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%' },
                title: `${d.name} · ${d.qtySold} uds. · S/ ${d.revenue.toFixed(2)} (${sharePct}% del total)`
            },
                el('span', { className: 'vbar-val-tag', style: { fontSize: '0.66rem', fontWeight: '700', marginBottom: '4px' }, textContent: `S/ ${Math.round(d.revenue)}` }),
                el('div', {
                    className: 'vbar-pillar',
                    style: {
                        height: `${heightPct}%`, width: '100%', maxWidth: '28px', minHeight: '8px', borderRadius: '6px 6px 2px 2px',
                        background: idx === 0
                            ? 'linear-gradient(180deg,#e5b382 0%,#b87b38 45%,#85182a 100%)'
                            : 'linear-gradient(180deg,#a61e34 0%,#6e1222 100%)'
                    }
                })
            )
        );
        labelsRow.appendChild(
            el('div', { className: 'vbar-label-cell' },
                el('span', { className: 'vbar-label-name', title: d.name, textContent: shortName }),
                el('span', { className: 'vbar-label-qty', textContent: `${d.qtySold} uds.` })
            )
        );
    });

    clearChildren(barCardEl);
    barCardEl.append(
        el('div', {},
            el('div', { className: 'admin-report-card-head' },
                el('h3', {}, svgFromMarkup(ICONS.bar), ' Ingresos por Plato (Top 6 Columnas)'),
                el('span', { className: 'report-pill report-pill--high', textContent: 'En Soles (S/)' })
            ),
            el('p', { className: 'chart-subtitle-note', textContent: 'Comparativa vertical de recaudación acumulada por especialidad de la carta.' })
        ),
        el('div', {},
            el('div', {
                className: 'vbar-chart-stage',
                style: { height: '142px', padding: '18px 6px 4px', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', borderBottom: '1.5px solid #dfd2c5' }
            }, colsRow),
            labelsRow
        )
    );
}

function renderCategoryDonutChart(donutCardEl, statsArray) {
    if (!donutCardEl) return;
    const buckets = {
        Entradas: { label: 'Entradas', color: '#d97706', rev: 0, qty: 0 },
        'Platos Fuertes': { label: 'Platos Fuertes', color: '#85182a', rev: 0, qty: 0 },
        'Postres & Maridaje': { label: 'Postres & Maridaje', color: '#186337', rev: 0, qty: 0 }
    };

    statsArray.forEach(item => {
        const cLow = (item.category || '').toLowerCase();
        let key = 'Platos Fuertes';
        if (cLow.includes('entrada')) key = 'Entradas';
        else if (cLow.includes('postre') || cLow.includes('maridaje') || cLow.includes('vino')) key = 'Postres & Maridaje';
        buckets[key].rev += item.revenue;
        buckets[key].qty += item.qtySold;
    });

    const catList = Object.values(buckets);
    const sumRev = Math.max(1, catList.reduce((s, c) => s + c.rev, 0));
    const sumQty = catList.reduce((s, c) => s + c.qty, 0);
    const radius = 48;
    const circ = 2 * Math.PI * radius;
    let offsetAcc = 0;

    const svgNode = svgEl('svg', {
        class: 'donut-svg', width: 128, height: 128, viewBox: '0 0 128 128',
        style: 'transform:rotate(-90deg);', role: 'img', 'aria-label': 'Gráfico de anillo por categorías'
    }, svgEl('circle', { cx: 64, cy: 64, r: radius, fill: 'none', stroke: '#f0e7de', 'stroke-width': 16 }));

    const legendList = el('div', { className: 'donut-legend-list', style: { display: 'flex', flexDirection: 'column', gap: '6px' } });
    catList.forEach(c => {
        const segLen = (c.rev / sumRev) * circ;
        const pct = Math.round((c.rev / sumRev) * 100);
        svgNode.appendChild(
            svgEl('circle', {
                class: 'donut-segment', cx: 64, cy: 64, r: radius, fill: 'none',
                stroke: c.color, 'stroke-width': 16, 'stroke-dasharray': `${segLen} ${circ}`, 'stroke-dashoffset': -offsetAcc
            }, svgEl('title', {}, `${c.label}: S/ ${c.rev.toFixed(2)} (${pct}% · ${c.qty} platos)`))
        );
        offsetAcc += segLen;

        legendList.appendChild(
            el('div', { className: 'donut-legend-item', style: { padding: '6px 10px' } },
                el('div', { className: 'donut-legend-left' },
                    el('span', { className: 'donut-swatch', style: { background: c.color } }),
                    el('div', {},
                        el('span', { className: 'donut-legend-title', style: { fontSize: '0.76rem' }, textContent: c.label }),
                        el('span', { className: 'donut-legend-sub', textContent: `${c.qty} platos` })
                    )
                ),
                el('div', { className: 'donut-legend-right' },
                    el('span', { className: 'donut-legend-pct', style: { fontSize: '0.76rem' }, textContent: `${pct}%` }),
                    el('span', { className: 'donut-legend-amt', textContent: `S/ ${c.rev.toFixed(2)}` })
                )
            )
        );
    });

    clearChildren(donutCardEl);
    donutCardEl.append(
        el('div', {},
            el('div', { className: 'admin-report-card-head' },
                el('h3', {}, svgFromMarkup(ICONS.pie), ' Participación por Categoría'),
                el('span', { className: 'report-pill', textContent: `${sumQty} uds.` })
            ),
            el('p', { className: 'chart-subtitle-note', textContent: 'Proporción de ingresos por familia de la carta.' })
        ),
        el('div', { className: 'donut-chart-layout', style: { display: 'grid', gridTemplateColumns: '128px 1fr', alignItems: 'center', gap: '14px' } },
            el('div', { className: 'donut-svg-wrap', style: { position: 'relative', width: '128px', height: '128px', margin: '0 auto' } },
                svgNode,
                el('div', {
                    className: 'donut-center-label',
                    style: { position: 'absolute', inset: '0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', pointerEvents: 'none' }
                },
                    el('span', { className: 'donut-center-kicker', style: { fontSize: '0.6rem' }, textContent: 'CARTA' }),
                    el('strong', { className: 'donut-center-val', style: { fontSize: '0.88rem' }, textContent: `S/ ${Math.round(catList.reduce((s, c) => s + c.rev, 0))}` })
                )
            ),
            legendList
        )
    );
}

function buildGaugeCard(title, arcColor, trackColor, arcVal, bigText, pills) {
    const semiArc = 157;
    const svgNode = svgEl('svg', { class: 'ops-semi-svg', width: 110, height: 62, viewBox: '0 0 120 70', 'aria-hidden': 'true' },
        svgEl('path', { d: 'M 10 60 A 50 50 0 0 1 110 60', fill: 'none', stroke: trackColor, 'stroke-width': 12, 'stroke-linecap': 'round' }),
        svgEl('path', { d: 'M 10 60 A 50 50 0 0 1 110 60', fill: 'none', stroke: arcColor, 'stroke-width': 12, 'stroke-linecap': 'round', 'stroke-dasharray': `${arcVal} ${semiArc}` })
    );
    return el('div', { className: 'ops-gauge-box', style: { padding: '10px 8px' } },
        el('span', { className: 'ops-gauge-title', style: { fontSize: '0.68rem' }, textContent: title }),
        svgNode,
        el('strong', { className: 'ops-gauge-big', style: { fontSize: '0.92rem' }, textContent: bigText }),
        el('div', { className: 'ops-mini-pills' }, ...pills.map(([cls, txt]) => el('span', { className: `ops-mini-pill ${cls}`, textContent: txt })))
    );
}

export function renderVisualChartsSuite(statsArray, allDishes, totalRevenue) {
    renderTopDishesBarChart(document.getElementById('chartTopDishesBar'), statsArray, totalRevenue);
    renderCategoryDonutChart(document.getElementById('chartCategoryDonut'), statsArray);

    const opsCardEl = document.getElementById('chartOperationsStatus');
    if (!opsCardEl) return;

    const tables = getTablesMap();
    const activeOrders = getOrders().filter(o => !o.cancelled && o.stage < 3);
    let freeT = 0; let resT = 0; let occT = 0;
    tables.forEach(tbl => {
        const hasLiveOrder = activeOrders.some((o, oIdx) => getOrderTableNumber(o, oIdx) === tbl.name);
        const st = hasLiveOrder ? 'Ocupada' : (tbl.status || 'Libre');
        if (st === 'Ocupada') occT++; else if (st === 'Reservada') resT++; else freeT++;
    });

    const busyPct = Math.round(((occT + resT) / Math.max(1, tables.length)) * 100);
    const stockMap = getCustomStockMap();
    let okS = 0; let lowS = 0; let zeroS = 0;
    allDishes.forEach(d => {
        const q = Number(stockMap[d.id] ?? d.defaultStock ?? 0);
        if (q <= 0) zeroS++; else if (q <= 3) lowS++; else okS++;
    });
    const availPct = Math.round(((okS + lowS) / Math.max(1, allDishes.length)) * 100);

    clearChildren(opsCardEl);
    opsCardEl.append(
        el('div', {},
            el('div', { className: 'admin-report-card-head' },
                el('h3', {}, svgFromMarkup(ICONS.ops), ' Capacidad de Mesas y Stock'),
                el('span', { className: 'report-pill', textContent: 'En Vivo' })
            ),
            el('p', { className: 'chart-subtitle-note', textContent: 'Indicadores compactos del croquis y disponibilidad.' })
        ),
        el('div', { className: 'ops-gauges-grid', style: { display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: '10px' } },
            buildGaugeCard('Mesas (12)', '#1d5ca8', 'rgba(29,92,168,0.14)', Math.round((busyPct / 100) * 157), `${busyPct}% Activo`,
                [['ops-mini-pill--ok', `${freeT} Lib.`], ['ops-mini-pill--warn', `${resT} Res.`], ['ops-mini-pill--crit', `${occT} Ocup.`]]),
            buildGaugeCard(`Carta (${allDishes.length})`, '#186337', 'rgba(24,99,55,0.14)', Math.round((availPct / 100) * 157), `${availPct}% Disp.`,
                [['ops-mini-pill--ok', `${okS} OK`], ['ops-mini-pill--warn', `${lowS} Bajo`], ['ops-mini-pill--crit', `${zeroS} Agot.`]])
        )
    );
}
