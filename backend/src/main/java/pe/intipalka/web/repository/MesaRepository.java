package pe.intipalka.web.repository;

import pe.intipalka.web.model.Mesa;
import java.util.List;
import java.util.Optional;

/**
 * PATRÓN REPOSITORY / DAO: Contrato de persistencia para el Croquis de 12 Mesas.
 */
public interface MesaRepository {
    List<Mesa> findAllOrdenadas();
    Optional<Mesa> findByNombre(String nombreMesa);
    Optional<Mesa> findByNombreForUpdate(String nombreMesa);
    void updateEstadoYCliente(String nombreMesa, String nuevoEstado, String clienteActual);
}
