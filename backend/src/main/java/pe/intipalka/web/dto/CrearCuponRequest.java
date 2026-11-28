package pe.intipalka.web.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;

public record CrearCuponRequest(
        @NotBlank(message = "El código de cupón es obligatorio")
        String code,

        @NotBlank(message = "El tipo de descuento es obligatorio")
        String type,

        @NotNull(message = "El valor del cupón es obligatorio")
        @Positive(message = "El valor del cupón debe ser mayor a 0")
        BigDecimal value
) {}
