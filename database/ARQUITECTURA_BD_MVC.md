# Arquitectura MVC, Patrones de Diseño y Base de Datos PostgreSQL — El Intipalka

## 1. Conexión y Motor de Base de Datos
- **Motor:** PostgreSQL 19.0 (`localhost:5432`)
- **Base de Datos creada:** `intipalka_db` (Codificación `UTF8`, Normalización 3FN)
- **Usuario:** `postgres`
- **Scripts SQL incluidos:**
  - `database/01_schema.sql`: DDL completo (12 tablas relacionales, restricciones `CHECK`, claves foráneas `REFERENCES`, índices parciales, 2 vistas analíticas y 8 triggers `PL/pgSQL`).
  - `database/02_seed.sql`: DML inicial con los usuarios cifrados (`SHA-256`), 3 categorías, 16 platos reales de la carta, 3 ambientes, croquis de 12 mesas, 3 cupones promocionales, pedidos activos e históricos con detalle, reservaciones, consultas, reseñas, chat en vivo y configuración operativa.

---

## 2. Diagrama Entidad-Relación (PostgreSQL `intipalka_db`)

```mermaid
erDiagram
    CATEGORIAS_PLATO ||--o{ PLATOS : clasifica
    ZONAS_RESTAURANTE ||--o{ MESAS : agrupa
    ZONAS_RESTAURANTE ||--o{ RESERVACIONES : ubica
    MESAS ||--o{ PEDIDOS : atiende
    MESAS ||--o{ RESERVACIONES : asigna
    CUPONES ||--o{ PEDIDOS : descuenta
    PEDIDOS ||--|{ DETALLE_PEDIDOS : contiene
    PLATOS ||--o{ DETALLE_PEDIDOS : referencia

    USUARIOS {
        serial id_usuario PK
        varchar username UK
        varchar password_hash
        varchar nombre_completo
        varchar rol
        boolean activo
    }
    CATEGORIAS_PLATO {
        serial id_categoria PK
        varchar slug UK
        varchar nombre UK
        smallint orden_visual
    }
    PLATOS {
        serial id_plato PK
        varchar codigo_slug UK
        int id_categoria FK
        varchar nombre
        numeric precio
        int stock_actual
        boolean es_recomendacion_chef
        boolean eliminado
    }
    ZONAS_RESTAURANTE {
        serial id_zona PK
        varchar codigo UK
        varchar nombre_corto
        varchar nombre_completo
    }
    MESAS {
        serial id_mesa PK
        smallint numero_mesa UK
        varchar nombre_mesa UK
        int id_zona FK
        smallint capacidad_personas
        varchar estado
        varchar cliente_actual
    }
    CUPONES {
        serial id_cupon PK
        varchar codigo UK
        varchar tipo_descuento
        numeric valor
        boolean activo
    }
    PEDIDOS {
        serial id_pedido PK
        varchar codigo_pedido UK
        varchar nombre_cliente
        int id_mesa FK
        int id_cupon FK
        varchar metodo_pago
        numeric subtotal
        numeric monto_descuento
        numeric igv
        numeric total
        smallint etapa
        boolean pagado
    }
    DETALLE_PEDIDOS {
        serial id_detalle PK
        int id_pedido FK
        int id_plato FK
        int cantidad
        numeric precio_unitario
        text nota_personalizacion
        numeric subtotal_linea
    }
    RESERVACIONES {
        serial id_reservacion PK
        varchar codigo_reserva UK
        varchar nombre_cliente
        date fecha_reserva
        varchar hora_reserva
        int id_zona FK
        int id_mesa FK
        varchar estado
    }
    MENSAJES_CONTACTO {
        serial id_mensaje PK
        varchar codigo_mensaje UK
        varchar nombre_cliente
        varchar email
        varchar estado
    }
    RESENAS {
        serial id_resena PK
        varchar codigo_resena UK
        varchar nombre_cliente
        smallint calificacion
        boolean publicada
    }
    MENSAJES_CHAT_VIVO {
        serial id_chat PK
        varchar remitente
        varchar autor
        text texto
    }
```

---

## 3. Arquitectura MVC en capas + Patrones de Diseño (Java 21 + Spring Boot 3.4)

```mermaid
flowchart LR
    subgraph V["VISTA (View)"]
        H1["index.html / menu.html"]
        H2["reserva.html / confirmacion.html"]
        H3["admin.html"]
        APIJS["js/core/api-client.js (Facade + Adapter)"]
    end

    subgraph C["CONTROLADOR (Controller)"]
        VC["VistaWebController"]
        AC["AuthController"]
        CC["CartaController"]
        PC["PedidoController"]
        RC["ReservacionController"]
        ATC["AtencionClienteController"]
    end

    subgraph S["SERVICIOS & PATRONES GoF"]
        SV["Auth / Carta / Pedido / Reservacion Service"]
        ST["Strategy: DescuentoStrategy"]
        FC["Factory: DescuentoStrategyFactory & CodigoDocumentoFactory"]
    end

    subgraph M["MODELO & REPOSITORY / DAO"]
        REPO["Interfaces Repository (DIP - SOLID)"]
        JDBC["Implementaciones JdbcRepository"]
        SING["DatabaseConnectionSingleton + HikariCP"]
        PG[("PostgreSQL 19\nintipalka_db")]
    end

    H1 & H2 & H3 --> APIJS
    APIJS <-->|REST JSON| AC & CC & PC & RC & ATC
    VC -->|Forward Vistas| H1 & H2 & H3
    AC & CC & PC & RC & ATC --> SV
    SV --> ST & FC
    SV --> REPO
    REPO --> JDBC
    JDBC --> SING --> PG
```

### Patrones de Diseño Implementados
1. **MVC (Modelo - Vista - Controlador):**
   - **Modelo (`pe.intipalka.web.model`):** Entidades POJO desacopladas de la interfaz gráfica.
   - **Vista (`*.html`, `css/*`, `js/core/*`, `js/components/*`, `js/features/*`, `js/pages/*`):** Interfaz responsiva del cliente y dashboard administrativo en ES Modules.
   - **Controlador (`pe.intipalka.web.controller`):** `VistaWebController` (rutas de vistas) y Controladores `@RestController` delgados que delegan toda la lógica a Servicios.
2. **Singleton (`DatabaseConnectionSingleton`):** Instancia única *thread-safe* (Bill Pugh Holder Idiom) para verificación directa de metadatos JDBC junto al pool HikariCP.
3. **Repository / DAO (`pe.intipalka.web.repository` y `repository.jdbc`):** Separación entre contratos (interfaces) y consultas SQL parametrizadas (`PreparedStatement` vía `JdbcTemplate`), previniendo inyección SQL al 100% y aplicando **Inversión de Dependencias (SOLID)**.
4. **Strategy (`DescuentoStrategy`, `DescuentoPorcentajeStrategy`, `DescuentoMontoFijoStrategy`, `SinDescuentoStrategy`):** Cálculo polimórfico de descuentos promocionales cumpliendo el **Principio Abierto/Cerrado (SOLID)**.
5. **Factory Method / Simple Factory (`DescuentoStrategyFactory`, `CodigoDocumentoFactory`):** Instanciación limpia de estrategias de descuento y generación uniforme de comprobantes (`#INTI-XXXX`, `#INT-XXXXX`, `#MSJ-XXXX`, `#REV-XXX`).
6. **DTO + Static Factory (`ApiResponse<T>`, Java `record`):** Contratos de transferencia inmutables validados con Jakarta Bean Validation (`@Valid`, `@NotBlank`, `@Positive`).
7. **Facade + Adapter en Frontend (`js/core/api-client.js`):** Encapsula las peticiones `fetch()` hacia PostgreSQL y mantiene respaldo local automático.

---

## 4. Cómo Ejecutar el Proyecto
1. Configura `DB_PASSWORD` y `ADMIN_PASSWORD` (o revisa `application.properties`) y haz doble clic en **`iniciar-intipalka.bat`** (o ejecuta `.\mvnw.cmd spring-boot:run` en la terminal).
2. Abre en tu navegador:
   - **Portal Principal:** `http://localhost:8080/`
   - **La Carta y Carrito:** `http://localhost:8080/carta`
   - **Reserva de Mesas:** `http://localhost:8080/reservas`
   - **Panel Administrador:** `http://localhost:8080/admin` (Usuario: `admin` / contraseña definida en `ADMIN_PASSWORD`)
   - **Estado de Salud PostgreSQL:** `http://localhost:8080/api/v1/health`
