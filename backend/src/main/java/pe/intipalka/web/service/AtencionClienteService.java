package pe.intipalka.web.service;

import org.springframework.stereotype.Service;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.transaction.annotation.Transactional;
import pe.intipalka.web.dto.CuponResponse;
import pe.intipalka.web.dto.MensajeChatResponse;
import pe.intipalka.web.dto.MensajeContactoResponse;
import pe.intipalka.web.dto.MesaResponse;
import pe.intipalka.web.dto.PedidoResponse;
import pe.intipalka.web.dto.PlatoResponse;
import pe.intipalka.web.dto.ResenaResponse;
import pe.intipalka.web.dto.ReservacionResponse;
import pe.intipalka.web.dto.SyncSnapshotDto;
import pe.intipalka.web.exception.BusinessRuleException;
import pe.intipalka.web.model.Cupon;
import pe.intipalka.web.model.MensajeChat;
import pe.intipalka.web.model.MensajeContacto;
import pe.intipalka.web.model.Resena;
import pe.intipalka.web.pattern.factory.CodigoDocumentoFactory;
import pe.intipalka.web.repository.AtencionClienteRepository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * CAPA DE SERVICIO: Atención al Cliente (Escríbenos, Reseñas, Chat en Vivo y Reportes KPI).
 */
@Service
public class AtencionClienteService {

    private final AtencionClienteRepository repo;
    private final CartaService cartaService;
    private final PedidoService pedidoService;
    private final ReservacionService reservacionService;
    private final boolean resenasAutopublicar;

    public AtencionClienteService(
            AtencionClienteRepository repo,
            CartaService cartaService,
            PedidoService pedidoService,
            ReservacionService reservacionService,
            @Value("${RESENAS_AUTOPUBLICAR:false}") boolean resenasAutopublicar
    ) {
        this.repo = repo;
        this.cartaService = cartaService;
        this.pedidoService = pedidoService;
        this.reservacionService = reservacionService;
        this.resenasAutopublicar = resenasAutopublicar;
    }

    @Transactional
    public MensajeContacto registrarMensajeContacto(String nombre, String email, String mensaje) {
        if (nombre == null || nombre.isBlank() || email == null || email.isBlank() || mensaje == null || mensaje.isBlank()) {
            throw new BusinessRuleException("Nombre, correo y consulta son obligatorios");
        }
        MensajeContacto m = new MensajeContacto();
        m.setId(CodigoDocumentoFactory.generarCodigoMensaje());
        m.setName(nombre.trim());
        m.setEmail(email.trim());
        m.setMessage(mensaje.trim());
        m.setStatus("Pendiente");
        m.setCreatedAt(LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm")));
        return repo.saveMensaje(m);
    }

    @Transactional
    public String alternarEstadoMensaje(String codigo) {
        String norm = codigo.startsWith("#") ? codigo : "#" + codigo;
        return repo.toggleEstadoMensaje(norm);
    }

    @Transactional
    public void eliminarMensaje(String codigo) {
        String norm = codigo.startsWith("#") ? codigo : "#" + codigo;
        repo.deleteMensaje(norm);
    }

    @Transactional
    public Resena registrarResena(String nombre, String plato, Integer estrellas, String comentario) {
        if (nombre == null || nombre.isBlank() || comentario == null || comentario.isBlank()) {
            throw new BusinessRuleException("El nombre y el comentario son obligatorios");
        }
        int stars = estrellas != null ? Math.max(1, Math.min(5, estrellas)) : 5;
        Resena r = new Resena();
        r.setId(CodigoDocumentoFactory.generarCodigoResena());
        r.setName(nombre.trim());
        r.setDish(plato != null && !plato.isBlank() ? plato.trim() : "Comensal El Intipalka");
        r.setStars(stars);
        r.setComment(comentario.trim());
        r.setPublished(resenasAutopublicar);
        r.setCreatedAt(LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd/MM/yyyy · hh:mm a", Locale.of("es", "PE"))));
        return repo.saveResena(r);
    }

    @Transactional
    public boolean alternarPublicacionResena(String codigo) {
        String norm = codigo.startsWith("#") ? codigo : "#" + codigo;
        return repo.togglePublicadaResena(norm);
    }

    @Transactional
    public void eliminarResena(String codigo) {
        String norm = codigo.startsWith("#") ? codigo : "#" + codigo;
        repo.deleteResena(norm);
    }

    public List<MensajeChat> listarChat() {
        return repo.findAllChat();
    }

    @Transactional
    public MensajeChat registrarMensajeChat(String sender, String author, String text) {
        if (text == null || text.isBlank()) {
            throw new BusinessRuleException("El mensaje no puede estar vacío");
        }
        String cleanSender = switch (sender != null ? sender.toLowerCase() : "client") {
            case "admin" -> "admin";
            case "bot"   -> "bot";
            default      -> "client";
        };
        MensajeChat c = new MensajeChat();
        c.setId("msg-" + System.currentTimeMillis());
        c.setSender(cleanSender);
        c.setAuthor(author != null && !author.isBlank() ? author.trim() : "Usuario");
        c.setText(text.trim());
        c.setTime(LocalTime.now().format(DateTimeFormatter.ofPattern("hh:mm a", Locale.of("es", "PE"))));
        return repo.saveChat(c);
    }

    @Transactional
    public void reiniciarChat() {
        repo.reiniciarChat();
    }

    @Transactional
    public void actualizarMetaDiaria(BigDecimal meta) {
        if (meta == null || meta.compareTo(new BigDecimal("100")) < 0) {
            throw new BusinessRuleException("La meta diaria debe ser de al menos S/ 100.00");
        }
        repo.updateMetaDiariaVentas(meta);
    }

    public Map<String, Object> obtenerRankingYMetricas() {
        return Map.of(
                "kpis", repo.obtenerKpisDashboard(),
                "ranking", repo.obtenerRankingDemandaPlatos(),
                "dailySalesGoal", repo.getMetaDiariaVentas()
        );
    }

    public SyncSnapshotDto obtenerSnapshotCompleto() {
        return new SyncSnapshotDto(
                cartaService.listarPlatosActivos().stream().map(PlatoResponse::from).toList(),
                reservacionService.listarMesas(true).stream().map(MesaResponse::from).toList(),
                cartaService.listarCupones().stream().map(CuponResponse::from).toList(),
                pedidoService.listarPedidosEnVivo().stream().map(PedidoResponse::from).toList(),
                pedidoService.listarPedidosHistoricos().stream().map(PedidoResponse::from).toList(),
                reservacionService.listarReservaciones().stream().map(ReservacionResponse::from).toList(),
                repo.findAllMensajes().stream().map(MensajeContactoResponse::from).toList(),
                repo.findAllResenas().stream().map(ResenaResponse::from).toList(),
                repo.findAllChat().stream().map(MensajeChatResponse::from).toList(),
                repo.getMetaDiariaVentas(),
                repo.obtenerKpisDashboard()
        );
    }

    /**
     * Snapshot reducido para clientes públicos sin sesión administrativa:
     * oculta datos personales (clientes de mesas, reservas, correos de contacto, historial de ventas y KPIs).
     */
    public SyncSnapshotDto obtenerSnapshotPublico() {
        List<MesaResponse> mesasPublicas = reservacionService.listarMesas(false).stream()
                .map(MesaResponse::from)
                .toList();

        List<CuponResponse> cuponesActivos = cartaService.listarCupones().stream()
                .filter(Cupon::isActive)
                .map(CuponResponse::from)
                .toList();

        List<ResenaResponse> resenasPublicadas = repo.findAllResenas().stream()
                .filter(Resena::isPublished)
                .map(ResenaResponse::from)
                .toList();

        return new SyncSnapshotDto(
                cartaService.listarPlatosActivos().stream().map(PlatoResponse::from).toList(),
                mesasPublicas,
                cuponesActivos,
                List.of(),
                List.of(),
                List.of(),
                List.of(),
                resenasPublicadas,
                repo.findAllChat().stream().map(MensajeChatResponse::from).toList(),
                null,
                Map.of()
        );
    }
}
