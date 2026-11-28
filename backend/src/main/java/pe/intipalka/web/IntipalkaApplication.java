package pe.intipalka.web;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * Punto de entrada principal del sistema web El Intipalka.
 * Arquitectura MVC + Capa de Servicios + Patrón Repository/DAO sobre PostgreSQL 19.
 */
@SpringBootApplication
public class IntipalkaApplication {

    public static void main(String[] args) {
        java.util.TimeZone.setDefault(java.util.TimeZone.getTimeZone("America/Lima"));
        SpringApplication.run(IntipalkaApplication.class, args);
    }
}
