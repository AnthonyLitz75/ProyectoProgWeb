package pe.intipalka.web.dto;

import pe.intipalka.web.model.MensajeContacto;

public record MensajeContactoResponse(
        String id,
        String name,
        String email,
        String message,
        String status,
        String createdAt
) {
    public static MensajeContactoResponse from(MensajeContacto m) {
        return new MensajeContactoResponse(
                m.getId(),
                m.getName(),
                m.getEmail(),
                m.getMessage(),
                m.getStatus(),
                m.getCreatedAt()
        );
    }
}
