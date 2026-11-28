package pe.intipalka.web.model;

/**
 * MODELO (M de MVC): Reservación de mesa en cualquiera de los 3 ambientes del restaurante.
 */
public class Reservacion {
    private Integer idReservacion;
    private String code;
    private String name;
    private String phone;
    private String email;
    private String date;
    private String time;
    private String guests;
    private String zone;
    private String tableNumber;
    private String occasion;
    private String notes;
    private String status;

    public Reservacion() {}

    public Integer getIdReservacion() { return idReservacion; }
    public void setIdReservacion(Integer idReservacion) { this.idReservacion = idReservacion; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getDate() { return date; }
    public void setDate(String date) { this.date = date; }

    public String getTime() { return time; }
    public void setTime(String time) { this.time = time; }

    public String getGuests() { return guests; }
    public void setGuests(String guests) { this.guests = guests; }

    public String getZone() { return zone; }
    public void setZone(String zone) { this.zone = zone; }

    public String getTableNumber() { return tableNumber; }
    public void setTableNumber(String tableNumber) { this.tableNumber = tableNumber; }

    public String getOccasion() { return occasion; }
    public void setOccasion(String occasion) { this.occasion = occasion; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
