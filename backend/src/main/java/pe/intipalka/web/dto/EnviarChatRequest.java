package pe.intipalka.web.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record EnviarChatRequest(
        @NotBlank(message = "El remitente es obligatorio")
        @Size(max = 20, message = "El remitente no puede exceder 20 caracteres")
        String sender,

        @Size(max = 100, message = "El autor no puede exceder 100 caracteres")
        String author,

        @NotBlank(message = "El texto del mensaje es obligatorio")
        @Size(max = 1000, message = "El mensaje no puede exceder 1000 caracteres")
        String text
) {}
