package pe.intipalka.web.repository.jdbc;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import pe.intipalka.web.exception.ResourceNotFoundException;
import pe.intipalka.web.model.MensajeChat;
import pe.intipalka.web.model.MensajeContacto;
import pe.intipalka.web.model.Resena;
import pe.intipalka.web.repository.AtencionClienteRepository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Repository
public class JdbcAtencionClienteRepository implements AtencionClienteRepository {

    private final JdbcTemplate jdbc;

    public JdbcAtencionClienteRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<MensajeContacto> findAllMensajes() {
        return jdbc.query("SELECT * FROM mensajes_contacto ORDER BY id_mensaje DESC", (rs, i) -> {
            MensajeContacto m = new MensajeContacto();
            m.setIdMensaje(rs.getInt("id_mensaje"));
            m.setId(rs.getString("codigo_mensaje"));
            m.setName(rs.getString("nombre_cliente"));
            m.setEmail(rs.getString("email"));
            m.setMessage(rs.getString("mensaje"));
            m.setStatus(rs.getString("estado"));
            m.setCreatedAt(rs.getString("fecha_legible"));
            return m;
        });
    }

    @Override
    public MensajeContacto saveMensaje(MensajeContacto msg) {
        jdbc.update(
                "INSERT INTO mensajes_contacto (codigo_mensaje, nombre_cliente, email, mensaje, estado, fecha_legible) VALUES (?, ?, ?, ?, 'Pendiente', ?)",
                msg.getId(), msg.getName(), msg.getEmail(), msg.getMessage(), msg.getCreatedAt()
        );
        return msg;
    }

    @Override
    public String toggleEstadoMensaje(String codigoMensaje) {
        int updated = jdbc.update("""
                UPDATE mensajes_contacto
                SET estado = CASE WHEN estado = 'Respondido' THEN 'Pendiente' ELSE 'Respondido' END
                WHERE UPPER(codigo_mensaje) = UPPER(?)
                """, codigoMensaje);
        if (updated == 0) {
            throw new ResourceNotFoundException("Mensaje no encontrado: " + codigoMensaje);
        }
        return jdbc.queryForObject(
                "SELECT estado FROM mensajes_contacto WHERE UPPER(codigo_mensaje) = UPPER(?)",
                String.class,
                codigoMensaje
        );
    }

    @Override
    public void deleteMensaje(String codigoMensaje) {
        jdbc.update("DELETE FROM mensajes_contacto WHERE UPPER(codigo_mensaje) = UPPER(?)", codigoMensaje);
    }

    @Override
    public List<Resena> findAllResenas() {
        return jdbc.query("SELECT * FROM resenas ORDER BY id_resena ASC", (rs, i) -> {
            Resena r = new Resena();
            r.setIdResena(rs.getInt("id_resena"));
            r.setId(rs.getString("codigo_resena"));
            r.setName(rs.getString("nombre_cliente"));
            r.setDish(rs.getString("plato_o_experiencia"));
            r.setStars(rs.getInt("calificacion"));
            r.setComment(rs.getString("comentario"));
            r.setPublished(rs.getBoolean("publicada"));
            r.setCreatedAt(rs.getString("fecha_legible"));
            return r;
        });
    }

    @Override
    public Resena saveResena(Resena r) {
        jdbc.update(
                "INSERT INTO resenas (codigo_resena, nombre_cliente, plato_o_experiencia, calificacion, comentario, publicada, fecha_legible) VALUES (?, ?, ?, ?, ?, TRUE, ?)",
                r.getId(), r.getName(), r.getDish(), r.getStars(), r.getComment(), r.getCreatedAt()
        );
        return r;
    }

    @Override
    public boolean togglePublicadaResena(String codigoResena) {
        int updated = jdbc.update("UPDATE resenas SET publicada = NOT publicada WHERE UPPER(codigo_resena) = UPPER(?)", codigoResena);
        if (updated == 0) {
            throw new ResourceNotFoundException("Reseña no encontrada: " + codigoResena);
        }
        Boolean pub = jdbc.queryForObject(
                "SELECT publicada FROM resenas WHERE UPPER(codigo_resena) = UPPER(?)",
                Boolean.class,
                codigoResena
        );
        return Boolean.TRUE.equals(pub);
    }

    @Override
    public void deleteResena(String codigoResena) {
        jdbc.update("DELETE FROM resenas WHERE UPPER(codigo_resena) = UPPER(?)", codigoResena);
    }

    @Override
    public List<MensajeChat> findAllChat() {
        return jdbc.query("SELECT * FROM mensajes_chat_vivo ORDER BY id_chat ASC", (rs, i) -> {
            MensajeChat c = new MensajeChat();
            c.setIdChat(rs.getInt("id_chat"));
            c.setId(rs.getString("codigo_msg"));
            c.setSender(rs.getString("remitente"));
            c.setAuthor(rs.getString("autor"));
            c.setText(rs.getString("texto"));
            c.setTime(rs.getString("hora_legible"));
            return c;
        });
    }

    @Override
    public MensajeChat saveChat(MensajeChat chat) {
        jdbc.update(
                "INSERT INTO mensajes_chat_vivo (codigo_msg, remitente, autor, texto, hora_legible) VALUES (?, ?, ?, ?, ?)",
                chat.getId(), chat.getSender(), chat.getAuthor(), chat.getText(), chat.getTime()
        );
        return chat;
    }

    @Override
    public void reiniciarChat() {
        jdbc.update("DELETE FROM mensajes_chat_vivo");
        jdbc.update("""
                INSERT INTO mensajes_chat_vivo (codigo_msg, remitente, autor, texto, hora_legible)
                VALUES ('msg-init', 'bot', '🍷 Sommelier Intipalka',
                        '¡Bienvenido a El Intipalka! Soy tu asistente virtual en línea conectado a PostgreSQL. ¿Deseas recomendaciones de platos, maridaje de vinos, cupones de descuento o ayuda con tu reserva?',
                        'En línea')
                """);
    }

    @Override
    public BigDecimal getMetaDiariaVentas() {
        List<String> vals = jdbc.query(
                "SELECT valor FROM configuracion_sistema WHERE clave = 'daily_sales_goal'",
                (rs, i) -> rs.getString(1)
        );
        if (vals.isEmpty()) return new BigDecimal("1500.00");
        try {
            return new BigDecimal(vals.get(0));
        } catch (Exception e) {
            return new BigDecimal("1500.00");
        }
    }

    @Override
    public void updateMetaDiariaVentas(BigDecimal nuevaMeta) {
        jdbc.update("""
                INSERT INTO configuracion_sistema (clave, valor, descripcion)
                VALUES ('daily_sales_goal', ?, 'Meta diaria de ventas en Soles')
                ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor, actualizado_en = CURRENT_TIMESTAMP
                """, nuevaMeta.toPlainString());
    }

    @Override
    public Map<String, Object> obtenerKpisDashboard() {
        return jdbc.queryForMap("SELECT * FROM vw_kpi_dashboard");
    }

    @Override
    public List<Map<String, Object>> obtenerRankingDemandaPlatos() {
        return jdbc.queryForList("SELECT * FROM vw_ranking_demanda_platos ORDER BY unidades_vendidas DESC, recaudacion_total DESC");
    }
}
