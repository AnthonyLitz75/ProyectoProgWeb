package pe.intipalka.web.model;

import java.math.BigDecimal;

/**
 * MODELO (M de MVC): Entidad que representa un cupón promocional de descuento.
 */
public class Cupon {
    private Integer idCupon;
    private String code;
    private String type;       // 'percent' | 'fixed'
    private BigDecimal value;
    private String desc;
    private boolean active;
    private Integer uses;

    public Cupon() {}

    public Integer getIdCupon() { return idCupon; }
    public void setIdCupon(Integer idCupon) { this.idCupon = idCupon; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public BigDecimal getValue() { return value; }
    public void setValue(BigDecimal value) { this.value = value; }

    public String getDesc() { return desc; }
    public void setDesc(String desc) { this.desc = desc; }

    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }

    public Integer getUses() { return uses; }
    public void setUses(Integer uses) { this.uses = uses; }
}
