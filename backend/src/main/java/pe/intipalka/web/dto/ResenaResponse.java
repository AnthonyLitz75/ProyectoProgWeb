package pe.intipalka.web.dto;

import pe.intipalka.web.model.Resena;

public record ResenaResponse(
        String id,
        String name,
        String dish,
        Integer stars,
        String comment,
        boolean published,
        String createdAt
) {
    public static ResenaResponse from(Resena r) {
        return new ResenaResponse(
                r.getId(),
                r.getName(),
                r.getDish(),
                r.getStars(),
                r.getComment(),
                r.isPublished(),
                r.getCreatedAt()
        );
    }
}
