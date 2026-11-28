package pe.intipalka.web.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;

public record PlatoRequest(
        String id,
        @NotBlank(message = "El nombre del plato es obligatorio") String name,
        @Positive(message = "El precio debe ser mayor a cero") BigDecimal price,
        @NotBlank(message = "La categoría es obligatoria") String category,
        @NotBlank(message = "La descripción es obligatoria") String desc,
        String img,
        Integer stock
) {}
