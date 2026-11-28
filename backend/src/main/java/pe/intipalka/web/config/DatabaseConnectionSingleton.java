package pe.intipalka.web.config;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.DatabaseMetaData;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * PATRÓN DE DISEÑO: SINGLETON (Thread-Safe mediante Initialization-on-demand holder idiom).
 * Provee una instancia única global de configuración y verificación JDBC sobre el DataSource
 * administrado por Spring Boot (HikariCP), con respaldo directo únicamente antes del arranque del pool.
 */
public final class DatabaseConnectionSingleton {

    private static final String DEFAULT_URL = "jdbc:postgresql://localhost:5432/intipalka_db";
    private static final String DEFAULT_USER = "postgres";
    private static final String DEFAULT_PASS = System.getenv().getOrDefault("DB_PASSWORD", "");

    private volatile DataSource dataSource;
    private volatile String jdbcUrl;
    private volatile String username;
    private volatile String password;

    private DatabaseConnectionSingleton() {
        this.jdbcUrl = DEFAULT_URL;
        this.username = DEFAULT_USER;
        this.password = DEFAULT_PASS;
    }

    private static final class InstanceHolder {
        private static final DatabaseConnectionSingleton INSTANCE = new DatabaseConnectionSingleton();
    }

    public static DatabaseConnectionSingleton getInstance() {
        return InstanceHolder.INSTANCE;
    }

    public synchronized void configure(String jdbcUrl, String username, String password) {
        if (jdbcUrl != null && !jdbcUrl.isBlank()) this.jdbcUrl = jdbcUrl;
        if (username != null && !username.isBlank()) this.username = username;
        if (password != null) this.password = password;
    }

    public synchronized void configureDataSource(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    public Connection openDirectConnection() throws SQLException {
        DataSource ds = this.dataSource;
        if (ds != null) {
            return ds.getConnection();
        }
        return DriverManager.getConnection(jdbcUrl, username, password);
    }

    public Map<String, Object> checkDatabaseHealth() {
        Map<String, Object> health = new LinkedHashMap<>();
        try (Connection conn = openDirectConnection()) {
            DatabaseMetaData meta = conn.getMetaData();
            health.put("conectado", true);
            health.put("motor", meta.getDatabaseProductName());
            health.put("version", meta.getDatabaseProductVersion());
            health.put("baseDatos", conn.getCatalog());
            health.put("patronConexion", dataSource != null ? "Singleton + DataSource (HikariCP)" : "Singleton + JDBC Directo");
        } catch (SQLException ex) {
            health.put("conectado", false);
            health.put("detalleError", ex.getMessage());
        }
        return health;
    }
}
