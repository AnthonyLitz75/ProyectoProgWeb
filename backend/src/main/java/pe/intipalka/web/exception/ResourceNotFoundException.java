package pe.intipalka.web.exception;

/**
 * Excepción de dominio cuando no se encuentra una entidad solicitada en PostgreSQL.
 */
public class ResourceNotFoundException extends RuntimeException {
    public ResourceNotFoundException(String message) {
        super(message);
    }
}
