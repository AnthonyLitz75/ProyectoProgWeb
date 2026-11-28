package pe.intipalka.web.dto;

public record LoginResponse(
        String token,
        String username,
        String nombreCompleto,
        String rol,
        String email
) {}
