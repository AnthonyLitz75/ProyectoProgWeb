# 🍷 El Intipalka — Plataforma Web & Panel Administrativo

Aplicación web full-stack para **El Intipalka Restaurante & Viñedos** (Valle de Ica, Perú). Combina un portal orientado al cliente (carta interactiva, carrito con cupones, reserva de mesas, reseñas y chat en vivo) con un panel administrativo sincronizado en tiempo real sobre una API REST en **Spring Boot** y **PostgreSQL**.

![Java](https://img.shields.io/badge/Java-21-ED8B00?logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.0.10-6DB33F?logo=springboot&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-18%20%2F%2019-4169E1?logo=postgresql&logoColor=white)
![SonarQube](https://img.shields.io/badge/SonarQube-Quality%20Gate%20Passed-4E9BCD?logo=sonarqube&logoColor=white)
![Coverage](https://img.shields.io/badge/Coverage-%3E80%25-brightgreen)

---

## Funcionalidades Principales

### Portal del Cliente
- **Experiencia & Tours:** Presentación del restaurante, historia, carrusel de tours enológicos, testimonios y formulario de contacto (*Escríbenos*).
- **Carta Interactiva y Carrito:** Catálogo de platos con stock en vivo, etiquetas de *Recomendación del Chef*, cálculo de totales y aplicación de cupones promocionales (porcentaje o monto fijo).
- **Reserva de Mesas:** Registro de reservaciones con verificación por código y generación de comprobante (`confirmacion.html`).
- **Chat Box en Vivo:** Comunicación en tiempo real con el administrador y modo oscuro persistente.

### Panel Administrativo (`admin.html`)
- **Pedidos en Vivo:** Seguimiento y cambio de etapas de comandas, control de pagos y emisión de boleta/ticket imprimible.
- **Gestión de Carta y Stock:** Alta, edición, eliminación y destacado de platos; bloqueo inmediato de platos agotados en la carta del cliente.
- **Cupones Promocionales:** Creación, activación/desactivación y eliminación de cupones sincronizados con el carrito.
- **Mapa Visual de Mesas y Reservas:** Control de estados (*Libre*, *Reservada*, *Ocupada*) y gestión de reservaciones.
- **Atención al Cliente:** Moderación de reseñas, gestión de consultas y respuesta en vivo en el Chat Box.
- **Reportes y Estadísticas:** Gráficos de recaudación, ranking de demanda, meta diaria de ventas y exportación a **Excel (`.xlsx`)**.

---

## Arquitectura y Stack Tecnológico

| Capa | Tecnologías y Prácticas |
| :--- | :--- |
| **Backend** | Java 21, Spring Boot 4.0.10, Spring Web MVC (`@RestController`), Spring JDBC, Bean Validation |
| **Base de Datos** | PostgreSQL 18 / 19, migraciones versionadas con Flyway (`V1`–`V4`) |
| **Seguridad** | Hashing **PBKDF2WithHmacSHA256** con salt (migración transparente desde SHA-256), tokens **HMAC-SHA256** con `jti` revocable en BD e interceptor de autenticación administrativa |
| **Patrones de Diseño** | **Strategy** (`DescuentoPorcentajeStrategy`, `DescuentoMontoFijoStrategy`), **Factory** (`DescuentoStrategyFactory`, `CodigoDocumentoFactory`), arquitectura en capas (Controller, Service, Repository, DTO) |
| **Frontend** | HTML5 semántico y accesible (ARIA), CSS3 modular con soporte Dark Mode, Vanilla JavaScript (ES Modules) |
| **Calidad y Testing** | JUnit 5, Mockito, JaCoCo, SonarQube Community Edition |

---

## Estructura del Monorepo

```text
Intipalka/
├── backend/
│   ├── src/main/java/pe/intipalka/web/
│   │   ├── config/          # Interceptores de autenticación y configuración web
│   │   ├── controller/      # Controladores REST (/api/v1/*) y vistas
│   │   ├── dto/             # Records de entrada y salida
│   │   ├── exception/       # Manejo centralizado de errores y reglas de negocio
│   │   ├── model/           # Entidades de dominio
│   │   ├── pattern/         # Patrones Strategy y Factory
│   │   ├── repository/      # Repositorios JDBC sobre PostgreSQL
│   │   └── service/         # Lógica de negocio, AuthService y ReporteExcelService
│   ├── src/main/resources/
│   │   └── db/migration/    # Migraciones SQL (Flyway)
│   └── src/test/            # Pruebas unitarias (JUnit 5 + Mockito)
├── frontend/
│   ├── assets/              # Imágenes e íconos SVG
│   ├── css/                 # Hojas de estilo modulares y tema oscuro
│   ├── js/
│   │   ├── core/            # Cliente API, utilidades DOM y configuración
│   │   ├── features/        # Módulos de negocio (admin, carrito, reservas, chat)
│   │   └── pages/           # Puntos de entrada por página
│   ├── index.html
│   ├── menu.html
│   ├── reserva.html
│   ├── confirmacion.html
│   └── admin.html
├── sonar-project.properties # Configuración de análisis estático y cobertura
└── README.md