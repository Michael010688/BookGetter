# Use official Tomcat image with JDK 17
FROM tomcat:11.0-jdk17

# Remove default Tomcat applications
RUN rm -rf /usr/local/tomcat/webapps/*

# Copy the built WAR file into Tomcat
COPY build/libs/*.war /usr/local/tomcat/webapps/BookGetter.war

# Expose Tomcat port
EXPOSE 8080

# Start Tomcat
CMD ["catalina.sh", "run"]
