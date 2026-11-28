package pe.intipalka.web.repository;

import pe.intipalka.web.model.Pedido;
import java.util.List;
import java.util.Optional;

/**
 * PATRÓN REPOSITORY / DAO: Contrato de persistencia para Comandas y Pedidos.
 */
public interface PedidoRepository {
    List<Pedido> findByHistorico(boolean esHistorico);
    Optional<Pedido> findByCodigo(String codigoPedido);
    Pedido save(Pedido pedido, Integer idMesa, Integer idCupon);
    void updateEtapa(String codigoPedido, int nuevaEtapa);
    boolean togglePagado(String codigoPedido);
    void deleteByCodigo(String codigoPedido);
}
