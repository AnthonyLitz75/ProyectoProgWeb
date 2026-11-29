/* ============================================================
   features/admin/admin-reports.js  –  Reportes y Estadísticas
   ============================================================ */

import { clearChildren, el } from "../../core/dom.js";
import { STORAGE_KEYS, readStorage } from "../../core/storage.js";
import { slugifyDishName, getOrderTableNumber } from "./admin-shared.js";
import { renderVisualChartsSuite } from "./admin-reports-charts.js";
import {
  renderDailyGoalBox,
  renderPaymentDistBox,
} from "./admin-reports-kpis.js";
import {
  getPaymentPriority,
  getPaymentBadgeClass,
  buildCombinedOrders,
  bindReportExportActions,
} from "./admin-reports-export.js";

function renderHighlightsCards(
  reportHighlightsEl,
  { topDish, leastDish, totalRevenue, totalUnitsSold, avgTicket },
) {
  if (!reportHighlightsEl) return;
  clearChildren(reportHighlightsEl);

  reportHighlightsEl.append(
    el(
      "article",
      { className: "report-highlight-card report-highlight--top" },
      el("span", {
        className: "report-highlight-tag",
        textContent: "PLATO MÁS PEDIDO (TOP #1)",
      }),
      el("strong", {
        className: "report-highlight-title",
        textContent: topDish.name,
      }),
      el(
        "div",
        { className: "report-highlight-metrics" },
        el(
          "span",
          {},
          el("strong", { textContent: String(topDish.qtySold) }),
          " platos vendidos",
        ),
        el("span", { textContent: "·" }),
        el(
          "span",
          {},
          el("strong", { textContent: `S/ ${topDish.revenue.toFixed(2)}` }),
          " recaudados",
        ),
      ),
    ),
    el(
      "article",
      { className: "report-highlight-card report-highlight--low" },
      el("span", {
        className: "report-highlight-tag",
        textContent: "PLATO MENOS PEDIDO",
      }),
      el("strong", {
        className: "report-highlight-title",
        textContent: leastDish.name,
      }),
      el(
        "div",
        { className: "report-highlight-metrics" },
        el(
          "span",
          {},
          el("strong", { textContent: String(leastDish.qtySold) }),
          " pedidos registrados",
        ),
        el("span", { textContent: "·" }),
        el("span", { textContent: "Sugerido para promoción" }),
      ),
    ),
    el(
      "article",
      { className: "report-highlight-card report-highlight--avg" },
      el("span", {
        className: "report-highlight-tag",
        textContent: "BALANCE HISTÓRICO TOTAL",
      }),
      el("strong", {
        className: "report-highlight-title",
        textContent: `S/ ${totalRevenue.toFixed(2)}`,
      }),
      el(
        "div",
        { className: "report-highlight-metrics" },
        el(
          "span",
          {},
          el("strong", { textContent: String(totalUnitsSold) }),
          " platos servidos",
        ),
        el("span", { textContent: "·" }),
        el(
          "span",
          {},
          "Ticket prom.: ",
          el("strong", { textContent: `S/ ${avgTicket.toFixed(2)}` }),
        ),
      ),
    ),
  );
}

function renderRankingList(container, list, maxQty, isLow) {
  clearChildren(container);
  list.slice(0, 6).forEach((d, index) => {
    const pct = Math.min(100, Math.round((d.qtySold / maxQty) * 100));
    const barWidth = isLow
      ? d.qtySold === 0
        ? 4
        : Math.max(10, pct)
      : Math.max(8, pct);
    container.appendChild(
      el(
        "div",
        { className: "report-rank-item" },
        el(
          "div",
          { className: "report-rank-top" },
          el(
            "div",
            { className: "report-rank-name-wrap" },
            el("span", {
              className: `report-rank-num ${isLow ? "report-rank-num--low" : ""}`,
              textContent: `#${index + 1}`,
            }),
            el(
              "div",
              {},
              el("strong", {
                className: "report-rank-name",
                textContent: d.name,
              }),
              " ",
              el("span", {
                className: "admin-cat-pill",
                textContent: d.category,
              }),
            ),
          ),
          el(
            "div",
            { className: "report-rank-stats" },
            el("strong", {
              className: `report-rank-qty ${isLow ? "report-rank-qty--low" : ""}`,
              textContent: `${d.qtySold} uds.`,
            }),
            el("span", {
              className: "report-rank-rev",
              textContent:
                isLow && d.qtySold === 0
                  ? "Sin pedidos hoy"
                  : `S/ ${d.revenue.toFixed(2)}`,
            }),
          ),
        ),
        el(
          "div",
          { className: "report-bar-track" },
          el("div", {
            className: `report-bar-fill ${isLow ? "report-bar-fill--low" : "report-bar-fill--high"}`,
            style: { width: `${barWidth}%` },
          }),
        ),
      ),
    );
  });
}

function renderHistoryRows(tbody, visibleOrders) {
  clearChildren(tbody);
  visibleOrders.forEach((order, hIdx) => {
    const isPaid = Boolean(order.paid || order.stage >= 3);
    const itemsSummary = (order.items || [])
      .map((i) => `${i.qty}x ${i.name}`)
      .join(", ");
    const badgeClass = getPaymentBadgeClass(order.paymentMethod);
    const tableNum = getOrderTableNumber(order, hIdx);

    tbody.appendChild(
      el(
        "tr",
        {},
        el(
          "td",
          {},
          el("span", {
            className: "admin-order-code",
            textContent: order.code || "",
          }),
        ),
        el(
          "td",
          {},
          el("strong", { textContent: order.clientName || "" }),
          el("span", {
            className: "admin-table-num-badge",
            style: { marginLeft: "6px" },
            textContent: `🪑 ${tableNum}`,
          }),
        ),
        el("td", { textContent: order.createdAt || "Hoy" }),
        el("td", {
          style: { maxWidth: "280px", fontSize: "0.8rem", color: "#5c4b4d" },
          textContent: itemsSummary,
        }),
        el(
          "td",
          {},
          el("span", {
            className: `admin-payment-tag ${badgeClass}`,
            textContent: order.paymentMethod || "",
          }),
        ),
        el(
          "td",
          {},
          el("span", {
            className: `admin-status-badge ${isPaid ? "is-available" : "is-soldout"}`,
            textContent: isPaid ? "✔ Pagado" : "⏳ Pendiente",
          }),
        ),
        el(
          "td",
          {},
          el("strong", {
            className: "admin-order-total",
            textContent: `S/ ${Number(order.total || 0).toFixed(2)}`,
          }),
        ),
      ),
    );
  });
}

export function initReportsModule() {
  const reportHighlightsEl = document.getElementById("adminReportHighlights");
  const mostOrderedListEl = document.getElementById("adminMostOrderedList");
  const leastOrderedListEl = document.getElementById("adminLeastOrderedList");
  const reportHistoryTbody = document.getElementById("adminReportHistoryTbody");
  const reportTotalCountEl = document.getElementById("reportTotalOrdersCount");
  const navBadgeReports = document.getElementById("navBadgeReports");

  bindReportExportActions(
    document.getElementById("adminPrintReportBtn"),
    document.getElementById("adminExportCsvBtn"),
  );

  function renderReportsSection(liveOrders, allDishes) {
    if (!mostOrderedListEl || !leastOrderedListEl || !reportHistoryTbody)
      return;

    const combinedOrders = buildCombinedOrders(liveOrders);
    if (navBadgeReports) navBadgeReports.textContent = combinedOrders.length;
    if (reportTotalCountEl)
      reportTotalCountEl.textContent = `${combinedOrders.length} órdenes registradas`;

    const statsMap = {};
    allDishes.forEach((d) => {
      statsMap[d.id] = {
        id: d.id,
        name: d.name,
        category: d.category,
        price: Number(d.price),
        qtySold: 0,
        revenue: 0,
      };
    });

    combinedOrders.forEach((order) => {
      if (order.cancelled || order.stage === -1) return;
      (order.items || []).forEach((it) => {
        const rawName = (it.name || "").replace("Intipalka", "").trim();
        const slug = slugifyDishName(it.name || "");
        const altSlug = slugifyDishName(rawName);
        const key = statsMap[slug] ? slug : statsMap[altSlug] ? altSlug : slug;

        if (!statsMap[key]) {
          statsMap[key] = {
            id: key,
            name: it.name,
            category: "Carta General",
            price: Number(it.price || 0),
            qtySold: 0,
            revenue: 0,
          };
        }
        const q = Number(it.qty || 1);
        const p = Number(it.price || statsMap[key].price || 0);
        statsMap[key].qtySold += q;
        statsMap[key].revenue += q * p;
      });
    });

    const statsArray = Object.values(statsMap);
    const sortedDesc = [...statsArray].sort(
      (a, b) => b.qtySold - a.qtySold || b.revenue - a.revenue,
    );
    const sortedAsc = [...statsArray].sort(
      (a, b) => a.qtySold - b.qtySold || a.price - b.price,
    );

    const topDish = sortedDesc[0] || { name: "—", qtySold: 0, revenue: 0 };
    const leastDish = sortedAsc[0] || { name: "—", qtySold: 0, revenue: 0 };
    const totalUnitsSold = statsArray.reduce((s, d) => s + d.qtySold, 0);
    const totalRevenue = combinedOrders.reduce(
      (s, o) => s + Number(o.total || 0),
      0,
    );
    const avgTicket =
      combinedOrders.length > 0 ? totalRevenue / combinedOrders.length : 0;
    const maxQty = Math.max(1, topDish.qtySold);

    renderHighlightsCards(reportHighlightsEl, {
      topDish,
      leastDish,
      totalRevenue,
      totalUnitsSold,
      avgTicket,
    });
    renderRankingList(mostOrderedListEl, sortedDesc, maxQty, false);
    renderRankingList(leastOrderedListEl, sortedAsc, maxQty, true);

    const sortedHistoryOrders = [...combinedOrders].sort(
      (a, b) =>
        getPaymentPriority(a.paymentMethod) -
        getPaymentPriority(b.paymentMethod),
    );
    const paymentFilterBar = document.getElementById("reportPaymentFilterBar");
    const activePayFilter = paymentFilterBar?.dataset.activeFilter || "all";

    const cashOrders = sortedHistoryOrders.filter(
      (o) => getPaymentPriority(o.paymentMethod) === 1,
    );
    const cardOrders = sortedHistoryOrders.filter(
      (o) => getPaymentPriority(o.paymentMethod) === 2,
    );
    const digiOrders = sortedHistoryOrders.filter(
      (o) => getPaymentPriority(o.paymentMethod) === 3,
    );
    const cashSum = cashOrders.reduce((s, o) => s + Number(o.total || 0), 0);
    const cardSum = cardOrders.reduce((s, o) => s + Number(o.total || 0), 0);
    const digiSum = digiOrders.reduce((s, o) => s + Number(o.total || 0), 0);

    if (paymentFilterBar) {
      clearChildren(paymentFilterBar);
      const pills = [
        ["all", "report-pay-pill", `Todos (${sortedHistoryOrders.length})`],
        [
          "1",
          "report-pay-pill report-pay-pill--efectivo",
          `1. Efectivo (${cashOrders.length} · S/ ${cashSum.toFixed(2)})`,
        ],
        [
          "2",
          "report-pay-pill report-pay-pill--tarjeta",
          `2. Tarjeta (${cardOrders.length} · S/ ${cardSum.toFixed(2)})`,
        ],
        [
          "3",
          "report-pay-pill report-pay-pill--digital",
          `3. Pago Digital Yape / Plin (${digiOrders.length} · S/ ${digiSum.toFixed(2)})`,
        ],
      ];
      pills.forEach(([filterKey, baseCls, txt]) => {
        const btn = el("button", {
          type: "button",
          className: `${baseCls} ${activePayFilter === filterKey ? "is-active" : ""}`,
          dataset: { payFilter: filterKey },
          textContent: txt,
        });
        btn.addEventListener("click", () => {
          paymentFilterBar.dataset.activeFilter = filterKey;
          renderReportsSection(liveOrders, allDishes);
        });
        paymentFilterBar.appendChild(btn);
      });
    }

    const gRaw = readStorage(STORAGE_KEYS.DAILY_SALES_GOAL);
    const dailyGoal =
      gRaw &&
      !Number.isNaN(Number.parseFloat(gRaw)) &&
      Number.parseFloat(gRaw) > 0
        ? Number.parseFloat(gRaw)
        : 1500;
    renderDailyGoalBox(document.getElementById("adminDailyGoalBox"), {
      totalRevenue,
      dailyGoal,
      onGoalUpdated: () => renderReportsSection(liveOrders, allDishes),
    });
    renderPaymentDistBox(document.getElementById("adminPaymentDistBox"), {
      totalOrdersCount: sortedHistoryOrders.length,
      cashOrders,
      cardOrders,
      digiOrders,
      cashSum,
      cardSum,
      digiSum,
    });
    renderVisualChartsSuite(statsArray, allDishes, totalRevenue);

    const visibleHistory =
      activePayFilter === "all"
        ? sortedHistoryOrders
        : sortedHistoryOrders.filter(
            (o) =>
              String(getPaymentPriority(o.paymentMethod)) === activePayFilter,
          );
    renderHistoryRows(reportHistoryTbody, visibleHistory);
  }

  return { renderReportsSection };
}
