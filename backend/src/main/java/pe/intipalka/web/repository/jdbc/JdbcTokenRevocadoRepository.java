package pe.intipalka.web.repository.jdbc;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import pe.intipalka.web.repository.TokenRevocadoRepository;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;

@Repository
public class JdbcTokenRevocadoRepository implements TokenRevocadoRepository {

    private final JdbcTemplate jdbc;

    public JdbcTokenRevocadoRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void revocar(String jti, Instant expiraEn) {
        jdbc.update(
                """
                INSERT INTO tokens_revocados (jti, expira_en)
                VALUES (?, ?)
                ON CONFLICT (jti) DO NOTHING
                """,
                jti,
                Timestamp.from(expiraEn)
        );
    }

    @Override
    public boolean estaRevocado(String jti) {
        List<Integer> rows = jdbc.query(
                "SELECT 1 FROM tokens_revocados WHERE jti = ? AND expira_en > CURRENT_TIMESTAMP LIMIT 1",
                (rs, rowNum) -> rs.getInt(1),
                jti
        );
        return !rows.isEmpty();
    }

    @Override
    public void limpiarExpirados(Instant ahora) {
        jdbc.update("DELETE FROM tokens_revocados WHERE expira_en <= ?", Timestamp.from(ahora));
    }
}
