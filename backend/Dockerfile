FROM eclipse-temurin:21-jre-jammy AS runtime

WORKDIR /app

# Copy the built JAR (run mvn package first)
COPY target/restaurant-management-system-*.jar app.jar

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "app.jar"]
