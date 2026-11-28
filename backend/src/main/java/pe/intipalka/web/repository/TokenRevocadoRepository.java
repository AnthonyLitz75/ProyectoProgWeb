package pe.intipalka.web.repository;

import java.time.Instant;

/**
 * PATRÓN REPOSITORY / DAO: Persistencia de tokens Bearer (jti) revocados tras cierre de sesión.
 */
public interface TokenRevocadoRepository {
    void revocar(String jti, Instant expiraEn);
    boolean estaRevocado(String jti);
    void limpiarExpirados(Instant ahora);
}
