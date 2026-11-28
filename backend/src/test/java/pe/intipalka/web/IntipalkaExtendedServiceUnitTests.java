package pe.intipalka.web;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import pe.intipalka.web.dto.CrearReservaRequest;
import pe.intipalka.web.dto.MesaResponse;
import pe.intipalka.web.dto.PedidoResponse;
import pe.intipalka.web.dto.PlatoRequest;
import pe.intipalka.web.dto.PlatoResponse;
import pe.intipalka.web.dto.SyncSnapshotDto;
import pe.intipalka.web.exception.BusinessRuleException;
import pe.intipalka.web.exception.ResourceNotFoundException;
import pe.intipalka.web.model.Cupon;
import pe.intipalka.web.model.MensajeChat;
import pe.intipalka.web.model.MensajeContacto;
import pe.intipalka.web.model.Mesa;
import pe.intipalka.web.model.Plato;
import pe.intipalka.web.model.Resena;
import pe.intipalka.web.model.Reservacion;
import pe.intipalka.web.repository.AtencionClienteRepository;
import pe.intipalka.web.repository.CuponRepository;
import pe.intipalka.web.repository.MesaRepository;
import pe.intipalka.web.repository.PlatoRepository;
import pe.intipalka.web.repository.ReservacionRepository;
import pe.intipalka.web.service.AtencionClienteService;
import pe.intipalka.web.service.CartaService;
import pe.intipalka.web.service.PedidoService;
import pe.intipalka.web.service.ReporteExcelService;
import pe.intipalka.web.service.ReservacionService;

import java.io.ByteArrayInputStream;
import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class IntipalkaExtendedServiceUnitTests {

    @Mock private PlatoRepository platoRepository;
    @Mock private CuponRepository cuponRepository;
    @Mock private AtencionClienteRepository atencionRepo;
    @Mock private CartaService cartaService;
    @Mock private PedidoService pedidoService;
    @Mock private ReservacionService reservacionService;
    @Mock private ReservacionRepository reservacionRepository;
    @Mock private MesaRepository mesaRepository;
    @Mock private AtencionClienteService mockAtencionService;

    @Test
    @DisplayName("CartaService: CRUD de platos, stock, precios, destacado y cupones")
    void cartaServiceFullWorkflowTest() {
        CartaService service = new CartaService(platoRepository, cuponRepository);

        Plato existente = new Plato();
        existente.setId("ceviche-clasico");
        existente.setName("Ceviche Clásico");
        existente.setStock(8);
        existente.setImg("assets/images/cevichee.jpg");
        existente.setFeatured(true);
        existente.setBaseCatalog(true);

        when(platoRepository.findAllActivos()).thenReturn(List.of(existente));
        when(platoRepository.findBySlug("ceviche-clasico")).thenReturn(Optional.of(existente));
        when(platoRepository.findCategoriaIdByNombre("Entradas")).thenReturn(1);
        when(platoRepository.saveOrUpdate(any(Plato.class))).thenAnswer(inv -> inv.getArgument(0));
        when(platoRepository.toggleDestacadoChef("ceviche-clasico")).thenReturn(false);

        assertEquals(1, service.listarPlatosActivos().size());

        Plato saved = service.guardarOActualizarPlato(new PlatoRequest(
                "ceviche-clasico", "Ceviche Clásico", new BigDecimal("49.00"), "Entradas",
                "Pesca fresca del día", null, null
        ));
        assertEquals("ceviche-clasico", saved.getId());
        assertEquals(8, saved.getStock());

        service.actualizarStock("ceviche-clasico", 12);
        verify(platoRepository).updateStock("ceviche-clasico", 12);
        assertThrows(BusinessRuleException.class, () -> service.actualizarStock("ceviche-clasico", -1));

        service.actualizarPrecio("ceviche-clasico", new BigDecimal("52.00"));
        verify(platoRepository).updatePrecio("ceviche-clasico", new BigDecimal("52.00"));
        assertThrows(BusinessRuleException.class, () -> service.actualizarPrecio("ceviche-clasico", BigDecimal.ZERO));

        assertFalse(service.alternarRecomendacionChef("ceviche-clasico"));
        service.eliminarPlato("ceviche-clasico");
        verify(platoRepository).softDeleteBySlug("ceviche-clasico");
        service.restaurarStockInicial();
        verify(platoRepository).restaurarStockInicial();

        when(platoRepository.findBySlug("no-existe")).thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class, () -> service.actualizarStock("no-existe", 5));

        Cupon c = new Cupon();
        c.setCode("VALLE10");
        c.setType("fixed");
        c.setValue(new BigDecimal("10.00"));
        c.setActive(true);
        when(cuponRepository.findByCodigo("VALLE10")).thenReturn(Optional.of(c));
        when(cuponRepository.saveOrUpdate(any(Cupon.class))).thenAnswer(inv -> inv.getArgument(0));
        when(cuponRepository.toggleActivo("VALLE10")).thenReturn(false);

        assertEquals("VALLE10", service.validarCuponActivo("VALLE10").getCode());
        Cupon nuevo = service.guardarCupon(" valle10 ", "fixed", new BigDecimal("10.00"));
        assertEquals("VALLE10", nuevo.getCode());
        assertFalse(service.alternarCupon("VALLE10"));
        service.eliminarCupon("VALLE10");
        verify(cuponRepository).deleteByCodigo("VALLE10");

        c.setActive(false);
        assertThrows(BusinessRuleException.class, () -> service.validarCuponActivo("VALLE10"));
    }

    @Test
    @DisplayName("AtencionClienteService: Mensajes, reseñas, chat, meta diaria y snapshots público/completo")
    void atencionClienteServiceWorkflowTest() {
        AtencionClienteService service = new AtencionClienteService(
                atencionRepo, cartaService, pedidoService, reservacionService, false
        );

        when(atencionRepo.saveMensaje(any())).thenAnswer(inv -> inv.getArgument(0));
        when(atencionRepo.toggleEstadoMensaje("#MSJ-1")).thenReturn("Respondido");
        when(atencionRepo.saveResena(any())).thenAnswer(inv -> inv.getArgument(0));
        when(atencionRepo.togglePublicadaResena("#REV-1")).thenReturn(false);
        when(atencionRepo.saveChat(any())).thenAnswer(inv -> inv.getArgument(0));
        when(atencionRepo.getMetaDiariaVentas()).thenReturn(new BigDecimal("1500.00"));
        when(atencionRepo.obtenerKpisDashboard()).thenReturn(Map.of("pedidos_activos", 2));
        when(atencionRepo.obtenerRankingDemandaPlatos()).thenReturn(List.of());

        MensajeContacto msg = service.registrarMensajeContacto("Ana", "ana@example.com", "Consulta de reserva");
        assertEquals("Pendiente", msg.getStatus());
        assertEquals("Respondido", service.alternarEstadoMensaje("MSJ-1"));
        service.eliminarMensaje("MSJ-1");
        verify(atencionRepo).deleteMensaje("#MSJ-1");
        assertThrows(BusinessRuleException.class, () -> service.registrarMensajeContacto("", "a@b.pe", "hola"));

        Resena rev = service.registrarResena("Carlos", "", 6, "Excelente servicio");
        assertEquals(5, rev.getStars());
        assertEquals("Comensal El Intipalka", rev.getDish());
        assertFalse(service.alternarPublicacionResena("REV-1"));
        service.eliminarResena("REV-1");
        verify(atencionRepo).deleteResena("#REV-1");

        MensajeChat chat = service.registrarMensajeChat("admin", "Admin", "Bienvenido");
        assertEquals("admin", chat.getSender());
        service.reiniciarChat();
        verify(atencionRepo).reiniciarChat();
        assertThrows(BusinessRuleException.class, () -> service.registrarMensajeChat("client", "Ana", " "));

        service.actualizarMetaDiaria(new BigDecimal("2000.00"));
        verify(atencionRepo).updateMetaDiariaVentas(new BigDecimal("2000.00"));
        assertThrows(BusinessRuleException.class, () -> service.actualizarMetaDiaria(new BigDecimal("50")));
        assertEquals(new BigDecimal("1500.00"), service.obtenerRankingYMetricas().get("dailySalesGoal"));

        Cupon activo = new Cupon();
        activo.setCode("A1");
        activo.setActive(true);
        Cupon inactivo = new Cupon();
        inactivo.setCode("I1");
        inactivo.setActive(false);
        when(cartaService.listarCupones()).thenReturn(List.of(activo, inactivo));
        when(reservacionService.listarMesas(false)).thenReturn(List.of(new Mesa(1, "Mesa 01", "Terraza", 4, "Ocupada", "No disponible")));
        when(reservacionService.listarMesas(true)).thenReturn(List.of(new Mesa(1, "Mesa 01", "Terraza", 4, "Ocupada", "Juan")));

        SyncSnapshotDto pub = service.obtenerSnapshotPublico();
        assertEquals(1, pub.coupons().size());
        assertEquals("No disponible", pub.tables().get(0).guest());

        SyncSnapshotDto full = service.obtenerSnapshotCompleto();
        assertEquals(2, full.coupons().size());
        assertEquals("Juan", full.tables().get(0).guest());
    }

    @Test
    @DisplayName("ReservacionService: Transiciones Confirmada/En Mesa/Cancelada, formato #INT/#RES y validaciones de horario")
    void reservacionServiceTransitionsAndValidationsTest() {
        ReservacionService service = new ReservacionService(reservacionRepository, mesaRepository);

        LocalDate proximoSabado = LocalDate.now().with(TemporalAdjusters.next(DayOfWeek.SATURDAY));
        LocalDate proximoLunes = LocalDate.now().with(TemporalAdjusters.next(DayOfWeek.MONDAY));
        assertThrows(BusinessRuleException.class, () -> service.validarFechaYHorario("invalida", "12:00"));
        assertThrows(BusinessRuleException.class, () -> service.validarFechaYHorario(LocalDate.now().minusDays(1).toString(), "12:00"));
        assertThrows(BusinessRuleException.class, () -> service.validarFechaYHorario(proximoSabado.toString(), "16:00"));
        assertThrows(BusinessRuleException.class, () -> service.validarFechaYHorario(proximoLunes.toString(), "22:00"));
        assertThrows(BusinessRuleException.class, () -> service.validarFechaYHorario(proximoLunes.toString(), "xx:yy"));

        Mesa mesa3 = new Mesa(3, "Mesa 03", "Terraza", 6, "Libre", "Disponible");
        mesa3.setIdMesa(3);
        when(mesaRepository.findByNombreForUpdate("Mesa 03")).thenReturn(Optional.of(mesa3));

        CrearReservaRequest reqBadCode = new CrearReservaRequest(
                "BAD-CODE", "Ana", "999", "a@b.pe",
                proximoLunes.toString(), "12:00", "2", "terraza", "Mesa 03", "casual", ""
        );
        assertThrows(BusinessRuleException.class, () -> service.crearReservacion(reqBadCode));

        Reservacion r = new Reservacion();
        r.setCode("#INT-12345");
        r.setName("Valeria");
        r.setDate(LocalDate.now().toString());
        r.setTime("12:30");
        r.setTableNumber("Mesa 03");
        r.setStatus("Pendiente");

        when(reservacionRepository.findByCodigo("#INT-12345")).thenReturn(Optional.of(r));
        when(mesaRepository.findByNombre("Mesa 03")).thenReturn(Optional.of(
                new Mesa(3, "Mesa 03", "Terraza", 6, "Reservada", "Valeria (12:30)")
        ));

        service.cambiarEstadoReserva("INT-12345", "Confirmada");
        verify(reservacionRepository).updateEstado("#INT-12345", "Confirmada");
        verify(mesaRepository).updateEstadoYCliente("Mesa 03", "Reservada", "Valeria (12:30)");

        service.cambiarEstadoReserva("INT-12345", "En Mesa");
        verify(mesaRepository).updateEstadoYCliente("Mesa 03", "Ocupada", "Valeria");

        service.cambiarEstadoReserva("INT-12345", "Cancelada");
        verify(mesaRepository).updateEstadoYCliente("Mesa 03", "Libre", "Disponible");

        assertThrows(BusinessRuleException.class, () -> service.cambiarEstadoReserva("INT-12345", "Desconocido"));

        service.actualizarEstadoMesa("Mesa 03", "Ocupada", "Carlos");
        verify(mesaRepository).updateEstadoYCliente("Mesa 03", "Ocupada", "Carlos");

        service.eliminarYLiberarReserva("INT-12345");
        verify(reservacionRepository).deleteByCodigo("#INT-12345");
    }

    @Test
    @DisplayName("ReporteExcelService: Genera un archivo OpenXML (.xlsx) válido con sus 3 hojas")
    void reporteExcelServiceGeneratesValidXlsxZipTest() throws Exception {
        ReporteExcelService excelService = new ReporteExcelService(mockAtencionService);

        PedidoResponse.DetallePedidoResponse det = new PedidoResponse.DetallePedidoResponse(
                "lomo-saltado-al-pisco", "Lomo Saltado al Pisco", 2, new BigDecimal("62.00"), "Sin cebolla"
        );
        PedidoResponse pedidoVivo = new PedidoResponse(
                "#INTI-4812", "Carlos", "Mesa 05", "Efectivo", "", "",
                new BigDecimal("105.08"), BigDecimal.ZERO, new BigDecimal("18.92"), new BigDecimal("124.00"),
                1, false, false, false, "13:00", List.of(det)
        );
        PedidoResponse pedidoHist = new PedidoResponse(
                "#INTI-4600", "Sofía", "Mesa 02", "Tarjeta (Visa / Mastercard)", "", "",
                new BigDecimal("84.75"), BigDecimal.ZERO, new BigDecimal("15.25"), new BigDecimal("100.00"),
                3, true, false, true, "Ayer", List.of()
        );
        PlatoResponse plato = new PlatoResponse(
                "lomo-saltado-al-pisco", "Platos Fuertes", "Lomo Saltado al Pisco", "Lomo",
                new BigDecimal("62.00"), 10, 10, "img.jpg", "Malbec", true, true
        );
        MesaResponse mesa = new MesaResponse(1, "Mesa 01", "Terraza", 4, "Libre", "Disponible");

        SyncSnapshotDto snap = new SyncSnapshotDto(
                List.of(plato), List.of(mesa), List.of(), List.of(pedidoVivo), List.of(pedidoHist),
                List.of(), List.of(), List.of(), List.of(), new BigDecimal("1500.00"), Map.of()
        );
        when(mockAtencionService.obtenerSnapshotCompleto()).thenReturn(snap);
        when(mockAtencionService.obtenerRankingYMetricas()).thenReturn(Map.of(
                "ranking", List.of(Map.of(
                        "nombre", "Lomo Saltado al Pisco",
                        "categoria", "Platos Fuertes",
                        "precio", new BigDecimal("62.00"),
                        "stock_actual", 10,
                        "unidades_vendidas", 2,
                        "recaudacion_total", new BigDecimal("124.00")
                ))
        ));

        byte[] bytes = excelService.construirLibroExcelBytes();
        assertTrue(bytes.length > 500);
        assertEquals('P', (char) bytes[0]);
        assertEquals('K', (char) bytes[1]);

        Set<String> entries = new HashSet<>();
        try (ZipInputStream zis = new ZipInputStream(new ByteArrayInputStream(bytes))) {
            ZipEntry entry;
            while ((entry = zis.getNextEntry()) != null) {
                entries.add(entry.getName());
            }
        }
        assertTrue(entries.contains("[Content_Types].xml"));
        assertTrue(entries.contains("xl/workbook.xml"));
        assertTrue(entries.contains("xl/styles.xml"));
        assertTrue(entries.contains("xl/worksheets/sheet1.xml"));
        assertTrue(entries.contains("xl/worksheets/sheet2.xml"));
        assertTrue(entries.contains("xl/worksheets/sheet3.xml"));
    }
}
