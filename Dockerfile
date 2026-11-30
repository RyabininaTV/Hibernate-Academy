FROM maven:3.9-eclipse-temurin-21 AS backend
WORKDIR /build
COPY backend/pom.xml ./pom.xml
RUN mvn -q dependency:go-offline
COPY backend/src ./src
RUN mvn -q -DskipTests package

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN addgroup -S academy && adduser -S academy -G academy
COPY --from=backend /build/target/hibernate-academy-1.0.0.jar app.jar
USER academy
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
