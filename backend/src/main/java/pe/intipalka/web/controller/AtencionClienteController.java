package pe.intipalka.web.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pe.intipalka.web.config.AdminAuthInterceptor;
import pe.intipalka.web.dto.ActualizarMetaDiariaRequest;
import pe.intipalka.web.dto.ApiResponse;
import pe.intipalka.web.dto.CrearMensajeContactoRequest;
import pe.intipalka.web.dto.CrearResenaRequest;
import pe.intipalka.web.dto.EnviarChatRequest;
import pe.intipalka.web.dto.MensajeChatResponse;
import pe.intipalka.web.dto.MensajeContactoResponse;
import pe.intipalka.web.dto.ResenaResponse;
import pe.intipalka.web.dto.SyncSnapshotDto;
import pe.intipalka.web.model.MensajeChat;
import pe.intipalka.web.model.MensajeContacto;
import pe.intipalka.web.model.Resena;
import pe.intipalka.web.service.AtencionClienteService;
import pe.intipalka.web.service.ReporteExcelService;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/**
 * CONTROLADOR MVC/REST: Consultas «Escríbenos», Reseñas, Chat en Vivo, Reportes y Sincronización Global.
 */
@RestController
@RequestMapping("/api/v1")
public class AtencionClienteController {

    private final AtencionClienteService service;
    private final ReporteExcelService reporteExcelService;

    public AtencionClienteController(
            AtencionClienteService service,
            ReporteExcelService reporteExcelService
    ) {
        this.service = service;
        this.reporteExcelService = reporteExcelService;
    }

    @GetMapping("/sync")
    public ResponseEntity<ApiResponse<SyncSnapshotDto>> sincronizarEstadoCompleto(HttpServletRequest httpRequest) {
        boolean esAdmin = httpRequest.getAttribute(AdminAuthInterceptor.ATTR_ADMIN_USER) != null;
        SyncSnapshotDto snapshot = esAdmin
                ? service.obtenerSnapshotCompleto()
                : service.obtenerSnapshotPublico();
        return ResponseEntity.ok(ApiResponse.exito("Estado sincronizado desde PostgreSQL", snapshot));
    }

    @PostMapping("/mensajes")
    public ResponseEntity<ApiResponse<MensajeContactoResponse>> crearMensaje(
            @Valid @RequestBody CrearMensajeContactoRequest body
    ) {
        MensajeContacto guardado = service.registrarMensajeContacto(
                body.name(),
                body.email(),
                body.message()
        );
        return ResponseEntity.ok(ApiResponse.exito("Consulta guardada en PostgreSQL", MensajeContactoResponse.from(guardado)));
    }

    @PatchMapping("/mensajes/{codigo}/toggle")
    public ResponseEntity<ApiResponse<Map<String, String>>> alternarMensaje(@PathVariable String codigo) {
        String nuevoEstado = service.alternarEstadoMensaje(codigo);
        return ResponseEntity.ok(ApiResponse.exito("Estado de consulta actualizado", Map.of("id", codigo, "status", nuevoEstado)));
    }

    @DeleteMapping("/mensajes/{codigo}")
    public ResponseEntity<ApiResponse<Void>> eliminarMensaje(@PathVariable String codigo) {
        service.eliminarMensaje(codigo);
        return ResponseEntity.ok(ApiResponse.exito("Consulta eliminada", null));
    }

    @PostMapping("/resenas")
    public ResponseEntity<ApiResponse<ResenaResponse>> crearResena(@Valid @RequestBody CrearResenaRequest body) {
        Resena creada = service.registrarResena(
                body.name(),
                body.dish() != null ? body.dish() : "",
                body.stars(),
                body.comment()
        );
        return ResponseEntity.ok(ApiResponse.exito("Reseña guardada en PostgreSQL", ResenaResponse.from(creada)));
    }

    @PatchMapping("/resenas/{codigo}/toggle")
    public ResponseEntity<ApiResponse<Map<String, Object>>> alternarResena(@PathVariable String codigo) {
        boolean publicada = service.alternarPublicacionResena(codigo);
        return ResponseEntity.ok(ApiResponse.exito("Visibilidad de reseña actualizada", Map.of("id", codigo, "published", publicada)));
    }

    @DeleteMapping("/resenas/{codigo}")
    public ResponseEntity<ApiResponse<Void>> eliminarResena(@PathVariable String codigo) {
        service.eliminarResena(codigo);
        return ResponseEntity.ok(ApiResponse.exito("Reseña eliminada", null));
    }

    @GetMapping("/chat")
    public ResponseEntity<ApiResponse<List<MensajeChatResponse>>> listarChat() {
        List<MensajeChatResponse> chat = service.listarChat().stream()
                .map(MensajeChatResponse::from)
                .toList();
        return ResponseEntity.ok(ApiResponse.exito(chat));
    }

    @PostMapping("/chat")
    public ResponseEntity<ApiResponse<MensajeChatResponse>> enviarMensajeChat(
            @Valid @RequestBody EnviarChatRequest body,
            HttpServletRequest httpRequest
    ) {
        String sender = body.sender();
        if ("admin".equalsIgnoreCase(sender) && httpRequest.getAttribute(AdminAuthInterceptor.ATTR_ADMIN_USER) == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(ApiResponse.error("Solo el administrador autenticado puede enviar mensajes como Admin"));
        }
        MensajeChat msg = service.registrarMensajeChat(
                sender,
                body.author(),
                body.text()
        );
        return ResponseEntity.ok(ApiResponse.exito("Mensaje de chat guardado", MensajeChatResponse.from(msg)));
    }

    @DeleteMapping("/chat")
    public ResponseEntity<ApiResponse<Void>> reiniciarChat() {
        service.reiniciarChat();
        return ResponseEntity.ok(ApiResponse.exito("Chat Box reiniciado en PostgreSQL", null));
    }

    @GetMapping("/reportes")
    public ResponseEntity<ApiResponse<Map<String, Object>>> obtenerReportes() {
        return ResponseEntity.ok(ApiResponse.exito(service.obtenerRankingYMetricas()));
    }

    @PutMapping("/reportes/meta-diaria")
    public ResponseEntity<ApiResponse<Map<String, BigDecimal>>> actualizarMetaDiaria(
            @Valid @RequestBody ActualizarMetaDiariaRequest body
    ) {
        BigDecimal goal = body.goal();
        service.actualizarMetaDiaria(goal);
        return ResponseEntity.ok(ApiResponse.exito("Meta diaria actualizada en PostgreSQL", Map.of("goal", goal)));
    }

    @GetMapping("/reportes/excel")
    public ResponseEntity<byte[]> descargarLibroExcel() throws java.io.IOException {
        byte[] bytes = reporteExcelService.construirLibroExcelBytes();
        return ResponseEntity.ok()
                .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"Reporte_Estadisticas_El_Intipalka.xlsx\"")
                .header(org.springframework.http.HttpHeaders.CONTENT_TYPE,
                        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
                .header(org.springframework.http.HttpHeaders.CONTENT_LENGTH,
                        String.valueOf(bytes.length))
                .header(org.springframework.http.HttpHeaders.CACHE_CONTROL,
                        "no-cache, no-store, must-revalidate")
                .body(bytes);
    }
}
