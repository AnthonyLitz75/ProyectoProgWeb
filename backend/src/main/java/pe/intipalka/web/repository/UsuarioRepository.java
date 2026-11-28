package pe.intipalka.web.repository;

import pe.intipalka.web.model.Usuario;
import java.util.Optional;

/**
 * PATRÓN REPOSITORY / DAO: Contrato de persistencia para Usuarios administrativos.
 */
public interface UsuarioRepository {
    Optional<Usuario> findActiveByUsername(String username);
    boolean existsByUsername(String username);
    void createUserIfAbsent(String username, String passwordHash, String nombreCompleto, String email, String rol);
    void registrarUltimoAcceso(Integer idUsuario);
    void actualizarPasswordHash(Integer idUsuario, String nuevoHash);
}
