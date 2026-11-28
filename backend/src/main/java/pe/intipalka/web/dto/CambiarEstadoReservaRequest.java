package pe.intipalka.web.dto;

import jakarta.validation.constraints.NotBlank;

public record CambiarEstadoReservaRequest(
        @NotBlank(message = "El estado de reservación es obligatorio")
        String status
) {}
