# Dockerfile standalone para despliegue del backend en Render (Root Directory: backend).
# Nota: El Dockerfile de la raíz construye la imagen monolítica completa (backend + frontend).

# Etapa 1: Compilación con Maven y JDK 21
FROM maven:3.9.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn dependency:go-offline -B
COPY src ./src
RUN mvn clean package -DskipTests -B

# Etapa 2: Ejecución ligera con JRE 21 sin privilegios root
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
COPY --from=build --chown=appuser:appgroup /app/target/*.jar app.jar
USER appuser
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 CMD wget -qO- "http://127.0.0.1:${PORT:-8080}/api/v1/health" >/dev/null || exit 1
ENTRYPOINT ["java", "-Xmx384m", "-jar", "app.jar"]
