package pe.intipalka.web.exception;

/**
 * Excepción de dominio cuando una operación infringe una regla de negocio del restaurante.
 */
public class BusinessRuleException extends RuntimeException {
    public BusinessRuleException(String message) {
        super(message);
    }
}
