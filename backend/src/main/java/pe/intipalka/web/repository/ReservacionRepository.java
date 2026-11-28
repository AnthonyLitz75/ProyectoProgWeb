package pe.intipalka.web.repository;

import pe.intipalka.web.model.Reservacion;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

/**
 * PATRÓN REPOSITORY / DAO: Contrato de persistencia para Reservaciones de Mesas.
 */
public interface ReservacionRepository {
    List<Reservacion> findAll();
    Optional<Reservacion> findByCodigo(String codigoReserva);
    List<Reservacion> findActivasPorMesaYFecha(String nombreMesa, LocalDate fechaReserva);
    Reservacion save(Reservacion reservacion, Integer idZona, Integer idMesa);
    void updateEstado(String codigoReserva, String nuevoEstado);
    void deleteByCodigo(String codigoReserva);
    Integer findZonaIdByTexto(String zonaTexto);
}
