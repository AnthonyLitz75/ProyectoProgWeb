package pe.intipalka.web.pattern.strategy;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * PATRÓN NULL OBJECT + STRATEGY: Estrategia neutra cuando el pedido no lleva cupón.
 */
public class SinDescuentoStrategy implements DescuentoStrategy {

    @Override
    public BigDecimal calcularDescuento(BigDecimal subtotal) {
        return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
    }
}
