package pe.intipalka.web.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;
import java.util.List;

public record CrearPedidoRequest(
        String code,
        @NotBlank(message = "El nombre del cliente es obligatorio") String clientName,
        String tableNumber,
        @NotBlank(message = "El método de pago es obligatorio") String paymentMethod,
        String operationCode,
        String couponCode,
        @NotEmpty(message = "El pedido debe contener al menos un plato") List<@Valid ItemPedidoDto> items
) {
    public record ItemPedidoDto(
            String baseId,
            @NotBlank(message = "Nombre del plato requerido") String name,
            @Positive(message = "La cantidad del plato debe ser mayor a cero") Integer qty,
            @DecimalMin(value = "0.0", message = "El precio del plato no puede ser negativo") BigDecimal price,
            String customNote
    ) {}
}
