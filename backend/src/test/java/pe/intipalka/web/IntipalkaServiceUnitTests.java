package pe.intipalka.web;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.env.MockEnvironment;
import pe.intipalka.web.config.AdminAuthInterceptor;
import pe.intipalka.web.config.WebMvcConfig;
import pe.intipalka.web.dto.CrearPedidoRequest;
import pe.intipalka.web.dto.CrearReservaRequest;
import pe.intipalka.web.dto.LoginRequest;
import pe.intipalka.web.dto.LoginResponse;
import pe.intipalka.web.exception.BusinessRuleException;
import pe.intipalka.web.exception.GlobalExceptionHandler;
import pe.intipalka.web.model.Cupon;
import pe.intipalka.web.model.Mesa;
import pe.intipalka.web.model.Pedido;
import pe.intipalka.web.model.Plato;
import pe.intipalka.web.model.Reservacion;
import pe.intipalka.web.model.Usuario;
import pe.intipalka.web.repository.CuponRepository;
import pe.intipalka.web.repository.MesaRepository;
import pe.intipalka.web.repository.PedidoRepository;
import pe.intipalka.web.repository.PlatoRepository;
import pe.intipalka.web.repository.ReservacionRepository;
import pe.intipalka.web.repository.TokenRevocadoRepository;
import pe.intipalka.web.repository.UsuarioRepository;
import pe.intipalka.web.service.AuthService;
import pe.intipalka.web.service.CartaService;
import pe.intipalka.web.service.PedidoService;
import pe.intipalka.web.service.ReservacionService;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/**
 * Pruebas unitarias aisladas de la capa de Servicios con Mockito (sin dependencia de PostgreSQL activo).
 */
@ExtendWith(MockitoExtension.class)
class IntipalkaServiceUnitTests {

    @Mock private PedidoRepository pedidoRepository;
    @Mock private MesaRepository mesaRepository;
    @Mock private CuponRepository cuponRepository;
    @Mock private PlatoRepository platoRepository;
    @Mock private ReservacionRepository reservacionRepository;
    @Mock private UsuarioRepository usuarioRepository;
    @Mock private TokenRevocadoRepository tokenRevocadoRepository;

    @Test
    @DisplayName("PedidoService: Ignora precio manipulado del cliente, valida stock y calcula total autoritativo")
    void registrarPedidoCalculaPrecioAutoritativoYDescuentoTest() {
        PedidoService service = new PedidoService(
                pedidoRepository, mesaRepository, cuponRepository, platoRepository
        );

        Plato lomo = new Plato();
        lomo.setIdPlato(5);
        lomo.setId("lomo-saltado-al-pisco");
        lomo.setName("Lomo Saltado al Pisco");
        lomo.setPrice(new BigDecimal("62.00"));
        lomo.setStock(10);

        Cupon cupon = new Cupon();
        cupon.setIdCupon(1);
        cupon.setCode("INTIPALKA15");
        cupon.setType("percent");
        cupon.setValue(new BigDecimal("15.00"));
        cupon.setActive(true);

        Mesa mesa4 = new Mesa(4, "Mesa 04", "Terraza Viñedos", 4, "Libre", "Disponible");
        mesa4.setIdMesa(4);

        when(platoRepository.findBySlug("lomo-saltado-al-pisco")).thenReturn(Optional.of(lomo));
        when(platoRepository.findStockActualForUpdate(5)).thenReturn(Optional.of(10));
        when(cuponRepository.findByCodigo("INTIPALKA15")).thenReturn(Optional.of(cupon));
        when(mesaRepository.findByNombre("Mesa 04")).thenReturn(Optional.of(mesa4));
        when(pedidoRepository.save(any(Pedido.class), eq(4), eq(1)))
                .thenAnswer(inv -> inv.getArgument(0));

        CrearPedidoRequest req = new CrearPedidoRequest(
                "#INTI-990011",
                "Lucía Paredes",
                "Mesa 04",
                "Efectivo",
                "",
                "INTIPALKA15",
                List.of(new CrearPedidoRequest.ItemPedidoDto(
                        "lomo-saltado-al-pisco",
                        "Lomo Saltado al Pisco",
                        1,
                        new BigDecimal("0.01"),
                        "Porción Grande • Sin picante"
                ))
        );

        Pedido resultado = service.registrarPedido(req);

        assertEquals(new BigDecimal("76.00"), resultado.getItems().get(0).getPrice());
        assertEquals(new BigDecimal("11.40"), resultado.getDiscountAmount());
        assertEquals(new BigDecimal("64.60"), resultado.getTotal());
        verify(cuponRepository).incrementarUso(1);
        verify(mesaRepository).updateEstadoYCliente(eq("Mesa 04"), eq("Ocupada"), contains("Lucía Paredes"));
    }

    @Test
    @DisplayName("PedidoService: Rechaza pedido cuando no hay stock suficiente en BD")
    void registrarPedidoRechazaStockInsuficienteTest() {
        PedidoService service = new PedidoService(
                pedidoRepository, mesaRepository, cuponRepository, platoRepository
        );

        Plato ceviche = new Plato();
        ceviche.setIdPlato(1);
        ceviche.setId("ceviche-clasico");
        ceviche.setName("Ceviche Clásico");
        ceviche.setPrice(new BigDecimal("48.00"));
        ceviche.setStock(2);

        when(platoRepository.findBySlug("ceviche-clasico")).thenReturn(Optional.of(ceviche));
        when(platoRepository.findStockActualForUpdate(1)).thenReturn(Optional.of(2));

        CrearPedidoRequest req = new CrearPedidoRequest(
                null, "Pedro", "Mesa 02", "Efectivo", "", "",
                List.of(new CrearPedidoRequest.ItemPedidoDto("ceviche-clasico", "Ceviche Clásico", 5, new BigDecimal("48.00"), ""))
        );

        assertThrows(BusinessRuleException.class, () -> service.registrarPedido(req));
        verify(pedidoRepository, never()).save(any(), any(), any());
    }

    @Test
    @DisplayName("PedidoService: Rechaza cupón inexistente/inactivo y código inválido, y protege ocupante actual al liberar mesa")
    void registrarPedidoRechazaCuponInvalidoYProtegeOcupanteMesaTest() {
        PedidoService service = new PedidoService(
                pedidoRepository, mesaRepository, cuponRepository, platoRepository
        );

        Plato lomo = new Plato();
        lomo.setIdPlato(5);
        lomo.setId("lomo-saltado-al-pisco");
        lomo.setName("Lomo Saltado al Pisco");
        lomo.setPrice(new BigDecimal("62.00"));
        lomo.setStock(10);

        when(platoRepository.findBySlug("lomo-saltado-al-pisco")).thenReturn(Optional.of(lomo));
        when(platoRepository.findStockActualForUpdate(5)).thenReturn(Optional.of(10));
        when(cuponRepository.findByCodigo("NOEXISTE")).thenReturn(Optional.empty());

        CrearPedidoRequest reqInexistente = new CrearPedidoRequest(
                null, "Pedro", "Mesa 02", "Efectivo", "", "NOEXISTE",
                List.of(new CrearPedidoRequest.ItemPedidoDto("lomo-saltado-al-pisco", "Lomo Saltado al Pisco", 1, new BigDecimal("62.00"), ""))
        );
        assertThrows(BusinessRuleException.class, () -> service.registrarPedido(reqInexistente));

        Cupon inactivo = new Cupon();
        inactivo.setIdCupon(2);
        inactivo.setCode("EXPIRADO10");
        inactivo.setType("fixed");
        inactivo.setValue(new BigDecimal("10.00"));
        inactivo.setActive(false);
        when(cuponRepository.findByCodigo("EXPIRADO10")).thenReturn(Optional.of(inactivo));

        CrearPedidoRequest reqInactivo = new CrearPedidoRequest(
                null, "Pedro", "Mesa 02", "Efectivo", "", "EXPIRADO10",
                List.of(new CrearPedidoRequest.ItemPedidoDto("lomo-saltado-al-pisco", "Lomo Saltado al Pisco", 1, new BigDecimal("62.00"), ""))
        );
        assertThrows(BusinessRuleException.class, () -> service.registrarPedido(reqInactivo));

        CrearPedidoRequest reqCodigoInvalido = new CrearPedidoRequest(
                "HACK-001", "Pedro", "Mesa 02", "Efectivo", "", "",
                List.of(new CrearPedidoRequest.ItemPedidoDto("lomo-saltado-al-pisco", "Lomo Saltado al Pisco", 1, new BigDecimal("62.00"), ""))
        );
        assertThrows(BusinessRuleException.class, () -> service.registrarPedido(reqCodigoInvalido));
        verify(pedidoRepository, never()).save(any(), any(), any());

        // Al eliminar un pedido anterior de Mesa 02, si hoy la ocupa otro pedido, NO debe liberarla
        Pedido viejo = new Pedido();
        viejo.setCode("#INTI-1001");
        viejo.setTableNumber("Mesa 02");
        Mesa mesaConOtroCliente = new Mesa(2, "Mesa 02", "Terraza Viñedos", 2, "Ocupada", "María (#INTI-9999)");

        when(pedidoRepository.findByCodigo("#INTI-1001")).thenReturn(Optional.of(viejo));
        when(mesaRepository.findByNombre("Mesa 02")).thenReturn(Optional.of(mesaConOtroCliente));

        service.eliminarYLiberarMesa("#INTI-1001");
        verify(mesaRepository, never()).updateEstadoYCliente(anyString(), eq("Libre"), anyString());
        verify(pedidoRepository).deleteByCodigo("#INTI-1001");
    }

    @Test
    @DisplayName("AuthService: Autentica hash SHA-256 heredado, migra a PBKDF2 y persiste revocación jti")
    void autenticarMigraHashLegacyYRevocaEnRepositorioTest() {
        AuthService authService = new AuthService(
                usuarioRepository,
                tokenRevocadoRepository,
                "clave-secreta-pruebas-intipalka-32bytes"
        );

        Usuario admin = new Usuario();
        admin.setIdUsuario(1);
        admin.setUsername("admin");
        admin.setNombreCompleto("Administrador");
        admin.setEmail("admin@hotelvinasqueirolo.com");
        admin.setRol("ADMIN");
        admin.setActivo(true);
        admin.setPasswordHash(AuthService.calcularSha256("intipalka2026"));

        when(usuarioRepository.findActiveByUsername("admin")).thenReturn(Optional.of(admin));

        LoginResponse session = authService.autenticar(new LoginRequest("admin", "intipalka2026"));
        assertNotNull(session.token());
        assertEquals("admin", session.username());
        assertTrue(authService.validarToken(session.token()).isPresent());

        ArgumentCaptor<String> hashCaptor = ArgumentCaptor.forClass(String.class);
        verify(usuarioRepository).actualizarPasswordHash(eq(1), hashCaptor.capture());
        assertTrue(hashCaptor.getValue().startsWith("pbkdf2$"));
        assertTrue(AuthService.verificarPbkdf2("intipalka2026", hashCaptor.getValue()));

        authService.revocarToken(session.token());
        verify(tokenRevocadoRepository).revocar(anyString(), any(Instant.class));
        when(tokenRevocadoRepository.estaRevocado(anyString())).thenReturn(true);
        assertTrue(authService.validarToken(session.token()).isEmpty());
    }

    @Test
    @DisplayName("ReservacionService: Valida conflictos por mesa/fecha/franja y no bloquea mesa hoy para reservas futuras")
    void crearReservacionValidaConflictosYNoBloqueaMesaFuturaTest() {
        ReservacionService service = new ReservacionService(reservacionRepository, mesaRepository);

        LocalDate proximoLunes = LocalDate.now().with(TemporalAdjusters.next(DayOfWeek.MONDAY));
        Mesa mesa2 = new Mesa(2, "Mesa 02", "Terraza Viñedos", 2, "Libre", "Disponible");
        mesa2.setIdMesa(2);

        Reservacion existente = new Reservacion();
        existente.setCode("#INT-50001");
        existente.setDate(proximoLunes.toString());
        existente.setTime("12:00");
        existente.setTableNumber("Mesa 02");
        existente.setStatus("Confirmada");

        when(mesaRepository.findByNombreForUpdate("Mesa 02")).thenReturn(Optional.of(mesa2));
        when(reservacionRepository.findActivasPorMesaYFecha("Mesa 02", proximoLunes)).thenReturn(List.of(existente));

        CrearReservaRequest reqConflicto = new CrearReservaRequest(
                null, "Ana Torres", "999888777", "ana@correo.com",
                proximoLunes.toString(), "13:00", "2", "terraza", "Mesa 02", "casual", ""
        );

        assertThrows(BusinessRuleException.class, () -> service.crearReservacion(reqConflicto));
        verify(reservacionRepository, never()).save(any(), any(), any());

        // Reserva futura en franja libre (15:30) sí procede y NO marca la mesa como Reservada hoy
        when(reservacionRepository.findZonaIdByTexto(anyString())).thenReturn(1);
        when(reservacionRepository.save(any(Reservacion.class), eq(1), eq(2)))
                .thenAnswer(inv -> inv.getArgument(0));

        CrearReservaRequest reqFuturaValida = new CrearReservaRequest(
                null, "Ana Torres", "999888777", "ana@correo.com",
                proximoLunes.toString(), "15:30", "2", "terraza", "Mesa 02", "casual", ""
        );
        Reservacion creada = service.crearReservacion(reqFuturaValida);
        assertEquals("Pendiente", creada.getStatus());
        verify(mesaRepository, never()).updateEstadoYCliente(anyString(), anyString(), anyString());
    }

    @Test
    @DisplayName("CartaService: Rechaza cupones porcentuales mayores al 100%")
    void guardarCuponPorcentajeMayorA100FallaTest() {
        CartaService service = new CartaService(platoRepository, cuponRepository);
        assertThrows(BusinessRuleException.class,
                () -> service.guardarCupon("MEGA150", "percent", new BigDecimal("150")));
        verify(cuponRepository, never()).saveOrUpdate(any());
    }

    @Test
    @DisplayName("GlobalExceptionHandler: Responde ProblemDetail RFC 9457 sin filtrar ex.getMessage()")
    void handleUnexpectedOcultaDetallesInternosTest() {
        GlobalExceptionHandler handler = new GlobalExceptionHandler();
        ResponseEntity<ProblemDetail> response = handler.handleUnexpected(
                new IllegalStateException("Detalle técnico sensible: tabla usuarios bloqueada")
        );

        assertEquals(HttpStatus.INTERNAL_SERVER_ERROR, response.getStatusCode());
        ProblemDetail body = response.getBody();
        assertNotNull(body);
        assertEquals(500, body.getStatus());
        assertEquals("Error interno del servidor", body.getTitle());
        assertEquals("Error interno del servidor", body.getDetail());
        assertFalse(body.getDetail().contains("Detalle técnico sensible"));
    }

    @Test
    @DisplayName("Perfil prod: Exige AUTH_SECRET >= 32 caracteres y CORS explícito sin comodines")
    void prodProfileRejectsWeakSecretsAndWildcardCorsTest() {
        MockEnvironment prodEnv = new MockEnvironment().withProperty("spring.profiles.active", "prod");
        prodEnv.setActiveProfiles("prod");

        assertThrows(IllegalStateException.class,
                () -> new AuthService(usuarioRepository, tokenRevocadoRepository, "secreto-corto", prodEnv));

        AdminAuthInterceptor interceptor = mock(AdminAuthInterceptor.class);
        assertThrows(IllegalStateException.class,
                () -> new WebMvcConfig(interceptor, new String[]{"http://localhost:*"}, prodEnv));
    }
}
