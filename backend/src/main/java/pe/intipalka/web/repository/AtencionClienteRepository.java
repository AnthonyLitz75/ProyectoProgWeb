package pe.intipalka.web.repository;

import pe.intipalka.web.model.MensajeChat;
import pe.intipalka.web.model.MensajeContacto;
import pe.intipalka.web.model.Resena;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/**
 * PATRÓN REPOSITORY / DAO: Contrato para Mensajes de Contacto, Reseñas, Chat en Vivo y KPIs.
 */
public interface AtencionClienteRepository {
    List<MensajeContacto> findAllMensajes();
    MensajeContacto saveMensaje(MensajeContacto msg);
    String toggleEstadoMensaje(String codigoMensaje);
    void deleteMensaje(String codigoMensaje);

    List<Resena> findAllResenas();
    Resena saveResena(Resena resena);
    boolean togglePublicadaResena(String codigoResena);
    void deleteResena(String codigoResena);

    List<MensajeChat> findAllChat();
    MensajeChat saveChat(MensajeChat chat);
    void reiniciarChat();

    BigDecimal getMetaDiariaVentas();
    void updateMetaDiariaVentas(BigDecimal nuevaMeta);
    Map<String, Object> obtenerKpisDashboard();
    List<Map<String, Object>> obtenerRankingDemandaPlatos();
}
