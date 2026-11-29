package pe.intipalka.web.config;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;
import pe.intipalka.web.dto.ApiResponse;
import pe.intipalka.web.service.AuthService;
import tools.jackson.databind.ObjectMapper;

import java.nio.charset.StandardCharsets;
import java.util.Optional;
import java.util.regex.Pattern;

/**
 * Interceptor de autenticación para proteger rutas administrativas de la API
 * REST (/api/v1/**).
 * Permite el acceso público únicamente a los endpoints de consulta/compra del
 * cliente
 * y exige token Bearer válido o sesión administrativa para operaciones
 * sensibles.
 */
@Component
public class AdminAuthInterceptor implements HandlerInterceptor {

    public static final String ATTR_ADMIN_USER = "intipalkaAdminUser";
    public static final String SESSION_ADMIN_KEY = "INTIPALKA_ADMIN_PRINCIPAL";

    // Lista blanca estricta: solo un segmento de código público (sin subrutas ni
    // barra final)
    private static final Pattern PUBLIC_PEDIDO_CODE = Pattern.compile("^/api/v1/pedidos/(?!historial$)[A-Za-z0-9-]+$");
    private static final Pattern PUBLIC_RESERVA_CODE = Pattern.compile("^/api/v1/reservaciones/[A-Za-z0-9-]+$");

    private final AuthService authService;
    private final ObjectMapper objectMapper;

    public AdminAuthInterceptor(AuthService authService, ObjectMapper objectMapper) {
        this.authService = authService;
        this.objectMapper = objectMapper;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler)
            throws Exception {
        String method = request.getMethod();
        if ("OPTIONS".equalsIgnoreCase(method)) {
            return true;
        }

        Optional<AuthService.AdminPrincipal> principal = extraerPrincipal(request);
        principal.ifPresent(p -> request.setAttribute(ATTR_ADMIN_USER, p));

        String path = request.getRequestURI();
        if (esRutaPublica(method, path)) {
            return true;
        }

        if (principal.isPresent()) {
            return true;
        }

        response.setStatus(HttpStatus.UNAUTHORIZED.value());
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.getWriter().write(objectMapper.writeValueAsString(
                ApiResponse.error("Autenticación administrativa requerida")));
        return false;
    }

    private Optional<AuthService.AdminPrincipal> extraerPrincipal(HttpServletRequest request) {
        String authHeader = request.getHeader("Authorization");
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            String token = authHeader.substring(7).trim();
            // Si el cliente envió Bearer explícitamente, no hacer fallback a HttpSession
            return authService.validarToken(token);
        }

        HttpSession session = request.getSession(false);
        if (session != null && session.getAttribute(SESSION_ADMIN_KEY) instanceof AuthService.AdminPrincipal p) {
            return Optional.of(p);
        }
        return Optional.empty();
    }

    private boolean esRutaPublica(String method, String path) {
        if ("POST".equalsIgnoreCase(method)
                && ("/api/v1/auth/login".equals(path) || "/api/v1/auth/logout".equals(path))) {
            return true;
        }

        if ("GET".equalsIgnoreCase(method)) {
            if ("/api/v1/health".equals(path)
                    || "/api/v1/sync".equals(path)
                    || "/api/v1/platos".equals(path)
                    || "/api/v1/mesas".equals(path)
                    || "/api/v1/chat".equals(path)
                    || path.startsWith("/api/v1/cupones/validar/")) {
                return true;
            }
            if (PUBLIC_PEDIDO_CODE.matcher(path).matches()
                    || PUBLIC_RESERVA_CODE.matcher(path).matches()) {
                return true;
            }
        }

        if ("POST".equalsIgnoreCase(method)) {
            return "/api/v1/pedidos".equals(path)
                    || "/api/v1/reservaciones".equals(path)
                    || "/api/v1/mensajes".equals(path)
                    || "/api/v1/resenas".equals(path)
                    || "/api/v1/chat".equals(path);
        }

        return false;
    }
}