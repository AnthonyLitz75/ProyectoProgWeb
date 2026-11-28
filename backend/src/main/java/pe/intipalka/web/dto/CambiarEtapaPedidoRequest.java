package pe.intipalka.web.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record CambiarEtapaPedidoRequest(
        @NotNull(message = "La etapa es obligatoria")
        @Min(value = -1, message = "Etapa mínima permitida: -1")
        @Max(value = 3, message = "Etapa máxima permitida: 3")
        Integer stage
) {}
