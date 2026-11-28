package pe.intipalka.web.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/**
 * DTO de sincronización integral para hidratar en tiempo real tanto las vistas
 * del Cliente (index, menu, reserva, confirmacion) como el Panel de Administrador (admin.html).
 */
public record SyncSnapshotDto(
        List<PlatoResponse> dishes,
        List<MesaResponse> tables,
        List<CuponResponse> coupons,
        List<PedidoResponse> liveOrders,
        List<PedidoResponse> historicalOrders,
        List<ReservacionResponse> reservations,
        List<MensajeContactoResponse> messages,
        List<ResenaResponse> reviews,
        List<MensajeChatResponse> liveChat,
        BigDecimal dailySalesGoal,
        Map<String, Object> kpis
) {}
