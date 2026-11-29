package pe.intipalka.web.repository.jdbc;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;
import pe.intipalka.web.exception.ResourceNotFoundException;
import pe.intipalka.web.model.DetallePedido;
import pe.intipalka.web.model.Pedido;
import pe.intipalka.web.repository.PedidoRepository;

import java.sql.PreparedStatement;
import java.util.*;

@Repository
public class JdbcPedidoRepository implements PedidoRepository {

    private final JdbcTemplate jdbc;

    private static final RowMapper<Pedido> PEDIDO_MAPPER = (rs, rowNum) -> {
        Pedido p = new Pedido();
        p.setIdPedido(rs.getInt("id_pedido"));
        p.setCode(rs.getString("codigo_pedido"));
        p.setClientName(rs.getString("nombre_cliente"));
        p.setTableNumber(rs.getString("mesa_texto"));
        p.setPaymentMethod(rs.getString("metodo_pago"));
        p.setOperationCode(rs.getString("codigo_operacion"));
        p.setCouponCode(rs.getString("codigo_cupon"));
        p.setSubtotal(rs.getBigDecimal("subtotal"));
        p.setDiscountAmount(rs.getBigDecimal("monto_descuento"));
        p.setIgv(rs.getBigDecimal("igv"));
        p.setTotal(rs.getBigDecimal("total"));
        p.setStage(rs.getInt("etapa"));
        p.setPaid(rs.getBoolean("pagado"));
        p.setCancelled(rs.getBoolean("cancelado"));
        p.setHistorical(rs.getBoolean("es_historico"));
        p.setCreatedAt(rs.getString("hora_legible"));
        return p;
    };

    public JdbcPedidoRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<Pedido> findByHistorico(boolean esHistorico) {
        List<Pedido> pedidos = jdbc.query(
                "SELECT * FROM pedidos WHERE es_historico = ? ORDER BY id_pedido DESC",
                PEDIDO_MAPPER,
                esHistorico);
        cargarDetallesEnLote(pedidos);
        return pedidos;
    }

    @Override
    public Optional<Pedido> findByCodigo(String codigoPedido) {
        List<Pedido> list = jdbc.query(
                "SELECT * FROM pedidos WHERE UPPER(codigo_pedido) = UPPER(?)",
                PEDIDO_MAPPER,
                codigoPedido);
        if (list.isEmpty())
            return Optional.empty();
        cargarDetallesEnLote(list);
        return Optional.of(list.get(0));
    }

    private void cargarDetallesEnLote(List<Pedido> pedidos) {
        if (pedidos.isEmpty())
            return;
        Map<Integer, Pedido> porId = new LinkedHashMap<>();
        for (Pedido p : pedidos) {
            porId.put(p.getIdPedido(), p);
        }

        String sql = """
                SELECT dp.*, pl.codigo_slug
                FROM detalle_pedidos dp
                LEFT JOIN platos pl ON pl.id_plato = dp.id_plato
                WHERE dp.id_pedido = ANY(?)
                ORDER BY dp.id_detalle ASC
                """;

        Integer[] ids = porId.keySet().toArray(Integer[]::new);
        jdbc.query(
                con -> {
                    PreparedStatement ps = con.prepareStatement(sql);
                    ps.setArray(1, con.createArrayOf("integer", ids));
                    return ps;
                },
                rs -> {
                    int idPed = rs.getInt("id_pedido");
                    Pedido target = porId.get(idPed);
                    if (target != null) {
                        DetallePedido det = new DetallePedido();
                        det.setIdDetalle(rs.getInt("id_detalle"));
                        det.setBaseId(rs.getString("codigo_slug"));
                        det.setName(rs.getString("nombre_plato"));
                        det.setQty(rs.getInt("cantidad"));
                        det.setPrice(rs.getBigDecimal("precio_unitario"));
                        det.setCustomNote(rs.getString("nota_personalizacion"));
                        target.getItems().add(det);
                    }
                });
    }

    @Override
    public Pedido save(Pedido pedido, Integer idMesa, Integer idCupon) {
        String insertCabecera = """
                INSERT INTO pedidos (
                    codigo_pedido, nombre_cliente, id_mesa, mesa_texto, metodo_pago,
                    codigo_operacion, id_cupon, codigo_cupon, subtotal, monto_descuento,
                    igv, total, etapa, pagado, cancelado, es_historico, hora_legible
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, FALSE, FALSE, ?)
                RETURNING id_pedido
                """;
        Integer idGenerado = jdbc.queryForObject(
                insertCabecera,
                Integer.class,
                pedido.getCode(),
                pedido.getClientName(),
                idMesa,
                pedido.getTableNumber(),
                pedido.getPaymentMethod(),
                pedido.getOperationCode() != null ? pedido.getOperationCode() : "",
                idCupon,
                pedido.getCouponCode() != null ? pedido.getCouponCode() : "",
                pedido.getSubtotal(),
                pedido.getDiscountAmount(),
                pedido.getIgv(),
                pedido.getTotal(),
                pedido.getStage() != null ? pedido.getStage() : 0,
                pedido.isPaid(),
                pedido.getCreatedAt());
        pedido.setIdPedido(idGenerado);

        List<DetallePedido> items = pedido.getItems();
        if (items != null && !items.isEmpty()) {
            String insertDetalle = """
                    INSERT INTO detalle_pedidos (id_pedido, id_plato, nombre_plato, cantidad, precio_unitario, nota_personalizacion)
                    VALUES (?, (SELECT id_plato FROM platos WHERE codigo_slug = ? LIMIT 1), ?, ?, ?, ?)
                    """;
            jdbc.batchUpdate(insertDetalle, items, items.size(), (ps, item) -> {
                ps.setInt(1, idGenerado);
                ps.setString(2, item.getBaseId());
                ps.setString(3, item.getName());
                ps.setInt(4, item.getQty());
                ps.setBigDecimal(5, item.getPrice());
                ps.setString(6, item.getCustomNote() != null ? item.getCustomNote() : "");
            });
        }
        return findByCodigo(pedido.getCode()).orElse(pedido);
    }

    @Override
    public void updateEtapa(String codigoPedido, int nuevaEtapa) {
        jdbc.update(
                "UPDATE pedidos SET etapa = ?, cancelado = (? = -1) WHERE UPPER(codigo_pedido) = UPPER(?)",
                nuevaEtapa,
                nuevaEtapa,
                codigoPedido);
    }

    @Override
    public boolean togglePagado(String codigoPedido) {
        List<Boolean> result = jdbc.query(
                "UPDATE pedidos SET pagado = NOT pagado WHERE UPPER(codigo_pedido) = UPPER(?) RETURNING pagado",
                (rs, rowNum) -> rs.getBoolean(1),
                codigoPedido);
        if (result.isEmpty()) {
            throw new ResourceNotFoundException("Pedido no encontrado: " + codigoPedido);
        }
        return Boolean.TRUE.equals(result.get(0));
    }

    @Override
    public void deleteByCodigo(String codigoPedido) {
        jdbc.update("DELETE FROM pedidos WHERE UPPER(codigo_pedido) = UPPER(?)", codigoPedido);
    }
}