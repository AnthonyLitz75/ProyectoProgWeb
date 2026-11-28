package pe.intipalka.web.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CrearMensajeContactoRequest(
        @NotBlank(message = "El nombre es obligatorio")
        @Size(max = 100, message = "El nombre no puede exceder 100 caracteres")
        String name,

        @NotBlank(message = "El correo electrónico es obligatorio")
        @Email(message = "Formato de correo electrónico inválido")
        @Size(max = 254, message = "El correo no puede exceder 254 caracteres")
        String email,

        @NotBlank(message = "El mensaje de consulta es obligatorio")
        @Size(max = 2000, message = "El mensaje no puede exceder 2000 caracteres")
        String message
) {}
