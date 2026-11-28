package pe.intipalka.web.dto;

import java.time.OffsetDateTime;

/**
 * PATRÓN DTO + STATIC FACTORY METHODS:
 * Envoltorio inmutable estandarizado para todas las respuestas JSON de los Controladores MVC/REST.
 */
public record ApiResponse<T>(
        boolean ok,
        String message,
        T data,
        String timestamp
) {
    public static <T> ApiResponse<T> exito(String message, T data) {
        return new ApiResponse<>(true, message, data, OffsetDateTime.now().toString());
    }

    public static <T> ApiResponse<T> exito(T data) {
        return exito("Operación exitosa", data);
    }

    public static <T> ApiResponse<T> error(String message) {
        return new ApiResponse<>(false, message, null, OffsetDateTime.now().toString());
    }
}
