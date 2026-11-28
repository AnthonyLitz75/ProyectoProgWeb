# AGENTS.md — El Intipalka Restaurante & Viñedos

## 1. Stack Tecnológico
- **Backend:** Java 21 (target) / Spring Boot 3.5.16 / JDBC (`JdbcTemplate`) sin Spring Data JPA.
- **Base de datos:** PostgreSQL 19 (`intipalka_db`), migraciones versionadas con **Flyway** (`src/main/resources/db/migration/V{N}__{descripcion}.sql`).
  - PostgreSQL local usa el puerto `5432`. Si se levanta un contenedor Docker de desarrollo (`compose.yaml`), debe usar el puerto `127.0.0.1:5433:5432`.
- **Frontend:** HTML semántico + CSS + JavaScript Vanilla con **ES Modules** nativos (`import`/`export`) en arquitectura **multipágina** ubicada en la raíz de `Intipalka/` (`index.html`, `menu.html`, `reserva.html`, `confirmacion.html`, `admin.html`, `presentacion.html`, `css/`, `js/`).
  - No introducir frameworks JS ni bundlers salvo solicitud explícita.

## 2. Arquitectura y Patrones Conservados
El backend se organiza en `pe.intipalka.web` con las capas `config/`, `controller/`, `dto/`, `exception/`, `model/`, `pattern/`, `repository/`, `repository/jdbc/` y `service/`:
- **Repository / DAO:** Interfaces en `repository/` e implementaciones JDBC en `repository/jdbc/` (`Jdbc*Repository`). Los servicios (`service/`) no deben depender directamente de `JdbcTemplate`.
- **Strategy:** `DescuentoStrategy` (`DescuentoPorcentajeStrategy`, `DescuentoMontoFijoStrategy`, `SinDescuentoStrategy`) para cálculo polimórfico de descuentos.
- **Factory:** `DescuentoStrategyFactory` y `CodigoDocumentoFactory`.
- **Singleton:** `DatabaseConnectionSingleton`, adaptado sobre el `DataSource` administrado por Spring Boot (HikariCP), con respaldo de conexión directa únicamente cuando aún no existe `DataSource`.
- **Controladores y errores:** Controladores delgados que validan con `@Valid` y nunca exponen credenciales ni detalles internos; los errores inesperados (`500`) se registran con SLF4J y responden mediante `ProblemDetail` (RFC 9457) sin filtrar `ex.getMessage()`.

## 3. Reglas de Migraciones y Seguridad
- Nunca modificar una migración Flyway ya aplicada; cualquier cambio posterior debe ir en una nueva versión `V{N}__*.sql`.
- No incluir contraseñas, tokens, claves API ni hashes de usuarios administrativos en scripts SQL versionados ni en código fuente; usar variables de entorno (`DB_PASSWORD`, `AUTH_SECRET`, `ADMIN_PASSWORD`).

## 4. Pruebas y los 3 Flujos Críticos
- **Unitarias:** JUnit 5 + Mockito en `service/` sin dependencias de base de datos ni `JdbcTemplate`.
- **Integración:** Spring Boot Test + MockMvc + **Testcontainers PostgreSQL** (no usar H2 para simular PostgreSQL).
- **E2E (Playwright):** Limitado estrictamente a los **3 flujos críticos** del sistema:
  1. **Carta + Pedido:** navegación de carta (`menu.html`), personalización/cupón y registro de comanda (`#INTI-*`).
  2. **Reserva + Consulta `#INT`:** creación de reserva con validación de mesa/horario y consulta de comprobante `#INT-*` (`reserva.html` / `confirmacion.html`).
  3. **Panel Admin:** autenticación administrativa, gestión de pedidos/mesas/carta/reportes (`admin.html`).
