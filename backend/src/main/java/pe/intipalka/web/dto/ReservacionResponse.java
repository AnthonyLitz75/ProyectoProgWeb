package pe.intipalka.web.dto;

import pe.intipalka.web.model.Reservacion;

public record ReservacionResponse(
        String code,
        String name,
        String phone,
        String email,
        String date,
        String time,
        String guests,
        String zone,
        String tableNumber,
        String occasion,
        String notes,
        String status
) {
    public static ReservacionResponse from(Reservacion r) {
        return new ReservacionResponse(
                r.getCode(),
                r.getName(),
                r.getPhone(),
                r.getEmail(),
                r.getDate(),
                r.getTime(),
                r.getGuests(),
                r.getZone(),
                r.getTableNumber(),
                r.getOccasion(),
                r.getNotes(),
                r.getStatus()
        );
    }
}
