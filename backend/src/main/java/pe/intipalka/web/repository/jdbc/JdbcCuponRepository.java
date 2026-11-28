package pe.intipalka.web.repository.jdbc;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;
import pe.intipalka.web.exception.ResourceNotFoundException;
import pe.intipalka.web.model.Cupon;
import pe.intipalka.web.repository.CuponRepository;

import java.util.List;
import java.util.Optional;

@Repository
public class JdbcCuponRepository implements CuponRepository {

    private final JdbcTemplate jdbc;

    private static final RowMapper<Cupon> ROW_MAPPER = (rs, rowNum) -> {
        Cupon c = new Cupon();
        c.setIdCupon(rs.getInt("id_cupon"));
        c.setCode(rs.getString("codigo"));
        c.setType(rs.getString("tipo_descuento"));
        c.setValue(rs.getBigDecimal("valor"));
        c.setDesc(rs.getString("descripcion"));
        c.setActive(rs.getBoolean("activo"));
        c.setUses(rs.getInt("usos_acumulados"));
        return c;
    };

    public JdbcCuponRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<Cupon> findAll() {
        return jdbc.query("SELECT * FROM cupones ORDER BY id_cupon DESC", ROW_MAPPER);
    }

    @Override
    public Optional<Cupon> findByCodigo(String codigo) {
        List<Cupon> list = jdbc.query(
                "SELECT * FROM cupones WHERE UPPER(codigo) = UPPER(?)",
                ROW_MAPPER,
                codigo
        );
        return list.stream().findFirst();
    }

    @Override
    public Cupon saveOrUpdate(Cupon cupon) {
        String sql = """
                INSERT INTO cupones (codigo, tipo_descuento, valor, descripcion, activo)
                VALUES (UPPER(?), ?, ?, ?, TRUE)
                ON CONFLICT (codigo) DO UPDATE SET
                    tipo_descuento = EXCLUDED.tipo_descuento,
                    valor = EXCLUDED.valor,
                    descripcion = EXCLUDED.descripcion,
                    activo = TRUE
                """;
        jdbc.update(sql, cupon.getCode(), cupon.getType(), cupon.getValue(), cupon.getDesc());
        return findByCodigo(cupon.getCode()).orElse(cupon);
    }

    @Override
    public boolean toggleActivo(String codigo) {
        int updated = jdbc.update("UPDATE cupones SET activo = NOT activo WHERE UPPER(codigo) = UPPER(?)", codigo);
        if (updated == 0) {
            throw new ResourceNotFoundException("Cupón no encontrado: " + codigo);
        }
        Boolean active = jdbc.queryForObject(
                "SELECT activo FROM cupones WHERE UPPER(codigo) = UPPER(?)",
                Boolean.class,
                codigo
        );
        return Boolean.TRUE.equals(active);
    }

    @Override
    public void incrementarUso(Integer idCupon) {
        if (idCupon != null) {
            jdbc.update("UPDATE cupones SET usos_acumulados = usos_acumulados + 1 WHERE id_cupon = ?", idCupon);
        }
    }

    @Override
    public void deleteByCodigo(String codigo) {
        jdbc.update("DELETE FROM cupones WHERE UPPER(codigo) = UPPER(?)", codigo);
    }
}
