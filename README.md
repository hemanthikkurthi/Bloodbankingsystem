# BloodBridge

BloodBridge is a full-stack blood banking system created and maintained by **Hemanth Ikkurthi**. It connects donor management, blood inventory, and blood request workflows in one clean workspace.

## Features

- Donor registration and management
- Blood inventory tracking across all blood groups
- Blood request creation, acceptance, and fulfillment status
- Role-based workspace navigation
- JWT-based sign-in and account registration
- Responsive React interface for desktop and mobile

## Technology

- **Frontend:** React, Vite, JavaScript, CSS
- **Backend:** Java 21, Spring Boot, Spring Data JPA, Maven
- **Database:** H2 for local development or MySQL for deployment

## Project Structure

```text
BloodBankingSystem-main/
├── backend/       Spring Boot REST API
├── frontend/      React and Vite application
└── README.md
```

## Run Locally

### Backend

Java 21 is required. The default configuration uses a local H2 database, so no database server is required for development.

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

The API starts at `http://localhost:8080`.

To use MySQL instead, set these environment variables before starting the backend:

```powershell
$env:DB_URL = "jdbc:mysql://localhost:3306/blood?createDatabaseIfNotExist=true&useSSL=false&serverTimezone=UTC"
$env:DB_USERNAME = "root"
$env:DB_PASSWORD = "your-password"
$env:JWT_SECRET = "a-development-secret-with-at-least-32-characters"
```

### Frontend

```powershell
cd frontend
npm install
npm run dev
```

The frontend starts at `http://localhost:5173` and proxies API requests to the backend.

## Validation

```powershell
cd frontend
npm run lint
npm run build

cd ..\backend
.\mvnw.cmd test
```

## Author

**Hemanth Ikkurthi**

GitHub: [@hemanthikkurthi](https://github.com/hemanthikkurthi)
