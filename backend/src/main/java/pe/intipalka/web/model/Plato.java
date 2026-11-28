package pe.intipalka.web.model;

import java.math.BigDecimal;

/**
 * MODELO (M de MVC): Entidad de dominio que representa un plato o bebida de la Carta.
 */
public class Plato {
    private Integer idPlato;
    private String id;          // codigo_slug (ej. 'lomo-saltado-al-pisco')
    private Integer idCategoria;
    private String category;    // nombre de categoría ('Entradas', 'Platos Fuertes', 'Postres & Maridaje')
    private String name;
    private String desc;
    private BigDecimal price;
    private Integer stock;
    private Integer defaultStock;
    private String img;
    private String pairing;
    private boolean featured;
    private boolean isBaseCatalog;

    public Plato() {}

    public Integer getIdPlato() { return idPlato; }
    public void setIdPlato(Integer idPlato) { this.idPlato = idPlato; }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public Integer getIdCategoria() { return idCategoria; }
    public void setIdCategoria(Integer idCategoria) { this.idCategoria = idCategoria; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getDesc() { return desc; }
    public void setDesc(String desc) { this.desc = desc; }

    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }

    public Integer getStock() { return stock; }
    public void setStock(Integer stock) { this.stock = stock; }

    public Integer getDefaultStock() { return defaultStock; }
    public void setDefaultStock(Integer defaultStock) { this.defaultStock = defaultStock; }

    public String getImg() { return img; }
    public void setImg(String img) { this.img = img; }

    public String getPairing() { return pairing; }
    public void setPairing(String pairing) { this.pairing = pairing; }

    public boolean isFeatured() { return featured; }
    public void setFeatured(boolean featured) { this.featured = featured; }

    public boolean isBaseCatalog() { return isBaseCatalog; }
    public void setBaseCatalog(boolean baseCatalog) { isBaseCatalog = baseCatalog; }
}
