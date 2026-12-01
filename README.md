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

## Deploy to Netlify

The Netlify deployment includes the React frontend and a Node.js API server at the existing `/users`, `/donors`, `/menus`, and `/requests` routes. The original Spring Boot backend remains available for local development.

Netlify Server requires Node.js 24 or later. Netlify Database provides the persistent PostgreSQL data store; the schema is defined in `frontend/netlify/database/migrations` and is provisioned when the site is linked to a Netlify Database-enabled project.

Connect the repository to the existing Netlify site and enable Netlify Database. Netlify Server and Netlify Database availability depends on the site's plan and enabled features. You can set `JWT_SECRET` with at least 32 characters; when it is absent, the API derives a stable signing key from the Netlify Database connection. To enable the forgot-password flow, also set `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, and `MAIL_PASSWORD`. The production database starts empty; local H2 records are not copied automatically.

For local work against the Netlify server and database, use `npx netlify dev` from `frontend` after linking the site and enabling Netlify Database.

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
