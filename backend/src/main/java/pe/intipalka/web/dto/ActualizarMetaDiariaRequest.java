package pe.intipalka.web.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record ActualizarMetaDiariaRequest(
        @NotNull(message = "La meta diaria es obligatoria")
        @Min(value = 100, message = "La meta diaria debe ser de al menos S/ 100.00")
        BigDecimal goal
) {}
