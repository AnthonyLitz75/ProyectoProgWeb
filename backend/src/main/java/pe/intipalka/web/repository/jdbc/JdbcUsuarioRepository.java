package pe.intipalka.web.repository.jdbc;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;
import pe.intipalka.web.model.Usuario;
import pe.intipalka.web.repository.UsuarioRepository;

import java.util.List;
import java.util.Optional;

@Repository
public class JdbcUsuarioRepository implements UsuarioRepository {

    private final JdbcTemplate jdbc;

    private static final RowMapper<Usuario> ROW_MAPPER = (rs, rowNum) -> {
        Usuario u = new Usuario();
        u.setIdUsuario(rs.getInt("id_usuario"));
        u.setUsername(rs.getString("username"));
        u.setPasswordHash(rs.getString("password_hash"));
        u.setNombreCompleto(rs.getString("nombre_completo"));
        u.setEmail(rs.getString("email"));
        u.setRol(rs.getString("rol"));
        u.setActivo(rs.getBoolean("activo"));
        return u;
    };

    public JdbcUsuarioRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Optional<Usuario> findActiveByUsername(String username) {
        String sql = "SELECT * FROM usuarios WHERE LOWER(username) = LOWER(?) AND activo = TRUE";
        List<Usuario> rows = jdbc.query(sql, ROW_MAPPER, username);
        return rows.stream().findFirst();
    }

    @Override
    public boolean existsByUsername(String username) {
        List<Integer> rows = jdbc.query(
                "SELECT 1 FROM usuarios WHERE LOWER(username) = LOWER(?)",
                (rs, rowNum) -> rs.getInt(1),
                username
        );
        return !rows.isEmpty();
    }

    @Override
    public void createUserIfAbsent(String username, String passwordHash, String nombreCompleto, String email, String rol) {
        jdbc.update(
                """
                INSERT INTO usuarios (username, password_hash, nombre_completo, email, rol, activo)
                VALUES (?, ?, ?, ?, ?, TRUE)
                ON CONFLICT (username) DO NOTHING
                """,
                username, passwordHash, nombreCompleto, email, rol
        );
    }

    @Override
    public void registrarUltimoAcceso(Integer idUsuario) {
        jdbc.update("UPDATE usuarios SET ultimo_acceso = CURRENT_TIMESTAMP WHERE id_usuario = ?", idUsuario);
    }

    @Override
    public void actualizarPasswordHash(Integer idUsuario, String nuevoHash) {
        jdbc.update("UPDATE usuarios SET password_hash = ? WHERE id_usuario = ?", nuevoHash, idUsuario);
    }
}
