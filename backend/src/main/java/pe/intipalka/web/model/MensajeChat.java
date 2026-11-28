package pe.intipalka.web.model;

/**
 * MODELO (M de MVC): Mensaje en tiempo real del Chat Box (Cliente / Bot / Administrador).
 */
public class MensajeChat {
    private Integer idChat;
    private String id;
    private String sender;
    private String author;
    private String text;
    private String time;

    public MensajeChat() {}

    public Integer getIdChat() { return idChat; }
    public void setIdChat(Integer idChat) { this.idChat = idChat; }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getSender() { return sender; }
    public void setSender(String sender) { this.sender = sender; }

    public String getAuthor() { return author; }
    public void setAuthor(String author) { this.author = author; }

    public String getText() { return text; }
    public void setText(String text) { this.text = text; }

    public String getTime() { return time; }
    public void setTime(String time) { this.time = time; }
}
