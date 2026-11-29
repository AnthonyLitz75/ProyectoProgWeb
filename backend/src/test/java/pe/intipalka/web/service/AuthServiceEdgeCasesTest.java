package pe.intipalka.web.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import pe.intipalka.web.dto.LoginRequest;
import pe.intipalka.web.dto.LoginResponse;
import pe.intipalka.web.exception.BusinessRuleException;
import pe.intipalka.web.model.Usuario;
import pe.intipalka.web.repository.TokenRevocadoRepository;
import pe.intipalka.web.repository.UsuarioRepository;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceEdgeCasesTest {

    private static final String SECRET_32 = "0123456789abcdef0123456789abcdef";

    @Mock
    private UsuarioRepository usuarioRepository;

    @Mock
    private TokenRevocadoRepository tokenRevocadoRepository;

    @Test
    void constructor_enProdConSecretoCorto_lanzaIllegalStateException() {
        Environment env = mock(Environment.class);
        when(env.acceptsProfiles(any(Profiles.class))).thenReturn(true);

        assertThrows(IllegalStateException.class,
                () -> new AuthService(usuarioRepository, tokenRevocadoRepository, "corto", env));
    }

    @Test
    void constructor_conDosArgumentosYSecretoNulo_generaClaveAleatoria() {
        AuthService service = new AuthService(usuarioRepository, null);
        Usuario usuario = mock(Usuario.class);
        when(usuario.getUsername()).thenReturn("admin");
        when(usuario.getRol()).thenReturn("ADMIN");

        String token = service.generarToken(usuario);
        assertTrue(service.validarToken(token).isPresent());
        // Sin tokenRevocadoRepository, revocarToken debe salir sin error
        service.revocarToken(token);
    }

    @Test
    void autenticar_conRequestOCamposNulos_lanzaBusinessRuleException() {
        AuthService service = new AuthService(usuarioRepository, tokenRevocadoRepository, SECRET_32);

        assertThrows(BusinessRuleException.class, () -> service.autenticar(null));
        assertThrows(BusinessRuleException.class, () -> service.autenticar(new LoginRequest(null, "123")));
        assertThrows(BusinessRuleException.class, () -> service.autenticar(new LoginRequest("admin", null)));
    }

    @Test
    void autenticar_conHashSha256Heredado_migraAPbkdf2() {
        AuthService service = new AuthService(usuarioRepository, tokenRevocadoRepository, SECRET_32);
        Usuario usuario = mock(Usuario.class);
        when(usuario.getIdUsuario()).thenReturn(1);
        when(usuario.getUsername()).thenReturn("admin");
        when(usuario.getNombreCompleto()).thenReturn("Admin Intipalka");
        when(usuario.getRol()).thenReturn("ADMIN");
        when(usuario.getEmail()).thenReturn("admin@intipalka.pe");
        when(usuario.getPasswordHash()).thenReturn(AuthService.calcularSha256("Clave123!"));
        when(usuarioRepository.findActiveByUsername("admin")).thenReturn(Optional.of(usuario));

        LoginResponse res = service.autenticar(new LoginRequest("admin", "Clave123!"));

        assertNotNull(res.token());
        verify(usuarioRepository).actualizarPasswordHash(eq(1), anyString());
        verify(usuarioRepository).registrarUltimoAcceso(1);
    }

    @Test
    void autenticar_conPasswordHashNulo_lanzaBusinessRuleException() {
        AuthService service = new AuthService(usuarioRepository, tokenRevocadoRepository, SECRET_32);
        Usuario usuario = mock(Usuario.class);
        when(usuario.getPasswordHash()).thenReturn(null);
        when(usuarioRepository.findActiveByUsername("admin")).thenReturn(Optional.of(usuario));

        assertThrows(BusinessRuleException.class,
                () -> service.autenticar(new LoginRequest("admin", "Clave123!")));
    }

    @Test
    void validarToken_casosInvalidosYExpirado_retornaVacio() throws Exception {
        AuthService service = new AuthService(usuarioRepository, tokenRevocadoRepository, SECRET_32);

        assertTrue(service.validarToken(null).isEmpty());
        assertTrue(service.validarToken("   ").isEmpty());
        assertTrue(service.validarToken("sinpunto").isEmpty());
        assertTrue(service.validarToken("abc.firma-invalida").isEmpty());

        // Payload con firma válida pero formato incompleto (< 4 campos)
        String badFieldsToken = firmarPayload("admin|ADMIN", SECRET_32);
        assertTrue(service.validarToken(badFieldsToken).isEmpty());

        // Payload con firma válida pero jti en blanco
        String blankJtiToken = firmarPayload("admin|ADMIN|" + (Instant.now().getEpochSecond() + 300) + "|   ",
                SECRET_32);
        assertTrue(service.validarToken(blankJtiToken).isEmpty());

        // Payload con firma válida pero expirado
        String expiredToken = firmarPayload("admin|ADMIN|" + (Instant.now().getEpochSecond() - 60) + "|jti-1",
                SECRET_32);
        assertTrue(service.validarToken(expiredToken).isEmpty());

        // Payload con firma válida pero exp no numérico (entra al catch)
        String nonNumericExp = firmarPayload("admin|ADMIN|no-es-numero|jti-2", SECRET_32);
        assertTrue(service.validarToken(nonNumericExp).isEmpty());
    }

    @Test
    void validarYRevocarToken_conRepositorio_revocaCorrectamente() {
        AuthService service = new AuthService(usuarioRepository, tokenRevocadoRepository, SECRET_32);
        Usuario usuario = mock(Usuario.class);
        when(usuario.getUsername()).thenReturn("admin");
        when(usuario.getRol()).thenReturn("ADMIN");

        String token = service.generarToken(usuario);
        when(tokenRevocadoRepository.estaRevocado(anyString())).thenReturn(true);

        assertTrue(service.validarToken(token).isEmpty());

        service.revocarToken(token);
        verify(tokenRevocadoRepository).limpiarExpirados(any(Instant.class));
        verify(tokenRevocadoRepository).revocar(anyString(), any(Instant.class));
        verifyNoInteractions(usuarioRepository);
    }

    @Test
    void verificarPbkdf2_casosBordeYFormatoLegacy() {
        assertFalse(AuthService.verificarPbkdf2(null, "pbkdf2$100$a$b"));
        assertFalse(AuthService.verificarPbkdf2("pass", null));
        assertFalse(AuthService.verificarPbkdf2("pass", "otro$formato"));
        assertFalse(AuthService.verificarPbkdf2("pass", "pbkdf2$0$c2FsdA==$aGFzaA=="));
        assertFalse(AuthService.verificarPbkdf2("pass", "pbkdf2$solo-una-parte"));
        assertFalse(AuthService.verificarPbkdf2("pass", "pbkdf2$no-numero$c2FsdA==$aGFzaA=="));

        // Formato legacy de 2 partes (sin conteo de iteraciones): pbkdf2$<salt>$<hash>
        String hashModerno = AuthService.hashPbkdf2("Secreta123");
        String[] partes = hashModerno.split("\\$");
        String hashLegacy2Partes = "pbkdf2$" + partes[2] + "$" + partes[3];

        assertTrue(AuthService.verificarPbkdf2("Secreta123", hashLegacy2Partes));
        assertFalse(AuthService.verificarPbkdf2("OtraClave", hashLegacy2Partes));
        assertEquals(64, AuthService.calcularSha256("test").length());
    }

    private static String firmarPayload(String payload, String secret) throws Exception {
        String encoded = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(payload.getBytes(StandardCharsets.UTF_8));
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        String sig = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(mac.doFinal(encoded.getBytes(StandardCharsets.UTF_8)));
        return encoded + "." + sig;
    }
}