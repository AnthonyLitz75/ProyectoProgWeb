package pe.intipalka.web.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.BeansException;
import org.springframework.beans.factory.config.BeanPostProcessor;
import org.springframework.context.EnvironmentAware;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;

/**
 * Inicializador automático de Base de Datos:
 * Garantiza únicamente que la base de datos 'intipalka_db' exista en PostgreSQL antes
 * de inicializar el DataSource y que Flyway ejecute las migraciones versionadas.
 */
@Component
public class DatabaseBootstrapInitializer implements BeanPostProcessor, EnvironmentAware {

    private static final Logger log = LoggerFactory.getLogger(DatabaseBootstrapInitializer.class);
    private static final String DEFAULT_TARGET_URL = "jdbc:postgresql://localhost:5432/intipalka_db";
    private static final String DEFAULT_USER = "postgres";
    private static final String DEFAULT_PASS = System.getenv().getOrDefault("DB_PASSWORD", "");

    private static volatile String configuredTargetUrl = DEFAULT_TARGET_URL;
    private static volatile String configuredUser = DEFAULT_USER;
    private static volatile String configuredPass = DEFAULT_PASS;
    private static volatile boolean aprovisionado = false;

    @Override
    public void setEnvironment(Environment environment) {
        String url = environment.getProperty("spring.datasource.url");
        String user = environment.getProperty("spring.datasource.username");
        String pass = environment.getProperty("spring.datasource.password");
        if (url != null && !url.isBlank()) configuredTargetUrl = url;
        if (user != null && !user.isBlank()) configuredUser = user;
        if (pass != null) configuredPass = pass;
        DatabaseConnectionSingleton.getInstance().configure(configuredTargetUrl, configuredUser, configuredPass);
    }

    @Override
    public Object postProcessBeforeInitialization(Object bean, String beanName) throws BeansException {
        if (bean instanceof DataSource) {
            ensureProvisioned();
        }
        return bean;
    }

    @Override
    public Object postProcessAfterInitialization(Object bean, String beanName) throws BeansException {
        if (bean instanceof DataSource ds) {
            DatabaseConnectionSingleton.getInstance().configureDataSource(ds);
        }
        return bean;
    }

    public static synchronized void ensureProvisioned() {
        if (aprovisionado) return;
        asegurarBaseDeDatos();
    }

    private static String extraerNombreBaseDatos(String targetUrl) {
        int slashIdx = targetUrl.lastIndexOf('/');
        if (slashIdx < 0 || slashIdx + 1 >= targetUrl.length()) {
            return "";
        }
        String tail = targetUrl.substring(slashIdx + 1);
        int queryIdx = tail.indexOf('?');
        return queryIdx >= 0 ? tail.substring(0, queryIdx) : tail;
    }

    private static String resolverAdminUrl(String targetUrl) {
        int slashIdx = targetUrl.lastIndexOf('/');
        if (slashIdx > 0) {
            return targetUrl.substring(0, slashIdx + 1) + "postgres";
        }
        return "jdbc:postgresql://localhost:5432/postgres";
    }

    private static void asegurarBaseDeDatos() {
        if (!"intipalka_db".equals(extraerNombreBaseDatos(configuredTargetUrl))) {
            aprovisionado = true;
            return;
        }
        String adminUrl = resolverAdminUrl(configuredTargetUrl);
        try (Connection adminConn = DriverManager.getConnection(adminUrl, configuredUser, configuredPass)) {
            boolean dbExiste;
            try (PreparedStatement ps = adminConn.prepareStatement(
                    "SELECT 1 FROM pg_database WHERE datname = 'intipalka_db'");
                 ResultSet rs = ps.executeQuery()) {
                dbExiste = rs.next();
            }
            if (!dbExiste) {
                log.info("Creando base de datos 'intipalka_db' en PostgreSQL...");
                try (Statement st = adminConn.createStatement()) {
                    st.execute("CREATE DATABASE intipalka_db WITH ENCODING 'UTF8'");
                }
            }
            aprovisionado = true;
        } catch (Exception ex) {
            log.warn("PostgreSQL aún no acepta conexiones ({})", ex.getMessage());
        }
    }
}
