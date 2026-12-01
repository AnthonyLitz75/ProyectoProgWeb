# =========================================================================
# ETAPA 1: Compilación del Backend (Maven + JDK 25)
# =========================================================================
FROM eclipse-temurin:25-jdk AS builder

WORKDIR /build

# Copiar primero los archivos de Maven para aprovechar la caché de Docker
COPY backend/.mvn/ .mvn/
COPY backend/mvnw backend/pom.xml ./

# Corregir saltos de línea de Windows (CRLF -> LF) y dar permisos de ejecución
RUN sed -i 's/\r$//' mvnw && chmod +x mvnw

# Descargar dependencias (se cachea mientras no cambie pom.xml)
RUN ./mvnw dependency:go-offline -B

# Copiar el código fuente y empaquetar el JAR (omitimos tests porque requieren Docker/Testcontainers)
COPY backend/src ./src
RUN ./mvnw package -DskipTests -B

# =========================================================================
# ETAPA 2: Imagen final ligera de producción (JRE 25)
# =========================================================================
FROM eclipse-temurin:25-jre-alpine

WORKDIR /app

# Crear usuario sin privilegios (buena práctica de seguridad)
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

# Copiar únicamente el JAR compilado desde la etapa anterior
COPY --from=builder /build/target/*.jar /app/app.jar

# Copiar solo los archivos estáticos del frontend (sin node_modules ni tests)
COPY frontend/assets /app/frontend/assets
COPY frontend/css /app/frontend/css
COPY frontend/js /app/frontend/js
COPY frontend/*.html /app/frontend/

# Asignar permisos al usuario no-root
RUN chown -R appuser:appgroup /app
USER appuser

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 CMD wget -qO- "http://127.0.0.1:${PORT:-8080}/api/v1/health" >/dev/null || exit 1

# Limitar el uso de RAM de la JVM al 75% del contenedor (ideal para planes de 512 MB)
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75.0", "-jar", "/app/app.jar"]