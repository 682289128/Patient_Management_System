# Unicare Patient Management System

## Build the Java web application

Install JDK 21 (or newer) and Maven, then run these commands from the project root:

```powershell
mvn -version
mvn clean package
```

Maven downloads the project's dependencies from Maven Central. The deployable
WAR is created at `target/unicare.war`. Deploy it to a local Tomcat 11 instance;
the Servlet API is supplied by Tomcat and is not bundled in the WAR.

The web application also requires a local MySQL database initialized with
`database/schema.sql`. Configure the database connection in
`src/main/java/com/unicare/util/DBConnection.java` for your local MySQL setup.
Each team member needs their own MySQL and Tomcat installations; their
installation paths do not need to match.

## Run the web page locally

Python 3 is enough to preview the current static web pages; Maven and a database are not needed for this preview.

From the project root, run this in PowerShell:

```powershell
python -m http.server 8000 --bind 127.0.0.1 --directory src\main\webapp
```

Open [http://127.0.0.1:8000/](http://127.0.0.1:8000/) in your browser. Stop the local server with `Ctrl+C`.

This serves the HTML files only. Java servlet and database features are not connected to this preview.