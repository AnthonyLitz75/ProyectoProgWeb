package pe.intipalka.web.pattern.factory;

import pe.intipalka.web.model.Cupon;
import pe.intipalka.web.pattern.strategy.DescuentoMontoFijoStrategy;
import pe.intipalka.web.pattern.strategy.DescuentoPorcentajeStrategy;
import pe.intipalka.web.pattern.strategy.DescuentoStrategy;
import pe.intipalka.web.pattern.strategy.SinDescuentoStrategy;

/**
 * PATRÓN DE DISEÑO: FACTORY METHOD.
 * Encapsula la creación de la estrategia de descuento adecuada según el tipo de cupón.
 */
public final class DescuentoStrategyFactory {

    private DescuentoStrategyFactory() {}

    public static DescuentoStrategy crearDesdeCupon(Cupon cupon) {
        if (cupon == null || !cupon.isActive()) {
            return new SinDescuentoStrategy();
        }
        return switch (cupon.getType() != null ? cupon.getType().toLowerCase() : "") {
            case "percent" -> new DescuentoPorcentajeStrategy(cupon.getValue());
            case "fixed"   -> new DescuentoMontoFijoStrategy(cupon.getValue());
            default        -> new SinDescuentoStrategy();
        };
    }
}
