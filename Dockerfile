# ===== Stage 1: Build WAR using Gradle =====
FROM gradle:8.5-jdk17 AS build
WORKDIR /app
COPY . .
RUN gradle build --no-daemon

# ===== Stage 2: Run on Tomcat =====
FROM tomcat:11.0-jdk17

# Remove default apps
RUN rm -rf /usr/local/tomcat/webapps/*

# Copy WAR from build stage
COPY --from=build /app/build/libs/*.war /usr/local/tomcat/webapps/BookGetter.war

# Expose Tomcat port
EXPOSE 8080

# Start Tomcat
CMD ["catalina.sh", "run"]
