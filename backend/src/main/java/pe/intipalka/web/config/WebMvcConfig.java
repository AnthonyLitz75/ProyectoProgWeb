package pe.intipalka.web.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.filter.ShallowEtagHeaderFilter;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Arrays;

/**
 * Configuración MVC:
 * 1. Restringe CORS a los orígenes permitidos (desarrollo local y dominio
 * configurado).
 * 2. Protege las rutas administrativas de /api/v1/** mediante
 * AdminAuthInterceptor.
 * 3. Expone con rutas absolutas normalizadas únicamente las vistas HTML, CSS,
 * JS y Assets.
 */
@Configuration
public class WebMvcConfig implements WebMvcConfigurer {

    private final AdminAuthInterceptor adminAuthInterceptor;
    private final String[] allowedOrigins;

    public WebMvcConfig(
            AdminAuthInterceptor adminAuthInterceptor,
            @Value("${app.cors.allowed-origins:}") String[] allowedOrigins,
            Environment environment) {
        this.adminAuthInterceptor = adminAuthInterceptor;
        this.allowedOrigins = Arrays.stream(allowedOrigins)
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toArray(String[]::new);

        if (environment != null && environment.acceptsProfiles(Profiles.of("prod"))) {
            if (this.allowedOrigins.length == 0
                    || Arrays.stream(this.allowedOrigins).anyMatch(origin -> origin.contains("*"))) {
                throw new IllegalStateException(
                        "En perfil prod, CORS_ALLOWED_ORIGINS debe declarar orígenes explícitos sin comodines (*)");
            }
        }
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOriginPatterns(allowedOrigins)
                .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
                .allowedHeaders("Content-Type", "Authorization")
                .exposedHeaders("Content-Disposition", "Content-Length");
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(adminAuthInterceptor).addPathPatterns("/api/v1/**");
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        Path cwd = Paths.get("").toAbsolutePath().normalize();
        Path frontendDir = resolveFrontendDir(cwd);

        String frontendUri = frontendDir.toUri().toString();
        if (!frontendUri.endsWith("/")) {
            frontendUri = frontendUri + "/";
        }

        registry.addResourceHandler("/css/**").addResourceLocations(frontendUri + "css/");
        registry.addResourceHandler("/js/**").addResourceLocations(frontendUri + "js/");
        registry.addResourceHandler("/assets/**").addResourceLocations(frontendUri + "assets/");
        registry.addResourceHandler("/*.html").addResourceLocations(frontendUri);
    }

    private Path resolveFrontendDir(Path cwd) {
        Path siblingFrontend = cwd.resolve("../frontend").normalize();
        if (Files.isDirectory(siblingFrontend)) {
            return siblingFrontend; // Cuando se ejecuta desde Intipalka/backend/
        }
        Path childFrontend = cwd.resolve("frontend").normalize();
        if (Files.isDirectory(childFrontend)) {
            return childFrontend; // Cuando se ejecuta desde Intipalka/ (ej. desde el IDE)
        }
        return cwd; // Respaldo
    }

    @Bean
    public FilterRegistrationBean<ShallowEtagHeaderFilter> syncEtagFilter() {
        FilterRegistrationBean<ShallowEtagHeaderFilter> registration = new FilterRegistrationBean<>(
                new ShallowEtagHeaderFilter());
        registration.addUrlPatterns("/api/v1/sync");
        return registration;
    }

    @Bean
    public FilterRegistrationBean<OncePerRequestFilter> securityHeadersFilter() {
        FilterRegistrationBean<OncePerRequestFilter> registration = new FilterRegistrationBean<>(
                new OncePerRequestFilter() {
                    @Override
                    protected void doFilterInternal(
                            HttpServletRequest request,
                            HttpServletResponse response,
                            FilterChain filterChain) throws ServletException, IOException {
                        response.setHeader("X-Content-Type-Options", "nosniff");
                        response.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
                        filterChain.doFilter(request, response);
                    }
                });
        registration.addUrlPatterns("/*");
        return registration;
    }
}