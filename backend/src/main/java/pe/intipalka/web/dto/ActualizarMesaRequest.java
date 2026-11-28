package pe.intipalka.web.dto;

import jakarta.validation.constraints.NotBlank;

public record ActualizarMesaRequest(
        @NotBlank(message = "El estado de la mesa es obligatorio")
        String status,

        String guest
) {}
