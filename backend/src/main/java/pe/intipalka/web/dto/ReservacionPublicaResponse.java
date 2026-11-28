package pe.intipalka.web.dto;

import pe.intipalka.web.model.Reservacion;

public record ReservacionPublicaResponse(
        String code,
        String name,
        String date,
        String time,
        String guests,
        String zone,
        String tableNumber,
        String occasion,
        String status
) {
    public static ReservacionPublicaResponse from(Reservacion r) {
        return new ReservacionPublicaResponse(
                r.getCode(),
                r.getName(),
                r.getDate(),
                r.getTime(),
                r.getGuests(),
                r.getZone(),
                r.getTableNumber(),
                r.getOccasion(),
                r.getStatus()
        );
    }
}
