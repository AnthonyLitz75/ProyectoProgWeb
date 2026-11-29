package pe.intipalka.web.controller;

import jakarta.servlet.http.HttpServletRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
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

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AtencionClienteControllerTest {

    @Mock
    private AtencionClienteService service;

    @Mock
    private ReporteExcelService reporteExcelService;

    @Mock
    private HttpServletRequest httpRequest;

    private AtencionClienteController controller;

    @BeforeEach
    void setUp() {
        controller = new AtencionClienteController(service, reporteExcelService);
    }

    @Test
    void sincronizarEstadoCompleto_comoAdmin_retornaSnapshotCompleto() {
        SyncSnapshotDto snapshot = mock(SyncSnapshotDto.class);
        when(httpRequest.getAttribute(AdminAuthInterceptor.ATTR_ADMIN_USER)).thenReturn("admin");
        when(service.obtenerSnapshotCompleto()).thenReturn(snapshot);

        ResponseEntity<ApiResponse<SyncSnapshotDto>> res = controller.sincronizarEstadoCompleto(httpRequest);

        assertEquals(HttpStatus.OK, res.getStatusCode());
        assertNotNull(res.getBody());
        verify(service).obtenerSnapshotCompleto();
    }

    @Test
    void sincronizarEstadoCompleto_comoPublico_retornaSnapshotPublico() {
        SyncSnapshotDto snapshot = mock(SyncSnapshotDto.class);
        when(httpRequest.getAttribute(AdminAuthInterceptor.ATTR_ADMIN_USER)).thenReturn(null);
        when(service.obtenerSnapshotPublico()).thenReturn(snapshot);

        ResponseEntity<ApiResponse<SyncSnapshotDto>> res = controller.sincronizarEstadoCompleto(httpRequest);

        assertEquals(HttpStatus.OK, res.getStatusCode());
        assertNotNull(res.getBody());
        verify(service).obtenerSnapshotPublico();
    }

    @Test
    void crearMensaje_registraYRetornaOk() {
        CrearMensajeContactoRequest req = new CrearMensajeContactoRequest("Ana", "ana@mail.com", "Consulta de reserva");
        MensajeContacto guardado = new MensajeContacto();
        when(service.registrarMensajeContacto("Ana", "ana@mail.com", "Consulta de reserva")).thenReturn(guardado);

        ResponseEntity<ApiResponse<MensajeContactoResponse>> res = controller.crearMensaje(req);

        assertEquals(HttpStatus.OK, res.getStatusCode());
        assertNotNull(res.getBody());
        verify(service).registrarMensajeContacto("Ana", "ana@mail.com", "Consulta de reserva");
    }

    @Test
    void alternarMensaje_actualizaEstado() {
        when(service.alternarEstadoMensaje("MSG-01")).thenReturn("Respondido");

        ResponseEntity<ApiResponse<Map<String, String>>> res = controller.alternarMensaje("MSG-01");

        assertEquals(HttpStatus.OK, res.getStatusCode());
        assertNotNull(res.getBody());
        verify(service).alternarEstadoMensaje("MSG-01");
    }

    @Test
    void eliminarMensaje_eliminaYRetornaOk() {
        ResponseEntity<ApiResponse<Void>> res = controller.eliminarMensaje("MSG-01");

        assertEquals(HttpStatus.OK, res.getStatusCode());
        verify(service).eliminarMensaje("MSG-01");
    }

    @Test
    void crearResena_conPlatoYConPlatoNulo() {
        Resena creada = new Resena();
        when(service.registrarResena("Luis", "Lomo Saltado", 5, "Excelente")).thenReturn(creada);
        when(service.registrarResena("Eva", "", 4, "Muy bueno")).thenReturn(creada);

        ResponseEntity<ApiResponse<ResenaResponse>> res1 = controller.crearResena(
                new CrearResenaRequest("Luis", "Lomo Saltado", 5, "Excelente"));
        ResponseEntity<ApiResponse<ResenaResponse>> res2 = controller.crearResena(
                new CrearResenaRequest("Eva", null, 4, "Muy bueno"));

        assertEquals(HttpStatus.OK, res1.getStatusCode());
        assertEquals(HttpStatus.OK, res2.getStatusCode());
        verify(service).registrarResena("Luis", "Lomo Saltado", 5, "Excelente");
        verify(service).registrarResena("Eva", "", 4, "Muy bueno");
    }

    @Test
    void alternarResena_actualizaVisibilidad() {
        when(service.alternarPublicacionResena("RES-01")).thenReturn(true);

        ResponseEntity<ApiResponse<Map<String, Object>>> res = controller.alternarResena("RES-01");

        assertEquals(HttpStatus.OK, res.getStatusCode());
        verify(service).alternarPublicacionResena("RES-01");
    }

    @Test
    void eliminarResena_eliminaYRetornaOk() {
        ResponseEntity<ApiResponse<Void>> res = controller.eliminarResena("RES-01");

        assertEquals(HttpStatus.OK, res.getStatusCode());
        verify(service).eliminarResena("RES-01");
    }

    @Test
    void listarChat_retornaListaMapeada() {
        when(service.listarChat()).thenReturn(List.of(new MensajeChat()));

        ResponseEntity<ApiResponse<List<MensajeChatResponse>>> res = controller.listarChat();

        assertEquals(HttpStatus.OK, res.getStatusCode());
        assertNotNull(res.getBody());
        verify(service).listarChat();
    }

    @Test
    void enviarMensajeChat_comoAdminSinAutenticar_retorna401() {
        EnviarChatRequest req = new EnviarChatRequest("admin", "Admin", "Hola");
        when(httpRequest.getAttribute(AdminAuthInterceptor.ATTR_ADMIN_USER)).thenReturn(null);

        ResponseEntity<ApiResponse<MensajeChatResponse>> res = controller.enviarMensajeChat(req, httpRequest);

        assertEquals(HttpStatus.UNAUTHORIZED, res.getStatusCode());
        verifyNoInteractions(service);
    }

    @Test
    void enviarMensajeChat_comoAdminAutenticado_retornaOk() {
        EnviarChatRequest req = new EnviarChatRequest("admin", "Admin", "Bienvenido");
        when(httpRequest.getAttribute(AdminAuthInterceptor.ATTR_ADMIN_USER)).thenReturn("admin");
        when(service.registrarMensajeChat("admin", "Admin", "Bienvenido")).thenReturn(new MensajeChat());

        ResponseEntity<ApiResponse<MensajeChatResponse>> res = controller.enviarMensajeChat(req, httpRequest);

        assertEquals(HttpStatus.OK, res.getStatusCode());
        verify(service).registrarMensajeChat("admin", "Admin", "Bienvenido");
    }

    @Test
    void enviarMensajeChat_comoCliente_retornaOk() {
        EnviarChatRequest req = new EnviarChatRequest("cliente", "Carlos", "Hola");
        when(service.registrarMensajeChat("cliente", "Carlos", "Hola")).thenReturn(new MensajeChat());

        ResponseEntity<ApiResponse<MensajeChatResponse>> res = controller.enviarMensajeChat(req, httpRequest);

        assertEquals(HttpStatus.OK, res.getStatusCode());
        verify(service).registrarMensajeChat("cliente", "Carlos", "Hola");
    }

    @Test
    void reiniciarChat_reiniciaYRetornaOk() {
        ResponseEntity<ApiResponse<Void>> res = controller.reiniciarChat();

        assertEquals(HttpStatus.OK, res.getStatusCode());
        verify(service).reiniciarChat();
    }

    @Test
    void obtenerReportes_retornaMetricas() {
        when(service.obtenerRankingYMetricas()).thenReturn(Map.of("total", 10));

        ResponseEntity<ApiResponse<Map<String, Object>>> res = controller.obtenerReportes();

        assertEquals(HttpStatus.OK, res.getStatusCode());
        verify(service).obtenerRankingYMetricas();
    }

    @Test
    void actualizarMetaDiaria_guardaYRetornaOk() {
        BigDecimal meta = new BigDecimal("1500.00");
        ResponseEntity<ApiResponse<Map<String, BigDecimal>>> res = controller
                .actualizarMetaDiaria(new ActualizarMetaDiariaRequest(meta));

        assertEquals(HttpStatus.OK, res.getStatusCode());
        verify(service).actualizarMetaDiaria(meta);
    }

    @Test
    void descargarLibroExcel_retornaBytesYHeaders() throws Exception {
        byte[] excelBytes = new byte[] { 1, 2, 3, 4 };
        when(reporteExcelService.construirLibroExcelBytes()).thenReturn(excelBytes);

        ResponseEntity<byte[]> res = controller.descargarLibroExcel();

        assertEquals(HttpStatus.OK, res.getStatusCode());
        assertArrayEquals(excelBytes, res.getBody());
        assertEquals("attachment; filename=\"Reporte_Estadisticas_El_Intipalka.xlsx\"",
                res.getHeaders().getFirst(HttpHeaders.CONTENT_DISPOSITION));
        verify(reporteExcelService).construirLibroExcelBytes();
    }
}