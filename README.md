# Ticket Booking System

Full-stack ticket booking system with a Spring Boot backend (`backend/`) and frontend (`frontend/`).

## Tech Stack (Backend)
- **Java 21**, **Gradle**
- **Spring Boot 4.2.0** (Web MVC, Data JPA, Validation, Security)
- **MySQL** (`mysql-connector-j`, Hibernate `ddl-auto=validate`, UTC timezone)
- **JWT** (`io.jsonwebtoken:jjwt` HS256)
- **OpenAPI / Swagger** (`springdoc-openapi-starter-webmvc-ui`)
- **Testing & Coverage**: JUnit 5, Mockito, Spring Security Test, JaCoCo

## Prerequisites
- Java 21
- MySQL running on `localhost:3306` with two pre-created databases:
  - `ticketbooking` (development)
  - `ticketbooking_test` (tests)
  Both containing `users`, `events`, and `bookings` tables.

## Environment Variables
| Variable | Default | Description |
| --- | --- | --- |
| `DB_URL` | `jdbc:mysql://localhost:3306/ticketbooking?serverTimezone=UTC&useSSL=false&allowPublicKeyRetrieval=true` | Main database JDBC URL |
| `TEST_DB_URL` | `jdbc:mysql://localhost:3306/ticketbooking_test?serverTimezone=UTC&useSSL=false&allowPublicKeyRetrieval=true` | Test database JDBC URL |
| `DB_USERNAME` | `root` | MySQL username |
| `DB_PASSWORD` | *(empty)* | MySQL password |
| `JWT_SECRET` | *(dev fallback)* | HS256 signing secret (at least 256 bits) |
| `JWT_EXPIRATION_MS` | `86400000` | JWT expiration in milliseconds (24h) |

## Running Tests
```powershell
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your-mysql-password"
cd backend
.\gradlew.bat test
```

## Running the Backend
```powershell
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your-mysql-password"
cd backend
.\gradlew.bat bootRun
```
- API base URL: `http://localhost:8080`
- Swagger UI: `http://localhost:8080/swagger-ui.html`

## Implemented Endpoints
- `POST /api/auth/register` — Register a `USER` (`{name, email, password}`) → `201 Created`
- `POST /api/auth/login` — Authenticate and receive a Bearer JWT (`{email, password}`) → `200 OK`

All other endpoints require `Authorization: Bearer <token>` and return JSON errors (`401` / `403`).

## Generating an Admin Password Hash
Run `com.incubyte_task.TicketBookingSystem.util.PasswordHashGenerator` (in `backend/src/test`) with the plain password as the first argument to print a BCrypt hash.
