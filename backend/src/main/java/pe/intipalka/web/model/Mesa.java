package pe.intipalka.web.model;

import com.fasterxml.jackson.annotation.JsonIgnore;

/**
 * MODELO (M de MVC): Entidad que representa una de las 12 mesas del croquis del restaurante.
 */
public class Mesa {
    @JsonIgnore
    private Integer idMesa;
    private Integer id;
    private String name;
    private String zone;
    private Integer seats;
    private String status;
    private String guest;

    public Mesa() {}

    public Mesa(Integer id, String name, String zone, Integer seats, String status, String guest) {
        this.id = id;
        this.name = name;
        this.zone = zone;
        this.seats = seats;
        this.status = status;
        this.guest = guest;
    }

    public Integer getIdMesa() { return idMesa; }
    public void setIdMesa(Integer idMesa) { this.idMesa = idMesa; }

    public Integer getId() { return id; }
    public void setId(Integer id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getZone() { return zone; }
    public void setZone(String zone) { this.zone = zone; }

    public Integer getSeats() { return seats; }
    public void setSeats(Integer seats) { this.seats = seats; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getGuest() { return guest; }
    public void setGuest(String guest) { this.guest = guest; }
}
