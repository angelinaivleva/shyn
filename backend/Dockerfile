# ---- Build stage ----
FROM eclipse-temurin:17-jdk AS build
WORKDIR /app
# The script-only Maven wrapper needs unzip (and curl/wget) to fetch Maven.
RUN apt-get update \
 && apt-get install -y --no-install-recommends unzip curl \
 && rm -rf /var/lib/apt/lists/*

# Dependencies first, for layer caching.
COPY mvnw pom.xml ./
COPY .mvn .mvn
# Normalise line endings in case the repo was checked out on Windows.
RUN sed -i 's/\r$//' mvnw && chmod +x mvnw
RUN ./mvnw -B -q dependency:go-offline

COPY src src
RUN ./mvnw -B -q package -DskipTests

# ---- Runtime stage ----
FROM eclipse-temurin:17-jre
WORKDIR /app
RUN groupadd --system shyn && useradd --system --gid shyn --home-dir /app shyn
COPY --from=build /app/target/shyn-backend-1.0.0.jar /app/app.jar
RUN chown -R shyn:shyn /app
USER shyn
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
