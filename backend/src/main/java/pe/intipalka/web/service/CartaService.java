package pe.intipalka.web.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.intipalka.web.dto.PlatoRequest;
import pe.intipalka.web.exception.BusinessRuleException;
import pe.intipalka.web.exception.ResourceNotFoundException;
import pe.intipalka.web.model.Cupon;
import pe.intipalka.web.model.Plato;
import pe.intipalka.web.pattern.factory.CodigoDocumentoFactory;
import pe.intipalka.web.repository.CuponRepository;
import pe.intipalka.web.repository.PlatoRepository;

import java.math.BigDecimal;
import java.util.List;

/**
 * CAPA DE SERVICIO: Reglas de negocio de la Carta, Stock, Precios y Cupones Promocionales.
 */
@Service
public class CartaService {

    private final PlatoRepository platoRepository;
    private final CuponRepository cuponRepository;

    public CartaService(PlatoRepository platoRepository, CuponRepository cuponRepository) {
        this.platoRepository = platoRepository;
        this.cuponRepository = cuponRepository;
    }

    public List<Plato> listarPlatosActivos() {
        return platoRepository.findAllActivos();
    }

    @Transactional
    public Plato guardarOActualizarPlato(PlatoRequest req) {
        String slug = (req.id() != null && !req.id().isBlank())
                ? req.id().trim()
                : CodigoDocumentoFactory.generarSlugPlato(req.name());

        Plato existente = platoRepository.findBySlug(slug).orElse(null);

        Plato plato = new Plato();
        plato.setId(slug);
        plato.setIdCategoria(platoRepository.findCategoriaIdByNombre(req.category()));
        plato.setCategory(req.category());
        plato.setName(req.name().trim());
        plato.setDesc(req.desc().trim());
        plato.setPrice(req.price());
        plato.setStock(req.stock() != null ? req.stock() : (existente != null ? existente.getStock() : 10));
        plato.setImg(req.img() != null && !req.img().isBlank()
                ? req.img()
                : (existente != null ? existente.getImg() : "assets/images/comida_1.jpg"));
        plato.setFeatured(existente != null && existente.isFeatured());
        plato.setBaseCatalog(existente != null && existente.isBaseCatalog());

        return platoRepository.saveOrUpdate(plato);
    }

    @Transactional
    public void actualizarStock(String slug, int nuevoStock) {
        if (nuevoStock < 0) {
            throw new BusinessRuleException("El stock no puede ser negativo");
        }
        platoRepository.findBySlug(slug)
                .orElseThrow(() -> new ResourceNotFoundException("Plato no encontrado: " + slug));
        platoRepository.updateStock(slug, nuevoStock);
    }

    @Transactional
    public void actualizarPrecio(String slug, BigDecimal nuevoPrecio) {
        if (nuevoPrecio == null || nuevoPrecio.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessRuleException("El precio debe ser mayor a S/ 0.00");
        }
        platoRepository.findBySlug(slug)
                .orElseThrow(() -> new ResourceNotFoundException("Plato no encontrado: " + slug));
        platoRepository.updatePrecio(slug, nuevoPrecio);
    }

    @Transactional
    public boolean alternarRecomendacionChef(String slug) {
        platoRepository.findBySlug(slug)
                .orElseThrow(() -> new ResourceNotFoundException("Plato no encontrado: " + slug));
        return platoRepository.toggleDestacadoChef(slug);
    }

    @Transactional
    public void eliminarPlato(String slug) {
        platoRepository.softDeleteBySlug(slug);
    }

    @Transactional
    public void restaurarStockInicial() {
        platoRepository.restaurarStockInicial();
    }

    // --- Cupones ---

    public List<Cupon> listarCupones() {
        return cuponRepository.findAll();
    }

    public Cupon validarCuponActivo(String codigo) {
        Cupon cupon = cuponRepository.findByCodigo(codigo)
                .orElseThrow(() -> new ResourceNotFoundException("Cupón no válido o inexistente"));
        if (!cupon.isActive()) {
            throw new BusinessRuleException("El cupón " + cupon.getCode() + " se encuentra inactivo");
        }
        return cupon;
    }

    @Transactional
    public Cupon guardarCupon(String codigo, String tipo, BigDecimal valor) {
        if (codigo == null || codigo.isBlank() || valor == null || valor.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessRuleException("Código y valor mayor a cero son requeridos");
        }
        String cleanCode = codigo.trim().toUpperCase().replaceAll("\\s+", "");
        String cleanType = "fixed".equalsIgnoreCase(tipo) ? "fixed" : "percent";
        if ("percent".equals(cleanType) && valor.compareTo(new BigDecimal("100")) > 0) {
            throw new BusinessRuleException("El porcentaje de descuento no puede superar el 100%");
        }
        String desc = "percent".equals(cleanType)
                ? valor.stripTrailingZeros().toPlainString() + "% de descuento en el pedido"
                : "S/ " + valor.setScale(2, java.math.RoundingMode.HALF_UP) + " de descuento directo";

        Cupon cupon = new Cupon();
        cupon.setCode(cleanCode);
        cupon.setType(cleanType);
        cupon.setValue(valor);
        cupon.setDesc(desc);
        cupon.setActive(true);
        return cuponRepository.saveOrUpdate(cupon);
    }

    @Transactional
    public boolean alternarCupon(String codigo) {
        return cuponRepository.toggleActivo(codigo);
    }

    @Transactional
    public void eliminarCupon(String codigo) {
        cuponRepository.deleteByCodigo(codigo);
    }
}
