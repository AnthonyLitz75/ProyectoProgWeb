package pe.intipalka.web.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import pe.intipalka.web.repository.UsuarioRepository;
import pe.intipalka.web.service.AuthService;

/**
 * Bootstrap seguro del usuario administrativo inicial.
 * Si 'admin' no existe en BD y ADMIN_PASSWORD está definida en entorno, lo crea con PBKDF2.
 */
@Component
public class AdminBootstrapRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrapRunner.class);
    private static final String ADMIN_USERNAME = "admin";

    private final UsuarioRepository usuarioRepository;
    private final String adminPassword;

    public AdminBootstrapRunner(
            UsuarioRepository usuarioRepository,
            @Value("${app.auth.admin-password:}") String adminPassword
    ) {
        this.usuarioRepository = usuarioRepository;
        this.adminPassword = adminPassword;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (usuarioRepository.existsByUsername(ADMIN_USERNAME)) {
            return;
        }
        if (adminPassword == null || adminPassword.isBlank()) {
            log.warn("Usuario 'admin' no existe y ADMIN_PASSWORD no está configurada; el acceso admin requiere provisioning explícito.");
            return;
        }
        String hash = AuthService.hashPbkdf2(adminPassword.trim());
        usuarioRepository.createUserIfAbsent(
                ADMIN_USERNAME,
                hash,
                "Administrador General Intipalka",
                "admin@intipalka.local",
                "ADMIN"
        );
        log.info("Usuario administrativo inicial '{}' aprovisionado de forma segura (PBKDF2).", ADMIN_USERNAME);
    }
}
