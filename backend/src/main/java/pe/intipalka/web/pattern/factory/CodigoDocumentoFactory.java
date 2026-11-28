package pe.intipalka.web.pattern.factory;

import java.text.Normalizer;
import java.util.Locale;
import java.util.concurrent.ThreadLocalRandom;

/**
 * PATRÓN DE DISEÑO: SIMPLE FACTORY.
 * Centraliza la generación consistente de códigos únicos de negocio y slugs limpios.
 */
public final class CodigoDocumentoFactory {

    private CodigoDocumentoFactory() {}

    public static String generarCodigoPedido() {
        return "#INTI-" + ThreadLocalRandom.current().nextInt(100000, 1000000);
    }

    public static String generarCodigoReserva() {
        return "#INT-" + ThreadLocalRandom.current().nextInt(100000, 1000000);
    }

    public static String generarCodigoMensaje() {
        return "#MSJ-" + ThreadLocalRandom.current().nextInt(100000, 1000000);
    }

    public static String generarCodigoResena() {
        return "#REV-" + ThreadLocalRandom.current().nextInt(100000, 1000000);
    }

    public static String generarSlugPlato(String nombrePlato) {
        if (nombrePlato == null || nombrePlato.isBlank()) {
            return "plato-" + System.currentTimeMillis();
        }
        String sinTildes = Normalizer.normalize(nombrePlato, Normalizer.Form.NFD)
                .replaceAll("[\\p{InCombiningDiacriticalMarks}]", "");
        String slug = sinTildes.toLowerCase(Locale.ROOT)
                .trim()
                .replaceAll("\\s+", "-")
                .replaceAll("[^a-z0-9-]", "");
        return slug.isBlank() ? "plato-" + System.currentTimeMillis() : slug;
    }
}
