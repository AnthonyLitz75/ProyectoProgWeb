package pe.intipalka.web.controller;

import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import pe.intipalka.web.dto.ActualizarPrecioRequest;
import pe.intipalka.web.dto.ActualizarStockRequest;
import pe.intipalka.web.dto.ApiResponse;
import pe.intipalka.web.dto.CrearCuponRequest;
import pe.intipalka.web.dto.CuponResponse;
import pe.intipalka.web.dto.PlatoRequest;
import pe.intipalka.web.dto.PlatoResponse;
import pe.intipalka.web.exception.BusinessRuleException;
import pe.intipalka.web.model.Cupon;
import pe.intipalka.web.model.Plato;
import pe.intipalka.web.service.CartaService;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * CONTROLADOR MVC/REST: Gestión de Platos, Stock, Precios, Recomendación del Chef y Cupones.
 */
@RestController
@RequestMapping("/api/v1")
public class CartaController {

    private static final Set<String> EXTENSIONES_IMAGEN_PERMITIDAS = Set.of(".jpg", ".jpeg", ".png", ".webp");
    private static final long MAX_IMAGE_BYTES = 5L * 1024L * 1024L;

    private final CartaService cartaService;

    public CartaController(CartaService cartaService) {
        this.cartaService = cartaService;
    }

    @GetMapping("/platos")
    public ResponseEntity<ApiResponse<List<PlatoResponse>>> listarPlatos() {
        List<PlatoResponse> platos = cartaService.listarPlatosActivos().stream()
                .map(PlatoResponse::from)
                .toList();
        return ResponseEntity.ok(ApiResponse.exito(platos));
    }

    @PostMapping("/platos/imagen")
    public ResponseEntity<ApiResponse<Map<String, String>>> subirImagenPlato(
            @RequestParam("file") MultipartFile file
    ) throws IOException {
        if (file == null || file.isEmpty()) {
            throw new BusinessRuleException("Selecciona una imagen válida");
        }
        if (file.getSize() > MAX_IMAGE_BYTES) {
            throw new BusinessRuleException("La imagen no puede superar los 5 MB");
        }
        String original = file.getOriginalFilename() != null ? file.getOriginalFilename() : "";
        int dotIdx = original.lastIndexOf('.');
        String ext = dotIdx >= 0 ? original.substring(dotIdx).toLowerCase(Locale.ROOT) : "";
        if (!EXTENSIONES_IMAGEN_PERMITIDAS.contains(ext)) {
            throw new BusinessRuleException("Formato de imagen no permitido. Usa JPG, PNG o WEBP");
        }

        byte[] bytes = file.getBytes();
        if (!esContenidoImagenValido(ext, bytes)) {
            throw new BusinessRuleException("El contenido del archivo no corresponde a una imagen válida");
        }

        String nombreArchivo = "plato-" + UUID.randomUUID() + ext;
        Path dirUploads = Paths.get("assets", "uploads").toAbsolutePath().normalize();
        Files.createDirectories(dirUploads);
        Path destino = dirUploads.resolve(nombreArchivo);
        Files.write(destino, bytes);

        String urlPublica = "assets/uploads/" + nombreArchivo;
        return ResponseEntity.ok(ApiResponse.exito("Imagen guardada correctamente", Map.of("url", urlPublica)));
    }

    private boolean esContenidoImagenValido(String ext, byte[] bytes) {
        if (bytes == null || bytes.length < 12) {
            return false;
        }
        if (".webp".equals(ext)) {
            return bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                    && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P';
        }
        boolean magicValido;
        if (".png".equals(ext)) {
            magicValido = (bytes[0] & 0xFF) == 0x89 && bytes[1] == 'P' && bytes[2] == 'N' && bytes[3] == 'G'
                    && (bytes[4] & 0xFF) == 0x0D && (bytes[5] & 0xFF) == 0x0A
                    && (bytes[6] & 0xFF) == 0x1A && (bytes[7] & 0xFF) == 0x0A;
        } else {
            magicValido = (bytes[0] & 0xFF) == 0xFF && (bytes[1] & 0xFF) == 0xD8 && (bytes[2] & 0xFF) == 0xFF;
        }
        if (!magicValido) {
            return false;
        }
        try {
            BufferedImage img = ImageIO.read(new ByteArrayInputStream(bytes));
            return img != null && img.getWidth() > 0 && img.getHeight() > 0;
        } catch (IOException ex) {
            return false;
        }
    }

    @PostMapping("/platos")
    public ResponseEntity<ApiResponse<PlatoResponse>> guardarPlato(@Valid @RequestBody PlatoRequest request) {
        Plato plato = cartaService.guardarOActualizarPlato(request);
        return ResponseEntity.ok(ApiResponse.exito("Plato guardado en PostgreSQL", PlatoResponse.from(plato)));
    }

    @PatchMapping("/platos/{slug}/stock")
    public ResponseEntity<ApiResponse<Map<String, Object>>> cambiarStock(
            @PathVariable String slug,
            @Valid @RequestBody ActualizarStockRequest body
    ) {
        int stock = body.stock();
        cartaService.actualizarStock(slug, stock);
        return ResponseEntity.ok(ApiResponse.exito("Stock actualizado", Map.of("id", slug, "stock", stock)));
    }

    @PatchMapping("/platos/{slug}/precio")
    public ResponseEntity<ApiResponse<Map<String, Object>>> cambiarPrecio(
            @PathVariable String slug,
            @Valid @RequestBody ActualizarPrecioRequest body
    ) {
        BigDecimal precio = body.price();
        cartaService.actualizarPrecio(slug, precio);
        return ResponseEntity.ok(ApiResponse.exito("Precio actualizado", Map.of("id", slug, "price", precio)));
    }

    @PatchMapping("/platos/{slug}/destacado")
    public ResponseEntity<ApiResponse<Map<String, Object>>> alternarDestacado(@PathVariable String slug) {
        boolean featured = cartaService.alternarRecomendacionChef(slug);
        return ResponseEntity.ok(ApiResponse.exito("Estado destacado actualizado", Map.of("id", slug, "featured", featured)));
    }

    @DeleteMapping("/platos/{slug}")
    public ResponseEntity<ApiResponse<Void>> eliminarPlato(@PathVariable String slug) {
        cartaService.eliminarPlato(slug);
        return ResponseEntity.ok(ApiResponse.exito("Plato eliminado de la carta", null));
    }

    @PostMapping("/platos/reset-stock")
    public ResponseEntity<ApiResponse<List<PlatoResponse>>> restaurarStock() {
        cartaService.restaurarStockInicial();
        List<PlatoResponse> platos = cartaService.listarPlatosActivos().stream()
                .map(PlatoResponse::from)
                .toList();
        return ResponseEntity.ok(ApiResponse.exito("Stock inicial restaurado en PostgreSQL", platos));
    }

    // --- Cupones Promocionales ---

    @GetMapping("/cupones")
    public ResponseEntity<ApiResponse<List<CuponResponse>>> listarCupones() {
        List<CuponResponse> cupones = cartaService.listarCupones().stream()
                .map(CuponResponse::from)
                .toList();
        return ResponseEntity.ok(ApiResponse.exito(cupones));
    }

    @GetMapping("/cupones/validar/{codigo}")
    public ResponseEntity<ApiResponse<CuponResponse>> validarCupon(@PathVariable String codigo) {
        Cupon cupon = cartaService.validarCuponActivo(codigo);
        return ResponseEntity.ok(ApiResponse.exito("Cupón válido", CuponResponse.from(cupon)));
    }

    @PostMapping("/cupones")
    public ResponseEntity<ApiResponse<CuponResponse>> crearCupon(@Valid @RequestBody CrearCuponRequest body) {
        Cupon cupon = cartaService.guardarCupon(body.code(), body.type(), body.value());
        return ResponseEntity.ok(ApiResponse.exito("Cupón guardado en PostgreSQL", CuponResponse.from(cupon)));
    }

    @PatchMapping("/cupones/{codigo}/toggle")
    public ResponseEntity<ApiResponse<Map<String, Object>>> alternarCupon(@PathVariable String codigo) {
        boolean active = cartaService.alternarCupon(codigo);
        return ResponseEntity.ok(ApiResponse.exito("Estado del cupón actualizado", Map.of("code", codigo, "active", active)));
    }

    @DeleteMapping("/cupones/{codigo}")
    public ResponseEntity<ApiResponse<Void>> eliminarCupon(@PathVariable String codigo) {
        cartaService.eliminarCupon(codigo);
        return ResponseEntity.ok(ApiResponse.exito("Cupón eliminado", null));
    }
}
