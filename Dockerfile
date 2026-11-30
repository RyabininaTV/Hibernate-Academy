FROM node:24-alpine AS frontend
WORKDIR /workspace
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig*.json ./
COPY lib ./lib
COPY scripts ./scripts
COPY artifacts ./artifacts
RUN pnpm install --frozen-lockfile
RUN PORT=5173 BASE_PATH=/ pnpm --filter @workspace/hibernate-academy run build

FROM maven:3.9-eclipse-temurin-21 AS backend
WORKDIR /build
COPY backend/pom.xml ./pom.xml
RUN mvn -q dependency:go-offline
COPY backend/src ./src
COPY --from=frontend /workspace/artifacts/hibernate-academy/dist/public ./src/main/resources/static
RUN mvn -q -DskipTests package

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN addgroup -S academy && adduser -S academy -G academy
COPY --from=backend /build/target/hibernate-academy-1.0.0.jar app.jar
USER academy
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
