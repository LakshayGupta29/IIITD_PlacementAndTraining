FROM node:24-bookworm-slim AS domain
WORKDIR /app
COPY package.json package-lock.json build.mjs ./
RUN npm ci --omit=dev
COPY rules ./rules
RUN node build.mjs

FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
COPY src ./src
COPY --from=domain /app/src/main/resources/domain.js ./src/main/resources/
RUN mvn -B -DskipTests package

FROM eclipse-temurin:21-jre
WORKDIR /app
RUN mkdir /documents && chown 10001:10001 /documents
COPY --from=build /app/target/anthropod-0.1.0.jar /app/backend.jar
USER 10001:10001
ENV STORAGE_DIR=/documents
EXPOSE 8080
ENTRYPOINT ["java","-jar","/app/backend.jar"]
