# ── Build stage ──────────────────────────────────────────────
FROM maven:3.9.6-eclipse-temurin-21-jammy AS build

WORKDIR /app

# Cache dependencies first
COPY pom.xml .
RUN mvn dependency:go-offline --no-transfer-progress

# Build the app
COPY src ./src
RUN mvn clean package -DskipTests --no-transfer-progress

# ── Runtime stage ─────────────────────────────────────────────
FROM eclipse-temurin:21-jre-jammy

WORKDIR /app

COPY --from=build /app/target/restaurant-management-system-1.0.0-SNAPSHOT.jar app.jar

EXPOSE 8081

ENTRYPOINT ["java", "-jar", "app.jar"]
