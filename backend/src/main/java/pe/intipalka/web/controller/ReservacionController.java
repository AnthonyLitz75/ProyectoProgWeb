package pe.intipalka.web.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pe.intipalka.web.config.AdminAuthInterceptor;
import pe.intipalka.web.dto.ActualizarMesaRequest;
import pe.intipalka.web.dto.ApiResponse;
import pe.intipalka.web.dto.CambiarEstadoReservaRequest;
import pe.intipalka.web.dto.CrearReservaRequest;
import pe.intipalka.web.dto.MesaResponse;
import pe.intipalka.web.dto.ReservacionPublicaResponse;
import pe.intipalka.web.dto.ReservacionResponse;
import pe.intipalka.web.model.Reservacion;
import pe.intipalka.web.service.ReservacionService;

import java.util.List;

/**
 * CONTROLADOR MVC/REST: Croquis en Vivo de 12 Mesas y Gestión de Reservaciones.
 */
@RestController
@RequestMapping("/api/v1")
public class ReservacionController {

    private final ReservacionService reservacionService;

    public ReservacionController(ReservacionService reservacionService) {
        this.reservacionService = reservacionService;
    }

    @GetMapping("/mesas")
    public ResponseEntity<ApiResponse<List<MesaResponse>>> listarMesas(HttpServletRequest httpRequest) {
        boolean esAdmin = httpRequest.getAttribute(AdminAuthInterceptor.ATTR_ADMIN_USER) != null;
        List<MesaResponse> mesas = reservacionService.listarMesas(esAdmin).stream()
                .map(MesaResponse::from)
                .toList();
        return ResponseEntity.ok(ApiResponse.exito(mesas));
    }

    @PatchMapping("/mesas/{nombreMesa}")
    public ResponseEntity<ApiResponse<List<MesaResponse>>> cambiarEstadoMesa(
            @PathVariable String nombreMesa,
            @Valid @RequestBody ActualizarMesaRequest body
    ) {
        reservacionService.actualizarEstadoMesa(
                nombreMesa,
                body.status(),
                body.guest() != null && !body.guest().isBlank() ? body.guest() : "Disponible"
        );
        List<MesaResponse> mesas = reservacionService.listarMesas(true).stream()
                .map(MesaResponse::from)
                .toList();
        return ResponseEntity.ok(ApiResponse.exito("Estado de mesa actualizado", mesas));
    }

    @GetMapping("/reservaciones")
    public ResponseEntity<ApiResponse<List<ReservacionResponse>>> listarReservaciones() {
        List<ReservacionResponse> reservas = reservacionService.listarReservaciones().stream()
                .map(ReservacionResponse::from)
                .toList();
        return ResponseEntity.ok(ApiResponse.exito(reservas));
    }

    @GetMapping("/reservaciones/{codigo}")
    public ResponseEntity<ApiResponse<Object>> consultarReserva(
            @PathVariable String codigo,
            HttpServletRequest httpRequest
    ) {
        boolean esAdmin = httpRequest.getAttribute(AdminAuthInterceptor.ATTR_ADMIN_USER) != null;
        Reservacion reserva = reservacionService.consultarPorCodigo(codigo);
        Object dto = esAdmin
                ? ReservacionResponse.from(reserva)
                : ReservacionPublicaResponse.from(reserva);
        return ResponseEntity.ok(ApiResponse.exito(dto));
    }

    @PostMapping("/reservaciones")
    public ResponseEntity<ApiResponse<ReservacionPublicaResponse>> crearReservacion(
            @Valid @RequestBody CrearReservaRequest request
    ) {
        reservacionService.validarFechaYHorario(request.date(), request.time());
        Reservacion creada = reservacionService.crearReservacion(request);
        return ResponseEntity.ok(ApiResponse.exito(
                "Reservación registrada en PostgreSQL",
                ReservacionPublicaResponse.from(creada)
        ));
    }

    @PatchMapping("/reservaciones/{codigo}/estado")
    public ResponseEntity<ApiResponse<ReservacionResponse>> cambiarEstadoReserva(
            @PathVariable String codigo,
            @Valid @RequestBody CambiarEstadoReservaRequest body
    ) {
        Reservacion actualizada = reservacionService.cambiarEstadoReserva(codigo, body.status());
        return ResponseEntity.ok(ApiResponse.exito(
                "Estado de reserva actualizado",
                ReservacionResponse.from(actualizada)
        ));
    }

    @DeleteMapping("/reservaciones/{codigo}")
    public ResponseEntity<ApiResponse<Void>> eliminarReserva(@PathVariable String codigo) {
        reservacionService.eliminarYLiberarReserva(codigo);
        return ResponseEntity.ok(ApiResponse.exito("Reserva eliminada y mesa liberada", null));
    }
}
