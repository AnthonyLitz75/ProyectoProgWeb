package pe.intipalka.web.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.intipalka.web.dto.CrearPedidoRequest;
import pe.intipalka.web.exception.BusinessRuleException;
import pe.intipalka.web.exception.ResourceNotFoundException;
import pe.intipalka.web.model.Cupon;
import pe.intipalka.web.model.DetallePedido;
import pe.intipalka.web.model.Mesa;
import pe.intipalka.web.model.Pedido;
import pe.intipalka.web.model.Plato;
import pe.intipalka.web.pattern.factory.CodigoDocumentoFactory;
import pe.intipalka.web.pattern.factory.DescuentoStrategyFactory;
import pe.intipalka.web.pattern.strategy.DescuentoStrategy;
import pe.intipalka.web.repository.CuponRepository;
import pe.intipalka.web.repository.MesaRepository;
import pe.intipalka.web.repository.PedidoRepository;
import pe.intipalka.web.repository.PlatoRepository;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.regex.Pattern;

/**
 * CAPA DE SERVICIO: Gestión transaccional de Pedidos/Comandas aplicando
 * Strategy + Factory.
 */
@Service
public class PedidoService {

    private static final BigDecimal DIVISOR_IGV = new BigDecimal("1.18");
    private static final BigDecimal PRECIO_MINIMO_PLATO = new BigDecimal("10.00");
    private static final Pattern CODIGO_PEDIDO_PATTERN = Pattern.compile("^#INTI-[A-Z0-9]{4,16}$");
    private static final Set<String> OPCIONES_TAMANO = Set.of("porción pequeña", "porción grande");
    private static final Map<String, BigDecimal> DELTAS_PERSONALIZACION = Map.of(
            "porción pequeña", new BigDecimal("-8.00"),
            "porción grande", new BigDecimal("14.00"),
            "+ guarnición extra (papas/camote)", new BigDecimal("6.00"),
            "+ palta hass en láminas", new BigDecimal("5.00"),
            "+ queso andino / parmesano extra", new BigDecimal("5.00"),
            "+ copa vino intipalka reserva", new BigDecimal("24.00"));

    private final PedidoRepository pedidoRepository;
    private final MesaRepository mesaRepository;
    private final CuponRepository cuponRepository;
    private final PlatoRepository platoRepository;

    public PedidoService(
            PedidoRepository pedidoRepository,
            MesaRepository mesaRepository,
            CuponRepository cuponRepository,
            PlatoRepository platoRepository) {
        this.pedidoRepository = pedidoRepository;
        this.mesaRepository = mesaRepository;
        this.cuponRepository = cuponRepository;
        this.platoRepository = platoRepository;
    }

    public List<Pedido> listarPedidosEnVivo() {
        return pedidoRepository.findByHistorico(false);
    }

    public List<Pedido> listarPedidosHistoricos() {
        return pedidoRepository.findByHistorico(true);
    }

    public Pedido obtenerPorCodigo(String codigo) {
        String norm = normalizarCodigoPedido(codigo);
        return pedidoRepository.findByCodigo(norm)
                .orElseThrow(() -> new ResourceNotFoundException("Pedido no encontrado: " + norm));
    }

    @Transactional
    public Pedido registrarPedido(CrearPedidoRequest req) {
        Pedido nuevo = new Pedido();
        Map<Integer, Integer> demandaPorPlato = new TreeMap<>();
        Map<Integer, String> nombresPlato = new TreeMap<>();

        BigDecimal brutoItems = construirItemsYDemanda(req.items(), nuevo, demandaPorPlato, nombresPlato);
        validarStockDisponible(demandaPorPlato, nombresPlato);
        Cupon cuponAplicado = resolverCuponValido(req.couponCode());

        String mesaTexto = (req.tableNumber() != null && !req.tableNumber().isBlank())
                ? req.tableNumber().trim()
                : "Mesa 01";
        aplicarTotalesYMetadatos(nuevo, req, mesaTexto, brutoItems, cuponAplicado);

        Integer idMesa = mesaRepository.findByNombre(mesaTexto).map(Mesa::getIdMesa).orElse(null);
        Integer idCupon = cuponAplicado != null ? cuponAplicado.getIdCupon() : null;
        Pedido guardado = pedidoRepository.save(nuevo, idMesa, idCupon);

        if (idCupon != null) {
            cuponRepository.incrementarUso(idCupon);
        }
        mesaRepository.updateEstadoYCliente(mesaTexto, "Ocupada",
                guardado.getClientName() + " (" + guardado.getCode() + ")");
        return guardado;
    }

    private BigDecimal construirItemsYDemanda(
            List<CrearPedidoRequest.ItemPedidoDto> itemsReq,
            Pedido nuevo,
            Map<Integer, Integer> demandaPorPlato,
            Map<Integer, String> nombresPlato) {
        BigDecimal brutoItems = BigDecimal.ZERO;
        for (CrearPedidoRequest.ItemPedidoDto it : itemsReq) {
            if (it.qty() == null || it.qty() <= 0) {
                throw new BusinessRuleException("La cantidad solicitada debe ser mayor a cero");
            }
            int cantidad = it.qty();
            String baseSlug = (it.baseId() != null && !it.baseId().isBlank())
                    ? it.baseId().trim()
                    : CodigoDocumentoFactory.generarSlugPlato(it.name());

            Plato plato = platoRepository.findBySlug(baseSlug)
                    .orElseThrow(() -> new BusinessRuleException("Plato no disponible en la carta: " + it.name()));

            demandaPorPlato.merge(plato.getIdPlato(), cantidad, Integer::sum);
            nombresPlato.put(plato.getIdPlato(), plato.getName());

            String nota = it.customNote() != null ? it.customNote().trim() : "";
            BigDecimal precioUnit = calcularPrecioAutoritativo(plato.getPrice(), nota);
            brutoItems = brutoItems.add(precioUnit.multiply(BigDecimal.valueOf(cantidad)));

            nuevo.getItems().add(crearDetalle(plato, cantidad, precioUnit, nota));
        }
        return brutoItems;
    }

    private DetallePedido crearDetalle(Plato plato, int cantidad, BigDecimal precioUnit, String nota) {
        DetallePedido det = new DetallePedido();
        det.setBaseId(plato.getId());
        det.setName(plato.getName());
        det.setQty(cantidad);
        det.setPrice(precioUnit);
        det.setCustomNote(nota);
        return det;
    }

    private void validarStockDisponible(Map<Integer, Integer> demandaPorPlato, Map<Integer, String> nombresPlato) {
        for (Map.Entry<Integer, Integer> entry : demandaPorPlato.entrySet()) {
            Integer idPlato = entry.getKey();
            int qtySolicitada = entry.getValue();
            int stockActual = platoRepository.findStockActualForUpdate(idPlato).orElse(0);
            if (stockActual < qtySolicitada) {
                throw new BusinessRuleException(
                        "Stock insuficiente para \"" + nombresPlato.get(idPlato)
                                + "\" (disponible: " + stockActual + ", solicitado: " + qtySolicitada + ")");
            }
        }
    }

    private Cupon resolverCuponValido(String rawCouponCode) {
        if (rawCouponCode == null || rawCouponCode.isBlank()) {
            return null;
        }
        String codigoLimpio = rawCouponCode.trim().toUpperCase(Locale.ROOT);
        Cupon cupon = cuponRepository.findByCodigo(codigoLimpio)
                .orElseThrow(() -> new BusinessRuleException("Cupón no válido o inexistente: " + codigoLimpio));
        if (!cupon.isActive()) {
            throw new BusinessRuleException("El cupón " + cupon.getCode() + " se encuentra inactivo");
        }
        return cupon;
    }

    private void aplicarTotalesYMetadatos(
            Pedido nuevo,
            CrearPedidoRequest req,
            String mesaTexto,
            BigDecimal brutoItems,
            Cupon cuponAplicado) {
        DescuentoStrategy strategy = DescuentoStrategyFactory.crearDesdeCupon(cuponAplicado);
        BigDecimal montoDescuento = strategy.calcularDescuento(brutoItems);
        BigDecimal totalFinal = brutoItems.subtract(montoDescuento).max(BigDecimal.ZERO).setScale(2,
                RoundingMode.HALF_UP);
        BigDecimal subtotalGravado = totalFinal.divide(DIVISOR_IGV, 2, RoundingMode.HALF_UP);
        BigDecimal igv = totalFinal.subtract(subtotalGravado).setScale(2, RoundingMode.HALF_UP);

        nuevo.setCode(resolverCodigoPedidoAutoritativo(req.code()));
        nuevo.setClientName(req.clientName().trim());
        nuevo.setTableNumber(mesaTexto);
        nuevo.setPaymentMethod(req.paymentMethod().trim());
        nuevo.setOperationCode(req.operationCode() != null ? req.operationCode().trim() : "");
        nuevo.setCouponCode(cuponAplicado != null ? cuponAplicado.getCode() : "");
        nuevo.setSubtotal(subtotalGravado);
        nuevo.setDiscountAmount(montoDescuento);
        nuevo.setIgv(igv);
        nuevo.setTotal(totalFinal);
        nuevo.setStage(0);
        nuevo.setPaid(false);
        nuevo.setCreatedAt(formatearHoraActual());
    }

    private String resolverCodigoPedidoAutoritativo(String rawCode) {
        if (rawCode == null || rawCode.isBlank()) {
            return generarCodigoPedidoUnico();
        }
        String norm = normalizarCodigoPedido(rawCode);
        if (!CODIGO_PEDIDO_PATTERN.matcher(norm).matches()) {
            throw new BusinessRuleException("Código de pedido inválido; debe iniciar con #INTI-");
        }
        if (pedidoRepository.findByCodigo(norm).isPresent()) {
            return generarCodigoPedidoUnico();
        }
        return norm;
    }

    @Transactional
    public Pedido cambiarEtapa(String codigoPedido, int nuevaEtapa) {
        if (nuevaEtapa < -1 || nuevaEtapa > 3) {
            throw new BusinessRuleException("Etapa inválida (valores permitidos: -1 a 3)");
        }
        String norm = normalizarCodigoPedido(codigoPedido);
        pedidoRepository.updateEtapa(norm, nuevaEtapa);
        return obtenerPorCodigo(norm);
    }

    @Transactional
    public boolean alternarPago(String codigoPedido) {
        String norm = normalizarCodigoPedido(codigoPedido);
        return pedidoRepository.togglePagado(norm);
    }

    @Transactional
    public void eliminarYLiberarMesa(String codigoPedido) {
        String norm = normalizarCodigoPedido(codigoPedido);
        pedidoRepository.findByCodigo(norm).ifPresent(this::liberarMesaSiCorresponde);
        pedidoRepository.deleteByCodigo(norm);
    }

    private void liberarMesaSiCorresponde(Pedido ped) {
        String nombreMesa = ped.getTableNumber();
        if (nombreMesa == null || nombreMesa.isBlank()) {
            return;
        }
        mesaRepository.findByNombre(nombreMesa).ifPresent(mesa -> {
            String guest = mesa.getGuest() != null ? mesa.getGuest() : "";
            boolean esOcupanteActual = "Ocupada".equalsIgnoreCase(mesa.getStatus())
                    && ped.getCode() != null
                    && guest.contains(ped.getCode());
            if (esOcupanteActual) {
                mesaRepository.updateEstadoYCliente(nombreMesa, "Libre", "Disponible");
            }
        });
    }

    private BigDecimal calcularPrecioAutoritativo(BigDecimal precioBase, String notaPersonalizacion) {
        BigDecimal total = precioBase != null ? precioBase : BigDecimal.ZERO;
        if (notaPersonalizacion != null && !notaPersonalizacion.isBlank()) {
            total = total.add(calcularDeltaPersonalizacion(notaPersonalizacion));
        }
        return total.max(PRECIO_MINIMO_PLATO).setScale(2, RoundingMode.HALF_UP);
    }

    private BigDecimal calcularDeltaPersonalizacion(String notaPersonalizacion) {
        BigDecimal deltaTotal = BigDecimal.ZERO;
        Set<String> opcionesAplicadas = new HashSet<>();
        boolean tamanoAplicado = false;

        for (String token : notaPersonalizacion.split("•")) {
            String key = token.trim().toLowerCase(Locale.ROOT);
            if (!opcionesAplicadas.add(key)) {
                continue;
            }
            if (OPCIONES_TAMANO.contains(key)) {
                if (tamanoAplicado) {
                    continue;
                }
                tamanoAplicado = true;
            }
            deltaTotal = deltaTotal.add(DELTAS_PERSONALIZACION.getOrDefault(key, BigDecimal.ZERO));
        }
        return deltaTotal;
    }

    private String normalizarCodigoPedido(String codigo) {
        if (codigo == null) {
            return "";
        }
        String trimmed = codigo.trim().toUpperCase(Locale.ROOT);
        return trimmed.startsWith("#") ? trimmed : "#" + trimmed;
    }

    private String generarCodigoPedidoUnico() {
        for (int i = 0; i < 10; i++) {
            String candidato = CodigoDocumentoFactory.generarCodigoPedido();
            if (pedidoRepository.findByCodigo(candidato).isEmpty()) {
                return candidato;
            }
        }
        throw new BusinessRuleException("No se pudo generar un código de pedido único; intenta nuevamente");
    }

    private String formatearHoraActual() {
        return LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd/MM/yyyy · hh:mm a", Locale.of("es", "PE")));
    }
}