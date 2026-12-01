# Blood Banking System – Backend

RESTful backend service for managing blood donors, blood inventory and blood requests using Java and Spring Boot.

## Tech Stack
Java • Spring Boot • Maven • (H2/MySQL/PostgreSQL)

## Core Features
- Donor registration and management
- Search donors by blood group and city
- Blood inventory management
- Blood request creation and fulfillment
- Basic admin statistics

## Run Locally
The default local profile uses an H2 file database, so the service can start without a separate database server. To use MySQL, set the connection before starting the service. The application no longer stores credentials in source control.

```powershell
$env:DB_URL = "jdbc:mysql://localhost:3306/blood?createDatabaseIfNotExist=true&useSSL=false&serverTimezone=UTC"
$env:DB_USERNAME = "root"
$env:DB_PASSWORD = "your-password"
$env:JWT_SECRET = "a-development-secret-with-at-least-32-characters"
.\mvnw.cmd spring-boot:run
```

For local frontend development, Vite proxies `/users`, `/donors`, `/requests`, and `/menus` to this service.

Application runs at: http://localhost:8080
