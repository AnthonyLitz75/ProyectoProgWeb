package pe.intipalka.web.model;

/**
 * MODELO (M de MVC): Consulta enviada desde el formulario «Escríbenos».
 */
public class MensajeContacto {
    private Integer idMensaje;
    private String id;
    private String name;
    private String email;
    private String message;
    private String status;
    private String createdAt;

    public MensajeContacto() {}

    public Integer getIdMensaje() { return idMensaje; }
    public void setIdMensaje(Integer idMensaje) { this.idMensaje = idMensaje; }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }
}
