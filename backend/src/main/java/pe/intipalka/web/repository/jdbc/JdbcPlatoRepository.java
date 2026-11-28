package pe.intipalka.web.repository.jdbc;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;
import pe.intipalka.web.exception.BusinessRuleException;
import pe.intipalka.web.model.Plato;
import pe.intipalka.web.repository.PlatoRepository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@Repository
public class JdbcPlatoRepository implements PlatoRepository {

    private final JdbcTemplate jdbc;

    private static final RowMapper<Plato> ROW_MAPPER = (rs, rowNum) -> {
        Plato p = new Plato();
        p.setIdPlato(rs.getInt("id_plato"));
        p.setId(rs.getString("codigo_slug"));
        p.setIdCategoria(rs.getInt("id_categoria"));
        p.setCategory(rs.getString("categoria_nombre"));
        p.setName(rs.getString("nombre"));
        p.setDesc(rs.getString("descripcion"));
        p.setPrice(rs.getBigDecimal("precio"));
        p.setStock(rs.getInt("stock_actual"));
        p.setDefaultStock(rs.getInt("stock_inicial"));
        p.setImg(rs.getString("imagen_url"));
        p.setPairing(rs.getString("maridaje_sugerido"));
        p.setFeatured(rs.getBoolean("es_recomendacion_chef"));
        p.setBaseCatalog(rs.getBoolean("es_catalogo_base"));
        return p;
    };

    public JdbcPlatoRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<Plato> findAllActivos() {
        String sql = """
                SELECT p.*, c.nombre AS categoria_nombre
                FROM platos p
                JOIN categorias_plato c ON c.id_categoria = p.id_categoria
                WHERE p.eliminado = FALSE
                ORDER BY c.orden_visual ASC, p.id_plato ASC
                """;
        return jdbc.query(sql, ROW_MAPPER);
    }

    @Override
    public Optional<Plato> findBySlug(String slug) {
        String sql = """
                SELECT p.*, c.nombre AS categoria_nombre
                FROM platos p
                JOIN categorias_plato c ON c.id_categoria = p.id_categoria
                WHERE p.codigo_slug = ? AND p.eliminado = FALSE
                """;
        List<Plato> list = jdbc.query(sql, ROW_MAPPER, slug);
        return list.stream().findFirst();
    }

    @Override
    public Optional<Integer> findStockActualForUpdate(Integer idPlato) {
        List<Integer> stocks = jdbc.query(
                "SELECT stock_actual FROM platos WHERE id_plato = ? AND eliminado = FALSE FOR UPDATE",
                (rs, i) -> rs.getInt(1),
                idPlato
        );
        return stocks.stream().findFirst();
    }

    @Override
    public Integer findCategoriaIdByNombre(String nombreCategoria) {
        String norm = nombreCategoria != null ? nombreCategoria.trim().toLowerCase() : "";
        String slug;
        if (norm.contains("entrada")) {
            slug = "entradas";
        } else if (norm.contains("fuerte")) {
            slug = "fuertes";
        } else if (norm.contains("postre") || norm.contains("maridaje")) {
            slug = "postres";
        } else {
            throw new BusinessRuleException("Categoría inválida: " + nombreCategoria);
        }

        List<Integer> ids = jdbc.query(
                "SELECT id_categoria FROM categorias_plato WHERE slug = ?",
                (rs, i) -> rs.getInt(1),
                slug
        );
        if (ids.isEmpty()) {
            throw new BusinessRuleException("Categoría no registrada en base de datos: " + slug);
        }
        return ids.get(0);
    }

    @Override
    public Plato saveOrUpdate(Plato plato) {
        String upsertSql = """
                INSERT INTO platos (
                    codigo_slug, id_categoria, nombre, descripcion, precio,
                    stock_actual, stock_inicial, imagen_url, maridaje_sugerido,
                    es_recomendacion_chef, es_catalogo_base, eliminado
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, FALSE)
                ON CONFLICT (codigo_slug) DO UPDATE SET
                    id_categoria = EXCLUDED.id_categoria,
                    nombre = EXCLUDED.nombre,
                    descripcion = EXCLUDED.descripcion,
                    precio = EXCLUDED.precio,
                    imagen_url = EXCLUDED.imagen_url,
                    eliminado = FALSE
                """;
        int stockInicial = plato.getStock() != null ? plato.getStock() : 10;
        jdbc.update(
                upsertSql,
                plato.getId(),
                plato.getIdCategoria(),
                plato.getName(),
                plato.getDesc(),
                plato.getPrice(),
                stockInicial,
                stockInicial,
                plato.getImg() != null && !plato.getImg().isBlank() ? plato.getImg() : "assets/images/comida_1.jpg",
                plato.getPairing() != null ? plato.getPairing() : "Intipalka Reserva del Valle de Ica.",
                plato.isFeatured(),
                plato.isBaseCatalog()
        );
        return findBySlug(plato.getId()).orElse(plato);
    }

    @Override
    public void updateStock(String slug, int nuevoStock) {
        jdbc.update("UPDATE platos SET stock_actual = GREATEST(0, ?) WHERE codigo_slug = ?", nuevoStock, slug);
    }

    @Override
    public void updatePrecio(String slug, BigDecimal nuevoPrecio) {
        jdbc.update("UPDATE platos SET precio = ? WHERE codigo_slug = ?", nuevoPrecio, slug);
    }

    @Override
    public boolean toggleDestacadoChef(String slug) {
        jdbc.update("UPDATE platos SET es_recomendacion_chef = NOT es_recomendacion_chef WHERE codigo_slug = ?", slug);
        Boolean current = jdbc.queryForObject(
                "SELECT es_recomendacion_chef FROM platos WHERE codigo_slug = ?",
                Boolean.class,
                slug
        );
        return Boolean.TRUE.equals(current);
    }

    @Override
    public void softDeleteBySlug(String slug) {
        jdbc.update("UPDATE platos SET eliminado = TRUE WHERE codigo_slug = ?", slug);
    }

    @Override
    public void restaurarStockInicial() {
        jdbc.update("UPDATE platos SET stock_actual = stock_inicial WHERE eliminado = FALSE");
    }
}
