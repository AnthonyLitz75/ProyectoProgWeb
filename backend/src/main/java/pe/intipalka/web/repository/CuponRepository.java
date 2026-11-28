package pe.intipalka.web.repository;

import pe.intipalka.web.model.Cupon;
import java.util.List;
import java.util.Optional;

/**
 * PATRÓN REPOSITORY / DAO: Contrato de persistencia para Cupones Promocionales.
 */
public interface CuponRepository {
    List<Cupon> findAll();
    Optional<Cupon> findByCodigo(String codigo);
    Cupon saveOrUpdate(Cupon cupon);
    boolean toggleActivo(String codigo);
    void incrementarUso(Integer idCupon);
    void deleteByCodigo(String codigo);
}
