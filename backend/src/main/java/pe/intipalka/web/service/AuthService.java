package pe.intipalka.web.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.intipalka.web.dto.LoginRequest;
import pe.intipalka.web.dto.LoginResponse;
import pe.intipalka.web.exception.BusinessRuleException;
import pe.intipalka.web.model.Usuario;
import pe.intipalka.web.repository.TokenRevocadoRepository;
import pe.intipalka.web.repository.UsuarioRepository;

import javax.crypto.Mac;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import javax.crypto.spec.SecretKeySpec;
import java.io.Serial;
import java.io.Serializable;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.security.spec.InvalidKeySpecException;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;
import java.util.UUID;

/**
 * CAPA DE SERVICIO: Autenticación segura (PBKDF2 con salt + tokens HMAC-SHA256
 * con jti revocable en PostgreSQL).
 */
@Service
public class AuthService {

    private static final String PBKDF2_PREFIX = "pbkdf2$";
    private static final int PBKDF2_ITERATIONS = 120_000;
    private static final int PBKDF2_KEY_BITS = 256;
    private static final long TOKEN_TTL_SECONDS = 12L * 3600L;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final UsuarioRepository usuarioRepository;
    private final TokenRevocadoRepository tokenRevocadoRepository;
    private final byte[] signingKey;

    public AuthService(
            UsuarioRepository usuarioRepository,
            @Value("${app.auth.secret:}") String configuredSecret) {
        this(usuarioRepository, null, configuredSecret, null);
    }

    public AuthService(
            UsuarioRepository usuarioRepository,
            TokenRevocadoRepository tokenRevocadoRepository,
            @Value("${app.auth.secret:}") String configuredSecret) {
        this(usuarioRepository, tokenRevocadoRepository, configuredSecret, null);
    }

    @Autowired
    public AuthService(
            UsuarioRepository usuarioRepository,
            TokenRevocadoRepository tokenRevocadoRepository,
            @Value("${app.auth.secret:}") String configuredSecret,
            Environment environment) {
        this.usuarioRepository = usuarioRepository;
        this.tokenRevocadoRepository = tokenRevocadoRepository;
        String trimmed = configuredSecret != null ? configuredSecret.trim() : "";
        boolean isProd = environment != null && environment.acceptsProfiles(Profiles.of("prod"));
        if (isProd && trimmed.length() < 32) {
            throw new IllegalStateException("En perfil prod, AUTH_SECRET debe tener al menos 32 caracteres");
        }
        if (trimmed.length() >= 32) {
            this.signingKey = trimmed.getBytes(StandardCharsets.UTF_8);
        } else {
            byte[] generated = new byte[32];
            SECURE_RANDOM.nextBytes(generated);
            this.signingKey = generated;
        }
    }

    public record AdminPrincipal(String username, String rol) implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
    }

    private record ParsedToken(String username, String rol, long exp, String jti) {
    }

    @Transactional
    public LoginResponse autenticar(LoginRequest request) {
        if (request == null || request.username() == null || request.password() == null) {
            throw new BusinessRuleException("Credenciales inválidas");
        }

        Usuario usuario = usuarioRepository.findActiveByUsername(request.username().trim())
                .orElseThrow(() -> new BusinessRuleException("Credenciales inválidas"));

        String passwordPlano = request.password();
        String storedHash = usuario.getPasswordHash() != null ? usuario.getPasswordHash() : "";

        boolean coincide;
        if (storedHash.startsWith(PBKDF2_PREFIX)) {
            coincide = verificarPbkdf2(passwordPlano, storedHash);
        } else {
            String hashIngresado = calcularSha256(passwordPlano);
            coincide = MessageDigest.isEqual(
                    hashIngresado.getBytes(StandardCharsets.UTF_8),
                    storedHash.getBytes(StandardCharsets.UTF_8));
            // Migrar transparentemente hashes SHA-256 heredados a PBKDF2 con salt
            if (coincide) {
                usuarioRepository.actualizarPasswordHash(usuario.getIdUsuario(), hashPbkdf2(passwordPlano));
            }
        }

        if (!coincide) {
            throw new BusinessRuleException("Credenciales inválidas");
        }

        usuarioRepository.registrarUltimoAcceso(usuario.getIdUsuario());

        String token = generarToken(usuario);
        return new LoginResponse(
                token,
                usuario.getUsername(),
                usuario.getNombreCompleto(),
                usuario.getRol(),
                usuario.getEmail());
    }

    public String generarToken(Usuario usuario) {
        long exp = Instant.now().getEpochSecond() + TOKEN_TTL_SECONDS;
        String jti = UUID.randomUUID().toString();
        String payload = usuario.getUsername() + "|" + usuario.getRol() + "|" + exp + "|" + jti;
        String encodedPayload = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(payload.getBytes(StandardCharsets.UTF_8));
        String signature = firmarHmac(encodedPayload);
        return encodedPayload + "." + signature;
    }

    public Optional<AdminPrincipal> validarToken(String token) {
        Optional<ParsedToken> parsed = parsearYVerificar(token);
        if (parsed.isEmpty()) {
            return Optional.empty();
        }
        ParsedToken claims = parsed.get();
        if (tokenRevocadoRepository != null && tokenRevocadoRepository.estaRevocado(claims.jti())) {
            return Optional.empty();
        }
        return Optional.of(new AdminPrincipal(claims.username(), claims.rol()));
    }

    @Transactional
    public void revocarToken(String token) {
        if (tokenRevocadoRepository == null) {
            return;
        }
        Instant now = Instant.now();
        tokenRevocadoRepository.limpiarExpirados(now);
        parsearYVerificar(token).ifPresent(
                claims -> tokenRevocadoRepository.revocar(claims.jti(), Instant.ofEpochSecond(claims.exp())));
    }

    private Optional<ParsedToken> parsearYVerificar(String token) {
        if (token == null || token.isBlank() || !token.contains(".")) {
            return Optional.empty();
        }
        String[] parts = token.split("\\.", 2);
        if (parts.length != 2) {
            return Optional.empty();
        }
        String expectedSig = firmarHmac(parts[0]);
        if (!MessageDigest.isEqual(
                expectedSig.getBytes(StandardCharsets.UTF_8),
                parts[1].getBytes(StandardCharsets.UTF_8))) {
            return Optional.empty();
        }
        try {
            String decoded = new String(Base64.getUrlDecoder().decode(parts[0]), StandardCharsets.UTF_8);
            String[] fields = decoded.split("\\|");
            if (fields.length != 4 || fields[3].isBlank()) {
                return Optional.empty();
            }
            long exp = Long.parseLong(fields[2]);
            if (Instant.now().getEpochSecond() > exp) {
                return Optional.empty();
            }
            return Optional.of(new ParsedToken(fields[0], fields[1], exp, fields[3]));
        } catch (Exception ex) {
            return Optional.empty();
        }
    }

    private String firmarHmac(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(signingKey, "HmacSHA256"));
            byte[] sig = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(sig);
        } catch (Exception ex) {
            throw new IllegalStateException("No se pudo firmar el token de sesión", ex);
        }
    }

    public static String hashPbkdf2(String textoPlano) {
        byte[] salt = new byte[16];
        SECURE_RANDOM.nextBytes(salt);
        byte[] hash = derivePbkdf2(textoPlano, salt, PBKDF2_ITERATIONS, PBKDF2_KEY_BITS);
        return PBKDF2_PREFIX
                + PBKDF2_ITERATIONS
                + "$"
                + Base64.getEncoder().encodeToString(salt)
                + "$"
                + Base64.getEncoder().encodeToString(hash);
    }

    public static boolean verificarPbkdf2(String textoPlano, String storedHash) {
        if (textoPlano == null || storedHash == null || !storedHash.startsWith(PBKDF2_PREFIX)) {
            return false;
        }
        try {
            String withoutPrefix = storedHash.substring(PBKDF2_PREFIX.length());
            String[] parts = withoutPrefix.split("\\$");
            int iterations;
            byte[] salt;
            byte[] expected;

            if (parts.length == 3) {
                iterations = Integer.parseInt(parts[0]);
                if (iterations <= 0) {
                    return false;
                }
                salt = Base64.getDecoder().decode(parts[1]);
                expected = Base64.getDecoder().decode(parts[2]);
            } else if (parts.length == 2) {
                // Compatibilidad con hashes PBKDF2 generados antes de guardar el conteo de
                // iteraciones
                iterations = PBKDF2_ITERATIONS;
                salt = Base64.getDecoder().decode(parts[0]);
                expected = Base64.getDecoder().decode(parts[1]);
            } else {
                return false;
            }

            byte[] actual = derivePbkdf2(textoPlano, salt, iterations, expected.length * 8);
            return MessageDigest.isEqual(expected, actual);
        } catch (Exception ex) {
            return false;
        }
    }

    private static byte[] derivePbkdf2(String textoPlano, byte[] salt, int iterations, int keyBits) {
        PBEKeySpec spec = new PBEKeySpec(textoPlano.toCharArray(), salt, iterations, keyBits);
        try {
            SecretKeyFactory skf = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256");
            return skf.generateSecret(spec).getEncoded();
        } catch (NoSuchAlgorithmException | InvalidKeySpecException ex) {
            throw new IllegalStateException("Algoritmo PBKDF2WithHmacSHA256 no disponible", ex);
        } finally {
            spec.clearPassword();
        }
    }

    public static String calcularSha256(String textoPlano) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] bytes = digest.digest(textoPlano.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(bytes);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("Algoritmo SHA-256 no disponible", ex);
        }
    }
}