package pe.intipalka.web.dto;

import pe.intipalka.web.model.DetallePedido;
import pe.intipalka.web.model.Pedido;

import java.math.BigDecimal;
import java.util.List;

public record PedidoResponse(
        String code,
        String clientName,
        String tableNumber,
        String paymentMethod,
        String operationCode,
        String couponCode,
        BigDecimal subtotal,
        BigDecimal discountAmount,
        BigDecimal igv,
        BigDecimal total,
        Integer stage,
        boolean paid,
        boolean cancelled,
        boolean historical,
        String createdAt,
        List<DetallePedidoResponse> items
) {
    public record DetallePedidoResponse(
            String baseId,
            String name,
            Integer qty,
            BigDecimal price,
            String customNote
    ) {
        public static DetallePedidoResponse from(DetallePedido d) {
            return new DetallePedidoResponse(
                    d.getBaseId(),
                    d.getName(),
                    d.getQty(),
                    d.getPrice(),
                    d.getCustomNote()
            );
        }
    }

    public static PedidoResponse from(Pedido p) {
        List<DetallePedidoResponse> itemDtos = p.getItems() == null
                ? List.of()
                : p.getItems().stream().map(DetallePedidoResponse::from).toList();
        return new PedidoResponse(
                p.getCode(),
                p.getClientName(),
                p.getTableNumber(),
                p.getPaymentMethod(),
                p.getOperationCode(),
                p.getCouponCode(),
                p.getSubtotal(),
                p.getDiscountAmount(),
                p.getIgv(),
                p.getTotal(),
                p.getStage(),
                p.isPaid(),
                p.isCancelled(),
                p.isHistorical(),
                p.getCreatedAt(),
                itemDtos
        );
    }
}
