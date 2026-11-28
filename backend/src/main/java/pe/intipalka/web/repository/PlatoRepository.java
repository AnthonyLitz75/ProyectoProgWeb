package pe.intipalka.web.repository;

import pe.intipalka.web.model.Plato;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

/**
 * PATRÓN REPOSITORY / DAO: Contrato de persistencia para la Carta de Platos.
 */
public interface PlatoRepository {
    List<Plato> findAllActivos();
    Optional<Plato> findBySlug(String slug);
    Optional<Integer> findStockActualForUpdate(Integer idPlato);
    Integer findCategoriaIdByNombre(String nombreCategoria);
    Plato saveOrUpdate(Plato plato);
    void updateStock(String slug, int nuevoStock);
    void updatePrecio(String slug, BigDecimal nuevoPrecio);
    boolean toggleDestacadoChef(String slug);
    void softDeleteBySlug(String slug);
    void restaurarStockInicial();
}
