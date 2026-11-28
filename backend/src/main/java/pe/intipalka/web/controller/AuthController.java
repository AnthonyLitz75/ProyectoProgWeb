package pe.intipalka.web.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pe.intipalka.web.config.AdminAuthInterceptor;
import pe.intipalka.web.config.DatabaseConnectionSingleton;
import pe.intipalka.web.dto.ApiResponse;
import pe.intipalka.web.dto.LoginRequest;
import pe.intipalka.web.dto.LoginResponse;
import pe.intipalka.web.service.AuthService;

import java.util.Map;

/**
 * CONTROLADOR MVC/REST: Autenticación Administrativa y Diagnóstico de Conexión PostgreSQL.
 */
@RestController
@RequestMapping("/api/v1")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/auth/login")
    public ResponseEntity<ApiResponse<LoginResponse>> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest
    ) {
        LoginResponse usuario = authService.autenticar(request);
        HttpSession session = httpRequest.getSession(true);
        session.setAttribute(
                AdminAuthInterceptor.SESSION_ADMIN_KEY,
                new AuthService.AdminPrincipal(usuario.username(), usuario.rol())
        );
        return ResponseEntity.ok(ApiResponse.exito("Autenticación exitosa en PostgreSQL", usuario));
    }

    @PostMapping("/auth/logout")
    public ResponseEntity<ApiResponse<Void>> logout(HttpServletRequest httpRequest) {
        String authHeader = httpRequest.getHeader("Authorization");
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            authService.revocarToken(authHeader.substring(7).trim());
        }
        HttpSession session = httpRequest.getSession(false);
        if (session != null) {
            session.invalidate();
        }
        return ResponseEntity.ok(ApiResponse.exito("Sesión cerrada correctamente", null));
    }

    @GetMapping("/auth/me")
    public ResponseEntity<ApiResponse<AuthService.AdminPrincipal>> me(HttpServletRequest httpRequest) {
        AuthService.AdminPrincipal principal =
                (AuthService.AdminPrincipal) httpRequest.getAttribute(AdminAuthInterceptor.ATTR_ADMIN_USER);
        return ResponseEntity.ok(ApiResponse.exito("Sesión administrativa válida", principal));
    }

    @GetMapping("/health")
    public ResponseEntity<ApiResponse<Map<String, Object>>> healthCheck(HttpServletRequest request) {
        Map<String, Object> completo = DatabaseConnectionSingleton.getInstance().checkDatabaseHealth();
        boolean esAdmin = request.getAttribute(AdminAuthInterceptor.ATTR_ADMIN_USER) != null;
        Map<String, Object> dbStatus = esAdmin
                ? completo
                : Map.of("conectado", Boolean.TRUE.equals(completo.get("conectado")));
        return ResponseEntity.ok(ApiResponse.exito("Servidor MVC El Intipalka operativo", dbStatus));
    }
}
