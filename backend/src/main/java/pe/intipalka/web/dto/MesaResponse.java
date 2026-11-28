package pe.intipalka.web.dto;

import pe.intipalka.web.model.Mesa;

public record MesaResponse(
        Integer id,
        String name,
        String zone,
        Integer seats,
        String status,
        String guest
) {
    public static MesaResponse from(Mesa m) {
        return new MesaResponse(
                m.getId(),
                m.getName(),
                m.getZone(),
                m.getSeats(),
                m.getStatus(),
                m.getGuest()
        );
    }
}
