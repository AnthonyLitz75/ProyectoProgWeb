package pe.intipalka.web.service;

import org.springframework.stereotype.Service;
import pe.intipalka.web.dto.MesaResponse;
import pe.intipalka.web.dto.PedidoResponse;
import pe.intipalka.web.dto.SyncSnapshotDto;
import pe.intipalka.web.shared.OpenXmlWorkbookBuilder;
import pe.intipalka.web.shared.OpenXmlWorkbookBuilder.SheetBuilder;

import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * CAPA DE SERVICIO: Genera libros Excel (.xlsx) en memoria con 3 hojas para descarga HTTP.
 */
@Service
public class ReporteExcelService {

    private static final BigDecimal DIVISOR_IGV = new BigDecimal("1.18");
    private static final DateTimeFormatter FECHA_EMISION_FMT =
            DateTimeFormatter.ofPattern("dd/MM/yyyy hh:mm a", Locale.of("es", "PE"));

    private final AtencionClienteService atencionClienteService;

    public ReporteExcelService(AtencionClienteService atencionClienteService) {
        this.atencionClienteService = atencionClienteService;
    }

    @SuppressWarnings("unchecked")
    public byte[] construirLibroExcelBytes() throws IOException {
        SyncSnapshotDto snapshot = atencionClienteService.obtenerSnapshotCompleto();
        Map<String, Object> metricas = atencionClienteService.obtenerRankingYMetricas();
        List<Map<String, Object>> ranking = (List<Map<String, Object>>) metricas.getOrDefault("ranking", List.of());

        List<PedidoResponse> todosPedidos = consolidarPedidos(snapshot);
        String fechaEmision = LocalDateTime.now().format(FECHA_EMISION_FMT);

        return OpenXmlWorkbookBuilder.buildWorkbookZip(
                construirHojaResumenKpis(snapshot, todosPedidos, fechaEmision),
                construirHojaRankingPlatos(ranking, fechaEmision),
                construirHojaHistorialPedidos(todosPedidos, fechaEmision)
        );
    }

    private List<PedidoResponse> consolidarPedidos(SyncSnapshotDto snapshot) {
        List<PedidoResponse> todosPedidos = new ArrayList<>();
        if (snapshot.liveOrders() != null) {
            todosPedidos.addAll(snapshot.liveOrders());
        }
        if (snapshot.historicalOrders() != null) {
            for (PedidoResponse hp : snapshot.historicalOrders()) {
                boolean existe = todosPedidos.stream().anyMatch(o -> o.code().equalsIgnoreCase(hp.code()));
                if (!existe) {
                    todosPedidos.add(hp);
                }
            }
        }
        todosPedidos.sort(Comparator.comparingInt(p -> prioridadMetodoPago(p.paymentMethod())));
        return todosPedidos;
    }

    private String construirHojaResumenKpis(SyncSnapshotDto snap, List<PedidoResponse> todosPedidos, String fechaEmision) {
        SheetBuilder sb = new SheetBuilder(new double[]{36, 22, 22, 22, 28});
        List<PedidoResponse> pedidosValidos = todosPedidos.stream().filter(p -> !p.cancelled()).toList();
        BigDecimal totalVentas = sumarTotalesPedidos(pedidosValidos);

        agregarEncabezadoResumen(sb, fechaEmision);
        agregarBloqueKpis(sb, snap, pedidosValidos, totalVentas);
        agregarBloqueMetodosPago(sb, pedidosValidos, totalVentas);
        agregarBloqueMesas(sb, snap.tables());
        return sb.buildXml();
    }

    private BigDecimal sumarTotalesPedidos(List<PedidoResponse> pedidos) {
        return pedidos.stream()
                .map(p -> p.total() != null ? p.total() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private void agregarEncabezadoResumen(SheetBuilder sb, String fechaEmision) {
        sb.addRow()
          .text("EL INTIPALKA - REPORTE EJECUTIVO DE ESTADÍSTICAS Y KPIs (POSTGRESQL 19)", 1)
          .text("", 1).text("", 1).text("", 1).text("", 1);
        sb.addRow()
          .text("RUC: 20512345678 | Valle de Ica, Perú", 7)
          .text("Emisión:", 7)
          .text(fechaEmision, 3)
          .text("Base de Datos:", 7)
          .text("intipalka_db (En Vivo)", 3);
        sb.addEmptyRow();
    }

    private void agregarBloqueKpis(
            SheetBuilder sb,
            SyncSnapshotDto snap,
            List<PedidoResponse> pedidosValidos,
            BigDecimal totalVentas
    ) {
        sb.addRow()
          .text("INDICADOR CLAVE DE GESTIÓN (KPI)", 2)
          .text("VALOR ACTUAL", 2)
          .text("DETALLE OPERATIVO", 2);

        BigDecimal metaDiaria = snap.dailySalesGoal() != null ? snap.dailySalesGoal() : new BigDecimal("1500.00");
        BigDecimal pctMeta = calcularPorcentaje(totalVentas, metaDiaria);
        long pedidosEnCurso = contarPedidosEnCurso(snap.liveOrders());
        long platosDisp = contarPlatosPorDisponibilidad(snap.dishes(), true);
        long platosAgot = contarPlatosPorDisponibilidad(snap.dishes(), false);
        int totalReservas = snap.reservations() != null ? snap.reservations().size() : 0;

        sb.addRow().text("Recaudación Total Consolidada (S/)", 3).currency(totalVentas, 4).text(pedidosValidos.size() + " órdenes procesadas", 3);
        sb.addRow().text("Meta Diaria de Ventas Configurada (S/)", 3).currency(metaDiaria, 4).text("Avance actual: " + pctMeta + "%", 3);
        sb.addRow().text("Pedidos Activos en Cocina / Salón", 3).integer(pedidosEnCurso, 5).text("Seguimiento en tiempo real", 3);
        sb.addRow().text("Platos Disponibles en Carta", 3).integer(platosDisp, 5).text("Con stock habilitado", 3);
        sb.addRow().text("Platos Agotados en Carta", 3).integer(platosAgot, 5).text("Stock en 0 unidades", 3);
        sb.addRow().text("Reservaciones de Mesas Registradas", 3).integer(totalReservas, 5).text(" Terraza / Salón / Cava", 3);
        sb.addEmptyRow();
    }

    private void agregarBloqueMetodosPago(SheetBuilder sb, List<PedidoResponse> pedidosValidos, BigDecimal totalVentas) {
        sb.addRow()
          .text("DISTRIBUCIÓN POR MÉTODO DE PAGO", 2)
          .text("N.° ÓRDENES", 2)
          .text("RECAUDACIÓN (S/)", 2)
          .text("PARTICIPACIÓN (%)", 2);

        agregarFilaMetodoPago(sb, "1. Efectivo", 1, pedidosValidos, totalVentas);
        agregarFilaMetodoPago(sb, "2. Tarjeta (Visa / Mastercard)", 2, pedidosValidos, totalVentas);
        agregarFilaMetodoPago(sb, "3. Pago Digital (Yape / Plin)", 3, pedidosValidos, totalVentas);

        sb.addRow()
          .text("TOTAL CONSOLIDADO", 7)
          .integer(pedidosValidos.size(), 7)
          .currency(totalVentas, 6)
          .text("100.0%", 7);
        sb.addEmptyRow();
    }

    private void agregarBloqueMesas(SheetBuilder sb, List<MesaResponse> tables) {
        sb.addRow()
          .text("MESA DEL CROQUIS", 2)
          .text("AMBIENTE / ZONA", 2)
          .text("CAPACIDAD", 2)
          .text("ESTADO ACTUAL", 2)
          .text("CLIENTE ASIGNADO", 2);

        if (tables == null) {
            return;
        }
        for (MesaResponse m : tables) {
            sb.addRow()
              .text(m.name(), 3)
              .text(m.zone(), 3)
              .integer(m.seats() != null ? m.seats() : 4, 5)
              .text(m.status(), 3)
              .text(m.guest(), 3);
        }
    }

    private void agregarFilaMetodoPago(
            SheetBuilder sb,
            String etiqueta,
            int prioridad,
            List<PedidoResponse> pedidos,
            BigDecimal baseTotal
    ) {
        List<PedidoResponse> filtrados = pedidos.stream()
                .filter(p -> !p.cancelled() && prioridadMetodoPago(p.paymentMethod()) == prioridad)
                .toList();
        BigDecimal suma = sumarTotalesPedidos(filtrados);
        BigDecimal pct = calcularPorcentaje(suma, baseTotal);

        sb.addRow()
          .text(etiqueta, 3)
          .integer(filtrados.size(), 5)
          .currency(suma, 4)
          .text(pct + "%", 3);
    }

    private String construirHojaRankingPlatos(List<Map<String, Object>> ranking, String fechaEmision) {
        SheetBuilder sb = new SheetBuilder(new double[]{10, 36, 24, 16, 15, 18, 20, 18});
        sb.addRow()
          .text("RANKING ESTADÍSTICO DE DEMANDA DE PLATOS - EL INTIPALKA (" + fechaEmision + ")", 1)
          .text("", 1).text("", 1).text("", 1).text("", 1).text("", 1).text("", 1).text("", 1);
        sb.addEmptyRow();
        sb.addRow()
          .text("PUESTO", 2).text("PLATO DE LA CARTA", 2).text("CATEGORÍA", 2).text("PRECIO (S/)", 2)
          .text("STOCK ACTUAL", 2).text("UDS. VENDIDAS", 2).text("RECAUDACIÓN (S/)", 2).text("DISPONIBILIDAD", 2);

        long totalUnidades = 0;
        BigDecimal totalRecaudado = BigDecimal.ZERO;
        int pos = 1;
        for (Map<String, Object> row : ranking) {
            long stock = aLong(row.get("stock_actual"));
            long vendidos = aLong(row.get("unidades_vendidas"));
            BigDecimal recaudado = aBigDecimal(row.get("recaudacion_total"));
            totalUnidades += vendidos;
            totalRecaudado = totalRecaudado.add(recaudado);

            sb.addRow()
              .text("#" + pos++, 3)
              .text(String.valueOf(row.getOrDefault("nombre", "")), 3)
              .text(String.valueOf(row.getOrDefault("categoria", "")), 3)
              .currency(aBigDecimal(row.get("precio")), 4)
              .integer(stock, 5)
              .integer(vendidos, 5)
              .currency(recaudado, 4)
              .text(stock > 0 ? "Disponible" : "Agotado", 3);
        }

        sb.addRow()
          .text("", 7).text("TOTAL GENERAL DE CARTA", 7).text("", 7).text("", 7).text("", 7)
          .integer(totalUnidades, 7).currency(totalRecaudado, 6).text("", 7);
        return sb.buildXml();
    }

    private String construirHojaHistorialPedidos(List<PedidoResponse> pedidos, String fechaEmision) {
        SheetBuilder sb = new SheetBuilder(new double[]{15, 26, 13, 20, 48, 28, 16, 16, 15, 18});
        agregarEncabezadoHistorial(sb, fechaEmision);

        BigDecimal[] acumulados = {BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO};
        for (PedidoResponse p : pedidos) {
            if (!p.cancelled()) {
                agregarFilaPedidoHistorial(sb, p, acumulados);
            }
        }

        sb.addRow()
          .text("", 7).text("TOTAL FACTURADO", 7).text("", 7).text("", 7).text("", 7).text("", 7).text("", 7)
          .currency(acumulados[0], 6)
          .currency(acumulados[1], 6)
          .currency(acumulados[2], 6);
        return sb.buildXml();
    }

    private void agregarEncabezadoHistorial(SheetBuilder sb, String fechaEmision) {
        sb.addRow()
          .text("HISTORIAL GENERAL DETALLADO DE PEDIDOS Y VENTAS - EL INTIPALKA (" + fechaEmision + ")", 1)
          .text("", 1).text("", 1).text("", 1).text("", 1).text("", 1).text("", 1).text("", 1).text("", 1).text("", 1);
        sb.addEmptyRow();
        sb.addRow()
          .text("CÓDIGO", 2).text("CLIENTE", 2).text("MESA", 2).text("FECHA / HORA", 2)
          .text("DETALLE DE PLATOS Y NOTAS", 2).text("MÉTODO DE PAGO", 2).text("ESTADO PAGO", 2)
          .text("OP. GRAVADA", 2).text("IGV (18%)", 2).text("TOTAL (S/)", 2);
    }

    private void agregarFilaPedidoHistorial(SheetBuilder sb, PedidoResponse p, BigDecimal[] acumulados) {
        BigDecimal tot = p.total() != null ? p.total() : BigDecimal.ZERO;
        BigDecimal sub = p.subtotal() != null ? p.subtotal() : tot.divide(DIVISOR_IGV, 2, RoundingMode.HALF_UP);
        BigDecimal igv = p.igv() != null ? p.igv() : tot.subtract(sub);

        acumulados[0] = acumulados[0].add(sub);
        acumulados[1] = acumulados[1].add(igv);
        acumulados[2] = acumulados[2].add(tot);

        boolean pagado = p.paid() || (p.stage() != null && p.stage() >= 3);
        sb.addRow()
          .text(p.code(), 3)
          .text(p.clientName(), 3)
          .text(p.tableNumber() != null ? p.tableNumber() : "Mesa 01", 3)
          .text(p.createdAt() != null ? p.createdAt() : "Hoy", 3)
          .text(formatearDetallePedido(p.items()), 3)
          .text(p.paymentMethod(), 3)
          .text(pagado ? "Pagado" : "Pendiente", 3)
          .currency(sub, 4)
          .currency(igv, 4)
          .currency(tot, 4);
    }

    private String formatearDetallePedido(List<PedidoResponse.DetallePedidoResponse> items) {
        if (items == null || items.isEmpty()) {
            return "";
        }
        StringBuilder detalle = new StringBuilder();
        for (PedidoResponse.DetallePedidoResponse dp : items) {
            if (!detalle.isEmpty()) detalle.append(" + ");
            detalle.append(dp.qty()).append("x ").append(dp.name());
            if (dp.customNote() != null && !dp.customNote().isBlank()) {
                detalle.append(" (").append(dp.customNote()).append(")");
            }
        }
        return detalle.toString();
    }

    private long contarPedidosEnCurso(List<PedidoResponse> liveOrders) {
        if (liveOrders == null) return 0;
        return liveOrders.stream().filter(o -> !o.cancelled() && o.stage() < 3).count();
    }

    private long contarPlatosPorDisponibilidad(List<pe.intipalka.web.dto.PlatoResponse> dishes, boolean disponibles) {
        if (dishes == null) return 0;
        return dishes.stream()
                .filter(d -> disponibles ? d.stock() > 0 : d.stock() <= 0)
                .count();
    }

    private BigDecimal calcularPorcentaje(BigDecimal parte, BigDecimal total) {
        if (total == null || total.compareTo(BigDecimal.ZERO) <= 0) {
            return BigDecimal.ZERO;
        }
        return parte.multiply(new BigDecimal("100")).divide(total, 1, RoundingMode.HALF_UP);
    }

    private static int prioridadMetodoPago(String metodo) {
        String m = metodo != null ? metodo.toLowerCase(Locale.ROOT) : "";
        if (m.contains("efectivo")) return 1;
        if (m.contains("tarjeta") || m.contains("visa") || m.contains("mastercard")) return 2;
        return 3;
    }

    private static BigDecimal aBigDecimal(Object val) {
        if (val instanceof BigDecimal bd) return bd;
        if (val instanceof Number n) return BigDecimal.valueOf(n.doubleValue());
        try { return val != null ? new BigDecimal(val.toString()) : BigDecimal.ZERO; }
        catch (Exception e) { return BigDecimal.ZERO; }
    }

    private static long aLong(Object val) {
        if (val instanceof Number n) return n.longValue();
        try { return val != null ? Long.parseLong(val.toString()) : 0L; }
        catch (Exception e) { return 0L; }
    }
}
