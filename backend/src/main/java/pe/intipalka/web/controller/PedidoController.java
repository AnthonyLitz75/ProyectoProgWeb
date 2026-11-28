package pe.intipalka.web.controller;

import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pe.intipalka.web.dto.ApiResponse;
import pe.intipalka.web.dto.CambiarEtapaPedidoRequest;
import pe.intipalka.web.dto.CrearPedidoRequest;
import pe.intipalka.web.dto.PedidoResponse;
import pe.intipalka.web.model.Pedido;
import pe.intipalka.web.service.PedidoService;

import java.util.List;
import java.util.Map;

/**
 * CONTROLADOR MVC/REST: Comandas, Carrito de Pedidos y Seguimiento en Tiempo Real.
 */
@RestController
@RequestMapping("/api/v1/pedidos")
public class PedidoController {

    private final PedidoService pedidoService;

    public PedidoController(PedidoService pedidoService) {
        this.pedidoService = pedidoService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<PedidoResponse>>> listarEnVivo() {
        List<PedidoResponse> pedidos = pedidoService.listarPedidosEnVivo().stream()
                .map(PedidoResponse::from)
                .toList();
        return ResponseEntity.ok(ApiResponse.exito(pedidos));
    }

    @GetMapping("/historial")
    public ResponseEntity<ApiResponse<List<PedidoResponse>>> listarHistorial() {
        List<PedidoResponse> pedidos = pedidoService.listarPedidosHistoricos().stream()
                .map(PedidoResponse::from)
                .toList();
        return ResponseEntity.ok(ApiResponse.exito(pedidos));
    }

    @GetMapping("/{codigo}")
    public ResponseEntity<ApiResponse<PedidoResponse>> obtenerPorCodigo(@PathVariable String codigo) {
        return ResponseEntity.ok(ApiResponse.exito(PedidoResponse.from(pedidoService.obtenerPorCodigo(codigo))));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<PedidoResponse>> crearPedido(@Valid @RequestBody CrearPedidoRequest request) {
        Pedido creado = pedidoService.registrarPedido(request);
        return ResponseEntity.ok(ApiResponse.exito("Pedido registrado en PostgreSQL", PedidoResponse.from(creado)));
    }

    @PatchMapping("/{codigo}/etapa")
    public ResponseEntity<ApiResponse<PedidoResponse>> cambiarEtapa(
            @PathVariable String codigo,
            @Valid @RequestBody CambiarEtapaPedidoRequest body
    ) {
        Pedido actualizado = pedidoService.cambiarEtapa(codigo, body.stage());
        return ResponseEntity.ok(ApiResponse.exito("Etapa de comanda actualizada", PedidoResponse.from(actualizado)));
    }

    @PatchMapping("/{codigo}/pago")
    public ResponseEntity<ApiResponse<Map<String, Object>>> alternarPago(@PathVariable String codigo) {
        boolean pagado = pedidoService.alternarPago(codigo);
        return ResponseEntity.ok(ApiResponse.exito("Estado de pago actualizado", Map.of("code", codigo, "paid", pagado)));
    }

    @DeleteMapping("/{codigo}")
    public ResponseEntity<ApiResponse<Void>> eliminarPedido(@PathVariable String codigo) {
        pedidoService.eliminarYLiberarMesa(codigo);
        return ResponseEntity.ok(ApiResponse.exito("Pedido eliminado y mesa liberada", null));
    }
}
