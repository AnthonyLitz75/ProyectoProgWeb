package pe.intipalka.web.model;

/**
 * MODELO (M de MVC): Reseña y calificación con estrellas enviada por un comensal.
 */
public class Resena {
    private Integer idResena;
    private String id;
    private String name;
    private String dish;
    private Integer stars;
    private String comment;
    private boolean published;
    private String createdAt;

    public Resena() {}

    public Integer getIdResena() { return idResena; }
    public void setIdResena(Integer idResena) { this.idResena = idResena; }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getDish() { return dish; }
    public void setDish(String dish) { this.dish = dish; }

    public Integer getStars() { return stars; }
    public void setStars(Integer stars) { this.stars = stars; }

    public String getComment() { return comment; }
    public void setComment(String comment) { this.comment = comment; }

    public boolean isPublished() { return published; }
    public void setPublished(boolean published) { this.published = published; }

    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }
}
