package pe.intipalka.web.pattern.strategy;

import java.math.BigDecimal;

/**
 * PATRÓN DE DISEÑO: STRATEGY (GoF).
 * Define el contrato polimórfico para aplicar distintas reglas de descuento promocional
 * cumpliendo el Principio Abierto/Cerrado (OCP - SOLID).
 */
public interface DescuentoStrategy {
    BigDecimal calcularDescuento(BigDecimal subtotal);
}
