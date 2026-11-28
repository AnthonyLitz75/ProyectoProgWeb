package pe.intipalka.web.pattern.strategy;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Estrategia concreta para cupones porcentuales (ej. INTIPALKA15 -> 15% OFF).
 */
public class DescuentoPorcentajeStrategy implements DescuentoStrategy {

    private static final BigDecimal CIEN = new BigDecimal("100");
    private final BigDecimal porcentaje;

    public DescuentoPorcentajeStrategy(BigDecimal porcentaje) {
        this.porcentaje = porcentaje != null ? porcentaje : BigDecimal.ZERO;
    }

    @Override
    public BigDecimal calcularDescuento(BigDecimal subtotal) {
        if (subtotal == null || subtotal.compareTo(BigDecimal.ZERO) <= 0) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        return subtotal.multiply(porcentaje)
                .divide(CIEN, 2, RoundingMode.HALF_UP)
                .min(subtotal);
    }
}
