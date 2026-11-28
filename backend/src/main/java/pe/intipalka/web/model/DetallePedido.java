package pe.intipalka.web.model;

import java.math.BigDecimal;

/**
 * MODELO (M de MVC): Línea de detalle de un pedido con su personalización.
 */
public class DetallePedido {
    private Integer idDetalle;
    private String baseId;
    private String name;
    private Integer qty;
    private BigDecimal price;
    private String customNote;

    public DetallePedido() {}

    public Integer getIdDetalle() { return idDetalle; }
    public void setIdDetalle(Integer idDetalle) { this.idDetalle = idDetalle; }

    public String getBaseId() { return baseId; }
    public void setBaseId(String baseId) { this.baseId = baseId; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public Integer getQty() { return qty; }
    public void setQty(Integer qty) { this.qty = qty; }

    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }

    public String getCustomNote() { return customNote; }
    public void setCustomNote(String customNote) { this.customNote = customNote; }
}
