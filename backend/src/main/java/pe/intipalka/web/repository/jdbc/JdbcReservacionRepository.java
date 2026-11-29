package pe.intipalka.web.repository.jdbc;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;
import pe.intipalka.web.model.Reservacion;
import pe.intipalka.web.repository.ReservacionRepository;

import java.sql.Date;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

@Repository
public class JdbcReservacionRepository implements ReservacionRepository {

    private final JdbcTemplate jdbc;

    private static final RowMapper<Reservacion> ROW_MAPPER = (rs, rowNum) -> {
        Reservacion r = new Reservacion();
        r.setIdReservacion(rs.getInt("id_reservacion"));
        r.setCode(rs.getString("codigo_reserva"));
        r.setName(rs.getString("nombre_cliente"));
        r.setPhone(rs.getString("telefono"));
        r.setEmail(rs.getString("email"));
        Date sqlDate = rs.getDate("fecha_reserva");
        r.setDate(sqlDate != null ? sqlDate.toString() : LocalDate.now().toString());
        r.setTime(rs.getString("hora_reserva"));
        r.setGuests(rs.getString("cantidad_personas"));
        r.setZone(rs.getString("zona_texto"));
        r.setTableNumber(rs.getString("mesa_asignada"));
        r.setOccasion(rs.getString("motivo_visita"));
        r.setNotes(rs.getString("notas_especiales"));
        r.setStatus(rs.getString("estado"));
        return r;
    };

    public JdbcReservacionRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<Reservacion> findAll() {
        return jdbc.query("SELECT * FROM reservaciones ORDER BY id_reservacion DESC", ROW_MAPPER);
    }

    @Override
    public Optional<Reservacion> findByCodigo(String codigoReserva) {
        String trimmed = codigoReserva != null ? codigoReserva.trim() : "";
        String normalizado = (!trimmed.isEmpty() && !trimmed.startsWith("#"))
                ? "#" + trimmed
                : trimmed;
        List<Reservacion> list = jdbc.query(
                "SELECT * FROM reservaciones WHERE UPPER(codigo_reserva) = UPPER(?)",
                ROW_MAPPER,
                normalizado);
        return list.stream().findFirst();
    }

    @Override
    public List<Reservacion> findActivasPorMesaYFecha(String nombreMesa, LocalDate fechaReserva) {
        String sql = """
                SELECT * FROM reservaciones
                WHERE LOWER(mesa_asignada) = LOWER(?)
                  AND fecha_reserva = ?
                  AND estado <> 'Cancelada'
                ORDER BY hora_reserva ASC
                """;
        return jdbc.query(sql, ROW_MAPPER, nombreMesa, Date.valueOf(fechaReserva));
    }

    @Override
    public Reservacion save(Reservacion r, Integer idZona, Integer idMesa) {
        LocalDate parsedDate;
        try {
            parsedDate = LocalDate.parse(r.getDate());
        } catch (Exception e) {
            parsedDate = LocalDate.now();
        }

        String sql = """
                INSERT INTO reservaciones (
                    codigo_reserva, nombre_cliente, telefono, email, fecha_reserva, hora_reserva,
                    cantidad_personas, id_zona, zona_texto, id_mesa, mesa_asignada,
                    motivo_visita, notas_especiales, estado
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                RETURNING id_reservacion
                """;
        Integer idGenerado = jdbc.queryForObject(
                sql,
                Integer.class,
                r.getCode(),
                r.getName(),
                r.getPhone() != null ? r.getPhone() : "",
                r.getEmail() != null ? r.getEmail() : "",
                Date.valueOf(parsedDate),
                r.getTime(),
                r.getGuests(),
                idZona,
                r.getZone(),
                idMesa,
                r.getTableNumber(),
                r.getOccasion(),
                r.getNotes() != null ? r.getNotes() : "",
                r.getStatus() != null ? r.getStatus() : "Pendiente");
        r.setIdReservacion(idGenerado);
        return r;
    }

    @Override
    public void updateEstado(String codigoReserva, String nuevoEstado) {
        jdbc.update(
                "UPDATE reservaciones SET estado = ? WHERE UPPER(codigo_reserva) = UPPER(?)",
                nuevoEstado,
                codigoReserva);
    }

    @Override
    public void deleteByCodigo(String codigoReserva) {
        jdbc.update("DELETE FROM reservaciones WHERE UPPER(codigo_reserva) = UPPER(?)", codigoReserva);
    }

    @Override
    public Integer findZonaIdByTexto(String zonaTexto) {
        String z = zonaTexto != null ? zonaTexto.toLowerCase(Locale.ROOT) : "";
        String codigo = "terraza";
        if (z.contains("salon") || z.contains("salón"))
            codigo = "salon";
        else if (z.contains("cava"))
            codigo = "cava";
        List<Integer> ids = jdbc.query(
                "SELECT id_zona FROM zonas_restaurante WHERE codigo = ?",
                (rs, i) -> rs.getInt(1),
                codigo);
        return ids.isEmpty() ? 1 : ids.get(0);
    }
}