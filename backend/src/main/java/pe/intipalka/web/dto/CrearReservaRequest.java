package pe.intipalka.web.dto;

import jakarta.validation.constraints.NotBlank;

public record CrearReservaRequest(
        String code,
        @NotBlank(message = "El nombre del titular es obligatorio") String name,
        String phone,
        String email,
        String date,
        String time,
        String guests,
        String zone,
        String tableNumber,
        String occasion,
        String notes
) {}
