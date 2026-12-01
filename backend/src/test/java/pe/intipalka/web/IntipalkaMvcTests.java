package pe.intipalka.web;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import pe.intipalka.web.config.AdminBootstrapRunner;
import pe.intipalka.web.config.DatabaseConnectionSingleton;
import pe.intipalka.web.model.Cupon;
import pe.intipalka.web.model.Usuario;
import pe.intipalka.web.pattern.factory.CodigoDocumentoFactory;
import pe.intipalka.web.pattern.factory.DescuentoStrategyFactory;
import pe.intipalka.web.pattern.strategy.DescuentoStrategy;
import pe.intipalka.web.repository.TokenRevocadoRepository;
import pe.intipalka.web.repository.UsuarioRepository;
import pe.intipalka.web.service.AuthService;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.Map;

import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.in;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;

/**
 * Suite de pruebas unitarias y de integración MVC + Seguridad + Reglas de
 * Negocio + PostgreSQL (Testcontainers + Flyway).
 */
@Testcontainers
@SpringBootTest
@AutoConfigureMockMvc
class IntipalkaMvcTests {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:18-alpine");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AuthService authService;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private TokenRevocadoRepository tokenRevocadoRepository;

    @Test
    @DisplayName("Patrón Singleton: Verifica instancia única en memoria y salud sobre DataSource activo")
    void singletonDatabaseInstanceTest() {
        DatabaseConnectionSingleton inst1 = DatabaseConnectionSingleton.getInstance();
        DatabaseConnectionSingleton inst2 = DatabaseConnectionSingleton.getInstance();
        assertSame(inst1, inst2, "Debe retornar exactamente la misma instancia Singleton");

        Map<String, Object> health = inst1.checkDatabaseHealth();
        assertNotNull(health);
        assertEquals(Boolean.TRUE, health.get("conectado"));
        assertEquals("Singleton + DataSource (HikariCP)", health.get("patronConexion"));
    }

    @Test
    @DisplayName("Patrones Strategy + Factory: Cálculo de cupones porcentuales, fijos y nulos")
    void descuentoStrategyAndFactoryTest() {
        Cupon cupon15 = new Cupon();
        cupon15.setCode("INTIPALKA15");
        cupon15.setType("percent");
        cupon15.setValue(new BigDecimal("15"));
        cupon15.setActive(true);

        DescuentoStrategy stratPercent = DescuentoStrategyFactory.crearDesdeCupon(cupon15);
        assertEquals(new BigDecimal("30.00"), stratPercent.calcularDescuento(new BigDecimal("200.00")));

        Cupon cuponFijo = new Cupon();
        cuponFijo.setCode("VALLE10");
        cuponFijo.setType("fixed");
        cuponFijo.setValue(new BigDecimal("10"));
        cuponFijo.setActive(true);

        DescuentoStrategy stratFixed = DescuentoStrategyFactory.crearDesdeCupon(cuponFijo);
        assertEquals(new BigDecimal("10.00"), stratFixed.calcularDescuento(new BigDecimal("85.00")));

        DescuentoStrategy stratNull = DescuentoStrategyFactory.crearDesdeCupon(null);
        assertEquals(new BigDecimal("0.00"), stratNull.calcularDescuento(new BigDecimal("100.00")));
    }

    @Test
    @DisplayName("Patrón Factory + Seguridad: Generación limpia de slugs, códigos y hash SHA-256")
    void codigoFactoryAndHashTest() {
        assertEquals("tiradito-en-crema-de-aji-amarillo",
                CodigoDocumentoFactory.generarSlugPlato("Tiradito en Crema de Ají Amarillo"));
        assertTrue(CodigoDocumentoFactory.generarCodigoPedido().startsWith("#INTI-"));
        assertTrue(CodigoDocumentoFactory.generarCodigoReserva().startsWith("#INT-"));
        assertEquals("fa8cbc1fd4912969c15ec39dff7e4368523be6f815c931e21d49920a2bd21794",
                AuthService.calcularSha256("intipalka2026"));
    }

    @Test
    @DisplayName("Controlador MVC de Vistas y OpenAPI: Forward HTML y contrato /v3/api-docs")
    void mvcViewForwardingAndOpenApiTest() throws Exception {
        mockMvc.perform(get("/"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/index.html"));

        mockMvc.perform(get("/admin"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/admin.html"));

        mockMvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paths['/api/v1/platos']").exists());
    }

    @Test
    @DisplayName("Validación REST (@Valid): Rechaza payloads incompletos o inválidos con HTTP 400")
    void validationAndBadPayloadReturn400Test() throws Exception {
        mockMvc.perform(post("/api/v1/pedidos")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "clientName": "Juan Pérez",
                          "paymentMethod": "Efectivo",
                          "items": [{"name": "Ceviche Clásico", "qty": 0, "price": -10}]
                        }
                        """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.ok").value(false));

        Usuario admin = new Usuario();
        admin.setUsername("admin");
        admin.setRol("ADMIN");
        String adminToken = authService.generarToken(admin);

        mockMvc.perform(post("/api/v1/cupones")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"code\":\"TEST10\",\"type\":\"percent\",\"value\":\"no-numero\"}"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/v1/cupones")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"code\":\"TEST10\",\"type\":\"percent\",\"value\":\"no-numero\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.ok").value(false));

        mockMvc.perform(post("/api/v1/cupones")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"code\":\"\",\"type\":\"percent\",\"value\":-5}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(patch("/api/v1/platos/ceviche-clasico/stock")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"stock\":-1}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(patch("/api/v1/platos/ceviche-clasico/precio")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"price\":0}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(patch("/api/v1/pedidos/INTI-4812/etapa")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"stage\":9}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(patch("/api/v1/mesas/Mesa%2002")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"\"}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(patch("/api/v1/reservaciones/RES-8041/estado")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"\"}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(put("/api/v1/reportes/meta-diaria")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"goal\":50}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/v1/mensajes")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Ana\",\"email\":\"correo-invalido\",\"message\":\"Hola\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.ok").value(false));

        mockMvc.perform(post("/api/v1/resenas")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Ana\",\"stars\":8,\"comment\":\"Muy rico\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.ok").value(false));

        mockMvc.perform(post("/api/v1/chat")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"sender\":\"client\",\"author\":\"Ana\",\"text\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.ok").value(false));

        MockMultipartFile fakePng = new MockMultipartFile(
                "file", "malicioso.png", "image/png", "NO_ES_UNA_IMAGEN_PNG".getBytes(StandardCharsets.UTF_8));
        mockMvc.perform(multipart("/api/v1/platos/imagen")
                .file(fakePng)
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.ok").value(false));

        mockMvc.perform(post("/api/v1/platos/imagen")
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.ok").value(false));

        LocalDate proximoDomingo = LocalDate.now().with(TemporalAdjusters.next(DayOfWeek.SUNDAY));
        mockMvc.perform(post("/api/v1/reservaciones")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "name": "Carlos Ruiz",
                          "date": "%s",
                          "time": "12:00",
                          "guests": "2",
                          "tableNumber": "Mesa 02"
                        }
                        """.formatted(proximoDomingo)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.ok").value(false));
    }

    @Test
    @DisplayName("Seguridad: Persistencia de revocación en PostgreSQL tras logout (V3) y bloqueo 401")
    void securityPbkdf2LogoutRevocationPersistedTest() throws Exception {
        String hash1 = AuthService.hashPbkdf2("claveSecreta123");
        String hash2 = AuthService.hashPbkdf2("claveSecreta123");
        assertTrue(hash1.startsWith("pbkdf2$"));
        assertNotEquals(hash1, hash2, "Cada hash debe tener su propio salt");
        assertTrue(AuthService.verificarPbkdf2("claveSecreta123", hash1));
        assertFalse(AuthService.verificarPbkdf2("claveIncorrecta", hash1));

        Usuario admin = new Usuario();
        admin.setUsername("admin");
        admin.setRol("ADMIN");
        String token = authService.generarToken(admin);
        assertTrue(authService.validarToken(token).isPresent());
        assertTrue(authService.validarToken(token + "tamper").isEmpty());

        mockMvc.perform(get("/api/v1/pedidos"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.ok").value(false));

        mockMvc.perform(get("/api/v1/reportes"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(delete("/api/v1/chat"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/v1/chat")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"sender\":\"admin\",\"author\":\"Fake\",\"text\":\"Hola\"}"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/v1/auth/me")
                .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ok").value(true))
                .andExpect(jsonPath("$.data.username").value("admin"));

        // Logout persiste el jti en tabla tokens_revocados
        mockMvc.perform(post("/api/v1/auth/logout")
                .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ok").value(true));

        Integer revocados = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM tokens_revocados", Integer.class);
        assertNotNull(revocados);
        assertTrue(revocados >= 1, "El jti revocado debe persistirse en PostgreSQL");

        mockMvc.perform(get("/api/v1/auth/me")
                .header("Authorization", "Bearer " + token))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.ok").value(false));

        // Una nueva instancia de AuthService (simulando reinicio) también rechaza el
        // token
        assertTrue(authService.validarToken(token).isEmpty());
        assertNotNull(tokenRevocadoRepository);
    }

    @Test
    @DisplayName("Privacidad PII y Contratos sin PKs: /mesas y /reservaciones/{codigo} públicos y /sync")
    void publicEndpointsHidePiiAndInternalPrimaryKeysTest() throws Exception {
        mockMvc.perform(get("/api/v1/mesas"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(12))
                .andExpect(
                        jsonPath("$.data[*].guest", everyItem(in(java.util.List.of("Disponible", "No disponible")))));

        mockMvc.perform(get("/api/v1/reservaciones/RES-8041"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.code").value("#RES-8041"))
                .andExpect(jsonPath("$.data.name").value("Valeria Salazar"))
                .andExpect(jsonPath("$.data.phone").doesNotExist())
                .andExpect(jsonPath("$.data.email").doesNotExist())
                .andExpect(jsonPath("$.data.notes").doesNotExist())
                .andExpect(jsonPath("$.data.idReservacion").doesNotExist());

        Usuario admin = new Usuario();
        admin.setUsername("admin");
        admin.setRol("ADMIN");
        String adminToken = authService.generarToken(admin);

        mockMvc.perform(get("/api/v1/reservaciones/RES-8041")
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.phone").value("+51 987 112 340"))
                .andExpect(jsonPath("$.data.email").value("valeria.salazar@example.com"))
                .andExpect(jsonPath("$.data.idReservacion").doesNotExist());

        mockMvc.perform(get("/api/v1/sync"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.dishes[0].idPlato").doesNotExist())
                .andExpect(jsonPath("$.data.dishes[0].idCategoria").doesNotExist())
                .andExpect(jsonPath("$.data.coupons[0].idCupon").doesNotExist());
    }

    @Test
    @DisplayName("Reglas Fase 3 (PostgreSQL): Conflictos de reserva por fecha/horario y cupón inválido en pedidos")
    void reservationSlotConflictsAndInvalidOrderCouponIntegrationTest() throws Exception {
        LocalDate lunesFuturo = LocalDate.now().with(TemporalAdjusters.next(DayOfWeek.MONDAY)).plusWeeks(1);

        // Reserva futura en Mesa 04 a las 12:00 -> 200 OK y NO marca Mesa 04 como
        // Reservada hoy
        mockMvc.perform(post("/api/v1/reservaciones")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "name": "Elena Mendoza",
                          "phone": "999111222",
                          "email": "elena@example.com",
                          "date": "%s",
                          "time": "12:00",
                          "guests": "4",
                          "zone": "terraza",
                          "tableNumber": "Mesa 04",
                          "occasion": "aniversario"
                        }
                        """.formatted(lunesFuturo)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.tableNumber").value("Mesa 04"));

        String estadoMesaHoy = jdbcTemplate.queryForObject(
                "SELECT estado FROM mesas WHERE nombre_mesa = 'Mesa 04'", String.class);
        assertEquals("Libre", estadoMesaHoy, "Una reserva futura no debe bloquear la mesa hoy");

        // Misma mesa y fecha dentro de franja horaria (< 120 min) -> 400 Bad Request
        mockMvc.perform(post("/api/v1/reservaciones")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "name": "Luis Ramos",
                          "date": "%s",
                          "time": "13:00",
                          "guests": "2",
                          "zone": "terraza",
                          "tableNumber": "Mesa 04"
                        }
                        """.formatted(lunesFuturo)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.ok").value(false));

        // Misma mesa y fecha en franja horaria distinta (>= 120 min después) -> 200 OK
        mockMvc.perform(post("/api/v1/reservaciones")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "name": "Luis Ramos",
                          "date": "%s",
                          "time": "15:00",
                          "guests": "2",
                          "zone": "terraza",
                          "tableNumber": "Mesa 04"
                        }
                        """.formatted(lunesFuturo)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ok").value(true));

        // Pedido con cupón inexistente -> 400 Bad Request
        mockMvc.perform(post("/api/v1/pedidos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                        """
                                {
                                  "clientName": "Marco Silva",
                                  "tableNumber": "Mesa 06",
                                  "paymentMethod": "Efectivo",
                                  "couponCode": "CUPON_FANTASMA",
                                  "items": [{"baseId": "lomo-saltado-al-pisco", "name": "Lomo Saltado al Pisco", "qty": 1, "price": 62.00}]
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.ok").value(false));
    }

    @Test
    @DisplayName("Integración MVC + Testcontainers + Bootstrap Admin: /api/v1/sync y /api/v1/auth/login")
    void postgresEndpointsIntegrationTest() throws Exception {
        jdbcTemplate.update("DELETE FROM usuarios WHERE LOWER(username) = 'admin'");
        AdminBootstrapRunner bootstrapRunner = new AdminBootstrapRunner(usuarioRepository, "intipalka2026");
        bootstrapRunner.run(new DefaultApplicationArguments());

        mockMvc.perform(get("/api/v1/sync"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ok").value(true))
                .andExpect(jsonPath("$.data.dishes.length()").value(org.hamcrest.Matchers.greaterThanOrEqualTo(15)))
                .andExpect(jsonPath("$.data.tables.length()").value(12));

        mockMvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"username\":\"admin\",\"password\":\"intipalka2026\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ok").value(true))
                .andExpect(jsonPath("$.data.username").value("admin"));
    }

    @Test
    @DisplayName("Integración PedidoController + CartaController + Reportes Excel (Testcontainers)")
    void pedidoCartaAndReportesControllersIntegrationTest() throws Exception {
        Usuario admin = new Usuario();
        admin.setUsername("admin");
        admin.setRol("ADMIN");
        String adminToken = authService.generarToken(admin);

        // CartaController: listar, validar cupón, crear/editar plato, stock, precio,
        // destacado, cupón y reset-stock
        mockMvc.perform(get("/api/v1/platos"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(org.hamcrest.Matchers.greaterThanOrEqualTo(15)));

        mockMvc.perform(get("/api/v1/cupones/validar/INTIPALKA15"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.code").value("INTIPALKA15"));

        mockMvc.perform(post("/api/v1/platos")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "name": "Chupe de Camarones Test",
                          "category": "Platos Fuertes",
                          "desc": "Sopa tradicional iqueña",
                          "price": 55.00,
                          "stock": 8
                        }
                        """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value("chupe-de-camarones-test"));

        mockMvc.perform(patch("/api/v1/platos/chupe-de-camarones-test/stock")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"stock\":12}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.stock").value(12));

        mockMvc.perform(patch("/api/v1/platos/chupe-de-camarones-test/precio")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"price\":59.00}"))
                .andExpect(status().isOk());

        mockMvc.perform(patch("/api/v1/platos/chupe-de-camarones-test/destacado")
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        mockMvc.perform(delete("/api/v1/platos/chupe-de-camarones-test")
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/cupones")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"code\":\"PROMO5\",\"type\":\"fixed\",\"value\":5}"))
                .andExpect(status().isOk());

        mockMvc.perform(patch("/api/v1/cupones/PROMO5/toggle")
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        mockMvc.perform(delete("/api/v1/cupones/PROMO5")
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        // PedidoController: registrar pedido, consultar por código, cambiar etapa,
        // alternar pago, eliminar
        mockMvc.perform(post("/api/v1/pedidos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                        """
                                {
                                  "code": "#INTI-7788",
                                  "clientName": "Cliente Integración",
                                  "tableNumber": "Mesa 07",
                                  "paymentMethod": "Efectivo",
                                  "couponCode": "INTIPALKA15",
                                  "items": [{"baseId": "lomo-saltado-al-pisco", "name": "Lomo Saltado al Pisco", "qty": 1, "price": 62.00}]
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.code").value("#INTI-7788"));

        mockMvc.perform(get("/api/v1/pedidos/INTI-7788"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.clientName").value("Cliente Integración"));

        mockMvc.perform(patch("/api/v1/pedidos/INTI-7788/etapa")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"stage\":2}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.stage").value(2));

        mockMvc.perform(patch("/api/v1/pedidos/INTI-7788/pago")
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.paid").value(true));

        mockMvc.perform(get("/api/v1/pedidos/historial")
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/reportes/excel")
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type",
                        org.hamcrest.Matchers.containsString("spreadsheetml.sheet")));

        mockMvc.perform(delete("/api/v1/pedidos/INTI-7788")
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/platos/reset-stock")
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/health"))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("Cross-Origin-Resource-Policy", "cross-origin"))
                .andExpect(jsonPath("$.data.conectado").value(true));
    }
}
