package pe.intipalka.web.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.intipalka.web.dto.CrearReservaRequest;
import pe.intipalka.web.exception.BusinessRuleException;
import pe.intipalka.web.exception.ResourceNotFoundException;
import pe.intipalka.web.model.Mesa;
import pe.intipalka.web.model.Reservacion;
import pe.intipalka.web.pattern.factory.CodigoDocumentoFactory;
import pe.intipalka.web.repository.MesaRepository;
import pe.intipalka.web.repository.ReservacionRepository;

import java.time.DayOfWeek;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * CAPA DE SERVICIO: Gestión transaccional de Mesas y Reservaciones.
 */
@Service
public class ReservacionService {

    private static final long MINUTOS_FRANJA_RESERVA = 120L;
    private static final Pattern CODIGO_RESERVA_PATTERN = Pattern.compile("^#(INT|RES)-[A-Z0-9]{4,16}$");

    private static final Map<String, String> NOMBRES_ZONA = Map.of(
            "terraza", "Terraza Rústica con Vista a Viñedos",
            "salon",   "Salón Principal Climatizado",
            "cava",    "Cava de Vinos Privada"
    );

    private static final Map<String, String> NOMBRES_MOTIVO = Map.of(
            "casual",      "Almuerzo / Cena Casual",
            "aniversario", "Aniversario / Pareja",
            "cumpleanos",  "Cumpleaños",
            "negocios",    "Reunión de Negocios",
            "otro",        "Ocasión Especial"
    );

    private final ReservacionRepository reservacionRepository;
    private final MesaRepository mesaRepository;

    public ReservacionService(
            ReservacionRepository reservacionRepository,
            MesaRepository mesaRepository
    ) {
        this.reservacionRepository = reservacionRepository;
        this.mesaRepository = mesaRepository;
    }

    public List<Mesa> listarMesas() {
        return mesaRepository.findAllOrdenadas();
    }

    public List<Mesa> listarMesas(boolean incluirDatosPrivados) {
        List<Mesa> mesas = mesaRepository.findAllOrdenadas();
        if (incluirDatosPrivados) {
            return mesas;
        }
        return mesas.stream()
                .map(m -> new Mesa(
                        m.getId(),
                        m.getName(),
                        m.getZone(),
                        m.getSeats(),
                        m.getStatus(),
                        "Libre".equalsIgnoreCase(m.getStatus()) ? "Disponible" : "No disponible"
                ))
                .toList();
    }

    @Transactional
    public void actualizarEstadoMesa(String nombreMesa, String estado, String cliente) {
        String estadoLimpio = switch (estado != null ? estado.trim() : "Libre") {
            case "Reservada" -> "Reservada";
            case "Ocupada"   -> "Ocupada";
            default          -> "Libre";
        };
        String clienteFinal = "Libre".equals(estadoLimpio)
                ? "Disponible"
                : (cliente != null && !cliente.isBlank() ? cliente.trim() : "Asignada en Panel");
        mesaRepository.updateEstadoYCliente(nombreMesa, estadoLimpio, clienteFinal);
    }

    public List<Reservacion> listarReservaciones() {
        return reservacionRepository.findAll();
    }

    public Reservacion consultarPorCodigo(String codigo) {
        return reservacionRepository.findByCodigo(codigo)
                .orElseThrow(() -> new ResourceNotFoundException("No se encontró una reservación con el código " + codigo));
    }

    public LocalDate validarFechaYHorario(String dateStr, String timeStr) {
        LocalDate fechaReserva;
        try {
            fechaReserva = (dateStr != null && !dateStr.isBlank())
                    ? LocalDate.parse(dateStr.trim())
                    : LocalDate.now();
        } catch (Exception ex) {
            throw new BusinessRuleException("Formato de fecha de reserva inválido (usa YYYY-MM-DD)");
        }

        if (fechaReserva.isBefore(LocalDate.now())) {
            throw new BusinessRuleException("No se permiten reservaciones en fechas pasadas");
        }
        if (DayOfWeek.SUNDAY.equals(fechaReserva.getDayOfWeek())) {
            throw new BusinessRuleException("Los domingos el restaurante permanece cerrado");
        }

        String hora = (timeStr != null && !timeStr.isBlank()) ? timeStr.trim() : "12:00";
        validarHorarioReserva(fechaReserva, hora);
        return fechaReserva;
    }

    @Transactional
    public Reservacion crearReservacion(CrearReservaRequest req) {
        LocalDate fechaReserva = validarFechaYHorario(req.date(), req.time());
        String hora = (req.time() != null && !req.time().isBlank()) ? req.time().trim() : "12:00";
        LocalTime horaSolicitada = LocalTime.parse(hora);

        String mesaAsignada = (req.tableNumber() != null && !req.tableNumber().isBlank())
                ? req.tableNumber().trim()
                : "Mesa 02";

        Mesa mesa = mesaRepository.findByNombreForUpdate(mesaAsignada)
                .orElseThrow(() -> new BusinessRuleException("La mesa seleccionada no existe: " + mesaAsignada));

        validarConflictosReserva(mesaAsignada, fechaReserva, horaSolicitada);

        Reservacion nueva = construirReservacion(req, fechaReserva, hora, mesaAsignada);
        Integer idZona = reservacionRepository.findZonaIdByTexto(nueva.getZone());
        Reservacion guardada = reservacionRepository.save(nueva, idZona, mesa.getIdMesa());

        if (esReservaActivaActual(fechaReserva, mesa)) {
            mesaRepository.updateEstadoYCliente(mesaAsignada, "Reservada", guardada.getName() + " (" + hora + ")");
        }
        return guardada;
    }

    private void validarConflictosReserva(String mesaAsignada, LocalDate fechaReserva, LocalTime horaSolicitada) {
        List<Reservacion> existentes = reservacionRepository.findActivasPorMesaYFecha(mesaAsignada, fechaReserva);
        for (Reservacion r : existentes) {
            LocalTime horaExistente;
            try {
                horaExistente = LocalTime.parse(r.getTime().trim());
            } catch (Exception ex) {
                continue;
            }
            long minutosDiferencia = Math.abs(Duration.between(horaExistente, horaSolicitada).toMinutes());
            if (minutosDiferencia < MINUTOS_FRANJA_RESERVA) {
                throw new BusinessRuleException(
                        "La mesa " + mesaAsignada + " ya tiene una reservación en esa fecha y franja horaria (" + r.getTime() + ")"
                );
            }
        }
    }

    private boolean esReservaActivaActual(LocalDate fechaReserva, Mesa mesa) {
        return LocalDate.now().equals(fechaReserva) && "Libre".equalsIgnoreCase(mesa.getStatus());
    }

    private Reservacion construirReservacion(CrearReservaRequest req, LocalDate fechaReserva, String hora, String mesaAsignada) {
        String codigo = resolverCodigoReservaAutoritativo(req.code());
        String rawZona = req.zone() != null ? req.zone().trim() : "terraza";
        String zonaTexto = NOMBRES_ZONA.getOrDefault(rawZona.toLowerCase(), rawZona);
        String rawMotivo = req.occasion() != null ? req.occasion().trim() : "casual";
        String motivoTexto = NOMBRES_MOTIVO.getOrDefault(rawMotivo.toLowerCase(), rawMotivo);

        Reservacion r = new Reservacion();
        r.setCode(codigo);
        r.setName(req.name().trim());
        r.setPhone(req.phone() != null ? req.phone().trim() : "");
        r.setEmail(req.email() != null ? req.email().trim() : "");
        r.setDate(fechaReserva.toString());
        r.setTime(hora);
        r.setGuests(req.guests() != null && !req.guests().isBlank() ? req.guests().trim() : "2");
        r.setZone(zonaTexto);
        r.setTableNumber(mesaAsignada);
        r.setOccasion(motivoTexto);
        r.setNotes(req.notes() != null ? req.notes().trim() : "");
        r.setStatus("Pendiente");
        return r;
    }

    private String resolverCodigoReservaAutoritativo(String rawCode) {
        if (rawCode == null || rawCode.isBlank()) {
            return generarCodigoReservaUnico();
        }
        String norm = rawCode.trim().toUpperCase(Locale.ROOT);
        if (!norm.startsWith("#")) {
            norm = "#" + norm;
        }
        if (!CODIGO_RESERVA_PATTERN.matcher(norm).matches()) {
            throw new BusinessRuleException("Código de reservación inválido; debe iniciar con #INT- o #RES-");
        }
        if (reservacionRepository.findByCodigo(norm).isPresent()) {
            return generarCodigoReservaUnico();
        }
        return norm;
    }

    private void validarHorarioReserva(LocalDate fecha, String hora) {
        LocalTime lt;
        try {
            lt = LocalTime.parse(hora);
        } catch (Exception ex) {
            throw new BusinessRuleException("Formato de hora inválido (usa HH:mm)");
        }
        boolean esSabado = DayOfWeek.SATURDAY.equals(fecha.getDayOfWeek());
        LocalTime apertura = esSabado ? LocalTime.of(9, 0) : LocalTime.of(8, 0);
        LocalTime cierre = esSabado ? LocalTime.of(13, 0) : LocalTime.of(17, 30);
        if (lt.isBefore(apertura) || lt.isAfter(cierre)) {
            throw new BusinessRuleException(esSabado
                    ? "Los sábados atendemos de 09:00 AM a 01:00 PM"
                    : "De lunes a viernes atendemos de 08:00 AM a 05:30 PM");
        }
        if (fecha.equals(LocalDate.now()) && !lt.isAfter(LocalTime.now())) {
            throw new BusinessRuleException("La hora de reserva ya pasó para hoy");
        }
    }

    private String generarCodigoReservaUnico() {
        for (int i = 0; i < 10; i++) {
            String candidato = CodigoDocumentoFactory.generarCodigoReserva();
            if (reservacionRepository.findByCodigo(candidato).isEmpty()) {
                return candidato;
            }
        }
        throw new BusinessRuleException("No se pudo generar un código de reservación único; intenta nuevamente");
    }

    @Transactional
    public Reservacion cambiarEstadoReserva(String codigo, String nuevoEstado) {
        String norm = codigo.startsWith("#") ? codigo : "#" + codigo;
        consultarPorCodigo(norm);
        String estadoNormalizado = switch (nuevoEstado != null ? nuevoEstado.trim().toLowerCase() : "") {
            case "pendiente"  -> "Pendiente";
            case "confirmada" -> "Confirmada";
            case "en mesa"    -> "En Mesa";
            case "cancelada"  -> "Cancelada";
            default -> throw new BusinessRuleException("Estado de reservación inválido: " + nuevoEstado);
        };

        reservacionRepository.updateEstado(norm, estadoNormalizado);
        Reservacion actualizada = consultarPorCodigo(norm);
        sincronizarMesaSegunEstado(actualizada, estadoNormalizado);
        return actualizada;
    }

    private void sincronizarMesaSegunEstado(Reservacion reserva, String estadoNormalizado) {
        String nombreMesa = reserva.getTableNumber();
        if (nombreMesa == null || nombreMesa.isBlank()) {
            return;
        }
        if ("En Mesa".equals(estadoNormalizado)) {
            mesaRepository.updateEstadoYCliente(nombreMesa, "Ocupada", reserva.getName());
            return;
        }
        if ("Cancelada".equals(estadoNormalizado)) {
            liberarMesaSiCorresponde(reserva);
            return;
        }
        if ("Confirmada".equals(estadoNormalizado) && LocalDate.now().toString().equals(reserva.getDate())) {
            mesaRepository.findByNombre(nombreMesa)
                    .filter(m -> !"Ocupada".equalsIgnoreCase(m.getStatus()))
                    .ifPresent(m -> mesaRepository.updateEstadoYCliente(
                            nombreMesa, "Reservada", reserva.getName() + " (" + reserva.getTime() + ")"
                    ));
        }
    }

    @Transactional
    public void eliminarYLiberarReserva(String codigo) {
        String norm = codigo.startsWith("#") ? codigo : "#" + codigo;
        reservacionRepository.findByCodigo(norm).ifPresent(this::liberarMesaSiCorresponde);
        reservacionRepository.deleteByCodigo(norm);
    }

    private void liberarMesaSiCorresponde(Reservacion res) {
        String nombreMesa = res.getTableNumber();
        if (nombreMesa == null || nombreMesa.isBlank()) {
            return;
        }
        mesaRepository.findByNombre(nombreMesa).ifPresent(mesa -> {
            String guest = mesa.getGuest() != null ? mesa.getGuest() : "";
            boolean perteneceAReserva = res.getName() != null && guest.startsWith(res.getName());
            boolean reservadaHoy = LocalDate.now().toString().equals(res.getDate())
                    && "Reservada".equalsIgnoreCase(mesa.getStatus());
            if (perteneceAReserva || reservadaHoy) {
                mesaRepository.updateEstadoYCliente(nombreMesa, "Libre", "Disponible");
            }
        });
    }
}
