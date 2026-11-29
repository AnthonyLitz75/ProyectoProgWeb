/* ============================================================
   features/admin/admin-reports-kpis.js  –  Meta Diaria y Pagos SVG
   ============================================================ */

import { clearChildren, el, svgFromMarkup } from "../../core/dom.js";
import { STORAGE_KEYS, writeStorage } from "../../core/storage.js";
import { IntipalkaApi } from "../../core/api-client.js";
import { showAdminToast } from "./admin-shared.js";

const SVG_NS = "http://www.w3.org/2000/svg";

function svgEl(tag, attrs = {}, ...children) {
  const node = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (v !== undefined && v !== null) node.setAttribute(k, String(v));
  });
  children.forEach((c) => {
    if (c instanceof Node) node.appendChild(c);
    else if (c !== null && c !== undefined)
      node.appendChild(document.createTextNode(String(c)));
  });
  return node;
}

const GOAL_ICON =
  '<svg class="admin-svg-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#85182a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>';
const CARD_ICON =
  '<svg class="admin-svg-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1d5ca8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>';

export function renderDailyGoalBox(
  dailyGoalBoxEl,
  { totalRevenue, dailyGoal, onGoalUpdated },
) {
  if (!dailyGoalBoxEl) return;
  const goalPct = Math.min(100, Math.round((totalRevenue / dailyGoal) * 100));
  const rawPct = Math.round((totalRevenue / dailyGoal) * 100);
  const remainingGoal = Math.max(0, dailyGoal - totalRevenue);
  const filledArc = Math.round((goalPct / 100) * 157);

  const gaugeSvg = svgEl(
    "svg",
    { viewBox: "0 0 120 72", width: 124, height: 74 },
    svgEl("path", {
      d: "M 10 62 A 50 50 0 0 1 110 62",
      fill: "none",
      stroke: "rgba(133,24,42,0.13)",
      "stroke-width": 12,
      "stroke-linecap": "round",
    }),
    svgEl("path", {
      d: "M 10 62 A 50 50 0 0 1 110 62",
      fill: "none",
      stroke: rawPct >= 100 ? "#186337" : "#85182a",
      "stroke-width": 12,
      "stroke-linecap": "round",
      "stroke-dasharray": `${filledArc} 157`,
    }),
    svgEl(
      "text",
      {
        x: 60,
        y: 56,
        "text-anchor": "middle",
        "font-family": "JetBrains Mono, monospace",
        "font-size": 15,
        "font-weight": 700,
        fill: "currentColor",
      },
      `${rawPct}%`,
    ),
  );

  const statusSpan = el("span", { className: "admin-goal-status-text" });
  if (remainingGoal <= 0) {
    statusSpan.textContent =
      "🎉 ¡Felicidades! Se superó la meta de ventas configurada.";
  } else {
    statusSpan.append(
      "Faltan ",
      el("strong", { textContent: `S/ ${remainingGoal.toFixed(2)}` }),
      " para alcanzar la meta.",
    );
  }

  const goalInp = el("input", {
    type: "number",
    id: "adminDailyGoalInput",
    min: "100",
    step: "50",
    value: String(dailyGoal),
  });
  goalInp.setAttribute("aria-label", "Meta de ventas en soles");
  const saveGoalBtn = el("button", {
    type: "button",
    className: "res-act-btn",
    id: "adminSaveDailyGoalBtn",
    textContent: "Actualizar Meta",
  });

  clearChildren(dailyGoalBoxEl);
  dailyGoalBoxEl.append(
    el(
      "div",
      { className: "admin-report-card-head" },
      el(
        "h3",
        {},
        svgFromMarkup(GOAL_ICON),
        " Meta Diaria de Ventas (Velocímetro)",
      ),
      el("span", {
        className: `report-pill ${rawPct >= 100 ? "report-pill--high" : ""}`,
        textContent: `${rawPct}% alcanzado`,
      }),
    ),
    el(
      "div",
      { className: "goal-gauge-row" },
      el(
        "div",
        { className: "goal-semi-wrap", "aria-hidden": "true" },
        gaugeSvg,
      ),
      el(
        "div",
        { style: { flex: "1" } },
        el(
          "div",
          { className: "admin-goal-metrics" },
          el(
            "div",
            {},
            el("span", {
              className: "admin-goal-sublabel",
              textContent: "Recaudado Actual",
            }),
            el("strong", {
              className: "admin-goal-current",
              textContent: `S/ ${totalRevenue.toFixed(2)}`,
            }),
          ),
          el(
            "div",
            { style: { textAlign: "right" } },
            el("span", {
              className: "admin-goal-sublabel",
              textContent: "Meta Configurada",
            }),
            el("strong", {
              className: "admin-goal-target",
              textContent: `S/ ${dailyGoal.toFixed(2)}`,
            }),
          ),
        ),
        el(
          "div",
          {
            className: "report-bar-track",
            style: { height: "10px", margin: "10px 0 4px" },
          },
          el("div", {
            className: "report-bar-fill report-bar-fill--high",
            style: { width: `${Math.max(5, goalPct)}%` },
          }),
        ),
      ),
    ),
    el(
      "div",
      { className: "admin-goal-footer" },
      statusSpan,
      el("div", { className: "admin-goal-edit-inline" }, goalInp, saveGoalBtn),
    ),
  );

  saveGoalBtn.addEventListener("click", () => {
    const val = Number.parseFloat(goalInp.value);
    if (!Number.isNaN(val) && val >= 100) {
      writeStorage(STORAGE_KEYS.DAILY_SALES_GOAL, String(val));
      IntipalkaApi.updateDailyGoal(val).catch(() => {});
      onGoalUpdated();
      showAdminToast(
        `✔ Nueva meta de ventas configurada: S/ ${val.toFixed(2)}`,
      );
    }
  });
}

export function renderPaymentDistBox(
  paymentDistBoxEl,
  {
    totalOrdersCount,
    cashOrders,
    cardOrders,
    digiOrders,
    cashSum,
    cardSum,
    digiSum,
  },
) {
  if (!paymentDistBoxEl) return;
  const revBase = Math.max(1, cashSum + cardSum + digiSum);
  const cashPct = Math.round((cashSum / revBase) * 100);
  const cardPct = Math.round((cardSum / revBase) * 100);
  const digiPct = Math.max(0, 100 - cashPct - cardPct);
  const r = 40;
  const circ = 2 * Math.PI * r;
  const cashLen = (cashSum / revBase) * circ;
  const cardLen = (cardSum / revBase) * circ;
  const digiLen = (digiSum / revBase) * circ;

  const donutSvg = svgEl(
    "svg",
    {
      viewBox: "0 0 108 108",
      width: 108,
      height: 108,
      style: "transform:rotate(-90deg);",
    },
    svgEl("circle", {
      cx: 54,
      cy: 54,
      r,
      fill: "none",
      stroke: "#f0e7de",
      "stroke-width": 16,
    }),
    svgEl(
      "circle",
      {
        cx: 54,
        cy: 54,
        r,
        fill: "none",
        stroke: "#186337",
        "stroke-width": 16,
        "stroke-dasharray": `${cashLen} ${circ}`,
        "stroke-dashoffset": 0,
      },
      svgEl("title", {}, `Efectivo: S/ ${cashSum.toFixed(2)} (${cashPct}%)`),
    ),
    svgEl(
      "circle",
      {
        cx: 54,
        cy: 54,
        r,
        fill: "none",
        stroke: "#1d5ca8",
        "stroke-width": 16,
        "stroke-dasharray": `${cardLen} ${circ}`,
        "stroke-dashoffset": -cashLen,
      },
      svgEl("title", {}, `Tarjeta: S/ ${cardSum.toFixed(2)} (${cardPct}%)`),
    ),
    svgEl(
      "circle",
      {
        cx: 54,
        cy: 54,
        r,
        fill: "none",
        stroke: "#7e22ce",
        "stroke-width": 16,
        "stroke-dasharray": `${digiLen} ${circ}`,
        "stroke-dashoffset": -(cashLen + cardLen),
      },
      svgEl("title", {}, `Yape / Plin: S/ ${digiSum.toFixed(2)} (${digiPct}%)`),
    ),
  );

  const makePayRow = (dotCls, label, pct, sum) =>
    el(
      "div",
      { className: "pay-dist-row" },
      el(
        "span",
        { className: "pay-dist-label" },
        el("i", { className: `pay-dot ${dotCls}` }),
        ` ${label}`,
      ),
      el(
        "span",
        { className: "pay-dist-val" },
        el("strong", { textContent: `${pct}%` }),
        ` · S/ ${sum.toFixed(2)}`,
      ),
    );

  clearChildren(paymentDistBoxEl);
  paymentDistBoxEl.append(
    el(
      "div",
      { className: "admin-report-card-head" },
      el("h3", {}, svgFromMarkup(CARD_ICON), " Gráfico de Métodos de Pago"),
      el("span", {
        className: "report-pill",
        textContent: `${totalOrdersCount} órdenes`,
      }),
    ),
    el(
      "div",
      { className: "pay-donut-inline" },
      el(
        "div",
        {
          style: {
            position: "relative",
            width: "108px",
            height: "108px",
            margin: "0 auto",
          },
        },
        donutSvg,
        el(
          "div",
          { className: "donut-center-label", style: { padding: "8px" } },
          el("span", {
            className: "donut-center-kicker",
            style: { fontSize: "0.56rem" },
            textContent: "PAGOS",
          }),
          el("strong", {
            className: "donut-center-val",
            style: { fontSize: "0.78rem" },
            textContent: "100%",
          }),
        ),
      ),
      el(
        "div",
        { className: "pay-dist-rows" },
        makePayRow(
          "pay-dot--cash",
          `Efectivo (${cashOrders.length})`,
          cashPct,
          cashSum,
        ),
        makePayRow(
          "pay-dot--card",
          `Tarjeta (${cardOrders.length})`,
          cardPct,
          cardSum,
        ),
        makePayRow(
          "pay-dot--digi",
          `Yape/Plin (${digiOrders.length})`,
          digiPct,
          digiSum,
        ),
      ),
    ),
  );
}
