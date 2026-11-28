package pe.intipalka.web.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * CONTROLADOR DE VISTAS (C -> V en MVC):
 * Resuelve las rutas amigables hacia las vistas HTML del restaurante y del panel administrativo.
 */
@Controller
public class VistaWebController {

    @GetMapping("/")
    public String vistaInicio() {
        return "forward:/index.html";
    }

    @GetMapping("/carta")
    public String vistaCarta() {
        return "forward:/menu.html";
    }

    @GetMapping("/reservas")
    public String vistaReservas() {
        return "forward:/reserva.html";
    }

    @GetMapping("/confirmacion")
    public String vistaConfirmacion() {
        return "forward:/confirmacion.html";
    }

    @GetMapping("/admin")
    public String vistaPanelAdmin() {
        return "forward:/admin.html";
    }

    @GetMapping("/presentacion")
    public String vistaPresentacion() {
        return "forward:/presentacion.html";
    }
}
