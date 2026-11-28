package pe.intipalka.web.pattern.strategy;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Estrategia concreta para cupones de monto fijo en Soles (ej. VALLE10 -> -S/ 10.00).
 */
public class DescuentoMontoFijoStrategy implements DescuentoStrategy {

    private final BigDecimal montoFijo;

    public DescuentoMontoFijoStrategy(BigDecimal montoFijo) {
        this.montoFijo = montoFijo != null ? montoFijo : BigDecimal.ZERO;
    }

    @Override
    public BigDecimal calcularDescuento(BigDecimal subtotal) {
        if (subtotal == null || subtotal.compareTo(BigDecimal.ZERO) <= 0) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        return montoFijo.min(subtotal).setScale(2, RoundingMode.HALF_UP);
    }
}
