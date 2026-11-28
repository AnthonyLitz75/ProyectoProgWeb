package pe.intipalka.web.repository.jdbc;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;
import pe.intipalka.web.model.Mesa;
import pe.intipalka.web.repository.MesaRepository;

import java.util.List;
import java.util.Optional;

@Repository
public class JdbcMesaRepository implements MesaRepository {

    private final JdbcTemplate jdbc;

    private static final RowMapper<Mesa> ROW_MAPPER = (rs, rowNum) -> {
        Mesa mesa = new Mesa(
                rs.getInt("numero_mesa"),
                rs.getString("nombre_mesa"),
                rs.getString("nombre_corto"),
                rs.getInt("capacidad_personas"),
                rs.getString("estado"),
                rs.getString("cliente_actual")
        );
        mesa.setIdMesa(rs.getInt("id_mesa"));
        return mesa;
    };

    public JdbcMesaRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<Mesa> findAllOrdenadas() {
        String sql = """
                SELECT m.id_mesa, m.numero_mesa, m.nombre_mesa, z.nombre_corto,
                       m.capacidad_personas, m.estado, m.cliente_actual
                FROM mesas m
                JOIN zonas_restaurante z ON z.id_zona = m.id_zona
                ORDER BY m.numero_mesa ASC
                """;
        return jdbc.query(sql, ROW_MAPPER);
    }

    @Override
    public Optional<Mesa> findByNombre(String nombreMesa) {
        String sql = """
                SELECT m.id_mesa, m.numero_mesa, m.nombre_mesa, z.nombre_corto,
                       m.capacidad_personas, m.estado, m.cliente_actual
                FROM mesas m
                JOIN zonas_restaurante z ON z.id_zona = m.id_zona
                WHERE LOWER(m.nombre_mesa) = LOWER(?)
                """;
        List<Mesa> list = jdbc.query(sql, ROW_MAPPER, nombreMesa);
        return list.stream().findFirst();
    }

    @Override
    public Optional<Mesa> findByNombreForUpdate(String nombreMesa) {
        String sql = """
                SELECT m.id_mesa, m.numero_mesa, m.nombre_mesa, z.nombre_corto,
                       m.capacidad_personas, m.estado, m.cliente_actual
                FROM mesas m
                JOIN zonas_restaurante z ON z.id_zona = m.id_zona
                WHERE LOWER(m.nombre_mesa) = LOWER(?)
                FOR UPDATE OF m
                """;
        List<Mesa> list = jdbc.query(sql, ROW_MAPPER, nombreMesa);
        return list.stream().findFirst();
    }

    @Override
    public void updateEstadoYCliente(String nombreMesa, String nuevoEstado, String clienteActual) {
        jdbc.update(
                "UPDATE mesas SET estado = ?, cliente_actual = ? WHERE LOWER(nombre_mesa) = LOWER(?)",
                nuevoEstado,
                clienteActual != null && !clienteActual.isBlank() ? clienteActual : "Disponible",
                nombreMesa
        );
    }
}
