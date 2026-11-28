package pe.intipalka.web.dto;

import pe.intipalka.web.model.Cupon;

import java.math.BigDecimal;

public record CuponResponse(
        String code,
        String type,
        BigDecimal value,
        String desc,
        boolean active,
        Integer uses
) {
    public static CuponResponse from(Cupon c) {
        return new CuponResponse(
                c.getCode(),
                c.getType(),
                c.getValue(),
                c.getDesc(),
                c.isActive(),
                c.getUses()
        );
    }
}
