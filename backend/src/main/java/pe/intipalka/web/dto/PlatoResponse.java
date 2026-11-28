package pe.intipalka.web.dto;

import pe.intipalka.web.model.Plato;

import java.math.BigDecimal;

public record PlatoResponse(
        String id,
        String category,
        String name,
        String desc,
        BigDecimal price,
        Integer stock,
        Integer defaultStock,
        String img,
        String pairing,
        boolean featured,
        boolean baseCatalog
) {
    public static PlatoResponse from(Plato p) {
        return new PlatoResponse(
                p.getId(),
                p.getCategory(),
                p.getName(),
                p.getDesc(),
                p.getPrice(),
                p.getStock(),
                p.getDefaultStock(),
                p.getImg(),
                p.getPairing(),
                p.isFeatured(),
                p.isBaseCatalog()
        );
    }
}
