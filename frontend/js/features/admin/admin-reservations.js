/* ============================================================
   features/admin/admin-reservations.js  –  Croquis 12 Mesas y Reservas
   Gestiona el mapa interactivo de 12 mesas y la tabla de reservaciones.
   ============================================================ */

import { qs, qsa, clearChildren, el, svgFromMarkup } from "../../core/dom.js";
import { IntipalkaApi } from "../../core/api-client.js";
import {
  ADMIN_SVGS,
  showAdminToast,
  getOrderTableNumber,
  getOrders,
  getTablesMap,
  saveTablesMap,
  getReservations,
  saveReservations,
} from "./admin-shared.js";

const TABLE_CYCLE_MAP = {
  Libre: "Reservada",
  Reservada: "Ocupada",
  Ocupada: "Libre",
};

function resolveReservationTable(res, idx) {
  if (res.tableNumber) return res.tableNumber;
  const zoneLow = (res.zone || "").toLowerCase();
  if (zoneLow.includes("cava")) return "Mesa 09";
  if (zoneLow.includes("terraza")) return "Mesa 03";
  return `Mesa 0${(idx % 6) + 2}`;
}

/**
 * Inicializa el mapa de 12 mesas en vivo y la tabla de reservaciones.
 */
export function initReservationsModule({ onRenderAll }) {
  const resTbody = document.getElementById("adminReservationsTableBody");

  function renderTablesFloorMap() {
    const floorEl = document.getElementById("adminTablesFloorMap");
    if (!floorEl) return;
    while (floorEl.firstChild) floorEl.removeChild(floorEl.firstChild);

    const tables = getTablesMap();
    const activeOrders = getOrders().filter((o) => !o.cancelled && o.stage < 3);

    tables.forEach((tbl) => {
      const matchingOrder = activeOrders.find(
        (o, oIdx) => getOrderTableNumber(o, oIdx) === tbl.name,
      );
      const effectiveStatus = matchingOrder ? "Ocupada" : tbl.status || "Libre";
      const stKey = effectiveStatus.toLowerCase();

      let guestText = "Sin cliente asignado";
      if (matchingOrder) {
        guestText = `👤 ${matchingOrder.clientName} (${matchingOrder.code})`;
      } else if (
        effectiveStatus !== "Libre" &&
        tbl.guest &&
        tbl.guest !== "Disponible"
      ) {
        guestText = `👤 ${tbl.guest}`;
      }

      const btn = el(
        "button",
        {
          type: "button",
          className: `table-floor-item table-floor--${stKey}`,
          title: "Haz clic para cambiar el estado de la mesa",
        },
        el(
          "div",
          { className: "table-floor-top" },
          el("strong", {
            className: "table-floor-name",
            textContent: tbl.name || "",
          }),
          el("span", {
            className: "table-floor-seats",
            textContent: `${Number(tbl.seats || 4)} pers.`,
          }),
        ),
        el("span", {
          className: "table-floor-zone",
          textContent: tbl.zone || "",
        }),
        el("span", { className: "table-floor-guest", textContent: guestText }),
        el(
          "div",
          { className: "table-floor-bottom" },
          el("span", {
            className: "table-floor-badge",
            textContent: effectiveStatus,
          }),
        ),
      );

      btn.addEventListener("click", () => {
        const list = getTablesMap();
        const target = list.find((t) => t.name === tbl.name);
        if (!target) return;
        const nextStatus = TABLE_CYCLE_MAP[target.status] || "Libre";
        target.status = nextStatus;
        if (nextStatus === "Libre") target.guest = "Disponible";
        saveTablesMap(list);
        IntipalkaApi.updateTableStatus(
          tbl.name,
          nextStatus,
          target.guest,
        ).catch((err) => {
          showAdminToast(
            err?.message || `Error al actualizar estado de ${tbl.name}`,
          );
          void IntipalkaApi.syncFromDatabase();
        });
        renderTablesFloorMap();
        showAdminToast(
          `${tbl.name} (${tbl.zone}) cambiada a estado: ${nextStatus}`,
        );
      });

      floorEl.appendChild(btn);
    });
  }

  function renderReservationsSection(resList) {
    renderTablesFloorMap();
    if (!resTbody) return;
    clearChildren(resTbody);

    resList.forEach((res, idx) => {
      const assignedTable = resolveReservationTable(res, idx);
      const st = res.status || "Confirmada";
      const stSlug = st.toLowerCase().replace(/\s+/g, "-");
      const deleteBtn = el(
        "button",
        {
          type: "button",
          className: "res-act-btn res-act-cancel",
          dataset: { action: "delete-res" },
          title: "Liberar mesa y eliminar registro",
        },
        svgFromMarkup(ADMIN_SVGS.trash),
        " Liberar",
      );

      const tr = el(
        "tr",
        {},
        el(
          "td",
          {},
          el("span", {
            className: "admin-order-code",
            textContent: res.code || "",
          }),
        ),
        el(
          "td",
          {},
          el("strong", { textContent: res.name || "" }),
          el(
            "div",
            { style: { marginTop: "4px" } },
            el("span", {
              className: "admin-table-num-badge",
              textContent: `🪑 ${assignedTable}`,
            }),
          ),
        ),
        el("td", { textContent: `${res.date || ""} · ${res.time || ""} hrs` }),
        el("td", { textContent: `${res.guests || ""} pers.` }),
        el(
          "td",
          {},
          el("div", { textContent: res.zone || "" }),
          el("small", {
            className: "admin-muted-sub",
            textContent: res.occasion || "",
          }),
        ),
        el(
          "td",
          {},
          el("span", {
            className: `admin-res-status status-${stSlug}`,
            textContent: st,
          }),
        ),
        el(
          "td",
          {},
          el(
            "div",
            { className: "admin-res-actions" },
            el("button", {
              type: "button",
              className: "res-act-btn",
              dataset: { status: "Confirmada" },
              textContent: "Confirmar",
            }),
            el("button", {
              type: "button",
              className: "res-act-btn",
              dataset: { status: "En Mesa" },
              textContent: "En Mesa",
            }),
            el("button", {
              type: "button",
              className: "res-act-btn",
              dataset: { status: "Cancelada" },
              textContent: "Cancelada",
            }),
            deleteBtn,
          ),
        ),
      );

      qsa(".res-act-btn[data-status]", tr).forEach((btn) => {
        btn.addEventListener("click", () => {
          const list = getReservations();
          const target = list.find((r) => r.code === res.code);
          if (!target) return;
          target.status = btn.dataset.status;
          saveReservations(list);
          IntipalkaApi.updateReservationStatus(res.code, btn.dataset.status)
            .then(() => IntipalkaApi.syncFromDatabase())
            .catch((err) => {
              showAdminToast(
                err?.message || `Error al actualizar reserva ${res.code}`,
              );
              void IntipalkaApi.syncFromDatabase();
            });
          onRenderAll();
          showAdminToast(
            `Reserva ${res.code} marcada como: ${btn.dataset.status}`,
          );
        });
      });

      qs('[data-action="delete-res"]', tr)?.addEventListener("click", () => {
        if (tr.parentNode === resTbody) resTbody.removeChild(tr);
        saveReservations(getReservations().filter((r) => r.code !== res.code));
        IntipalkaApi.deleteReservation(res.code)
          .then(() => IntipalkaApi.syncFromDatabase())
          .catch((err) => {
            showAdminToast(
              err?.message || `Error al eliminar reserva ${res.code}`,
            );
            void IntipalkaApi.syncFromDatabase();
          });
        onRenderAll();
        showAdminToast(`Mesa liberada · Reserva ${res.code} eliminada`);
      });

      resTbody.appendChild(tr);
    });
  }

  return { renderTablesFloorMap, renderReservationsSection };
}
