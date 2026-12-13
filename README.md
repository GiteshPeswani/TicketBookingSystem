# Seatr

Box-office ticket booking system for browsing, searching, booking, and managing live events — built for the Incubyte TDD Kata.

---

## Features

- **Users**
  - Register, sign in (stateless JWT), and reset forgotten passwords via email link.
  - Browse upcoming events and filter by name, venue, category, UTC date range, and price range.
  - Interactive 3D seat map (auditorium layout or curved 3D stadium bowl for `SPORTS`) with a first-person seat-view preview.
  - Simulated Card / UPI checkout with atomic seat reservation, automatic PDF e-ticket & payment receipt email attachments, and self-service cancellation with automatic refund.
  - Light and dark paper-ink themes.
- **Admins**
  - Create, edit, and delete upcoming events (deletion blocked if bookings exist).
  - Add seat capacity atomically to existing events.

---

## Tech Stack

![Java](https://img.shields.io/badge/Java-21-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-4.2.0-6DB33F?style=for-the-badge&logo=springboot&logoColor=white)
![Gradle](https://img.shields.io/badge/Gradle-9.9.4-02303A?style=for-the-badge&logo=gradle&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.0.16+-4479A1?style=for-the-badge&logo=mysql&logoColor=white)
![Spring Security](https://img.shields.io/badge/Spring_Security-JWT-6DB33F?style=for-the-badge&logo=springsecurity&logoColor=white)
![Angular](https://img.shields.io/badge/Angular-20.3-DD0031?style=for-the-badge&logo=angular&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3.5-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![JUnit5](https://img.shields.io/badge/JUnit_5-Mockito-25A162?style=for-the-badge&logo=junit5&logoColor=white)

- **Backend**: Java 21, Spring Boot `4.2.0`, Gradle (`9.9.4` wrapper), MySQL `8.0.16+` (`mysql-connector-j`), Spring Security + `jjwt 0.12.6`, Spring Data JPA + Specifications, `springdoc-openapi 3.0.0`, OpenPDF `2.0.3`, Spring Mail, JUnit 5 + Mockito + MockMvc, JaCoCo.
- **Frontend**: Angular `20.3.0` (standalone components, signals, functional guards/interceptors), Tailwind CSS `4.3.5`, TypeScript (strict), Karma `6.4` + Jasmine `5.9`.

---

## Architecture

### System Flow

```mermaid
flowchart LR
    UI["Angular 20 SPA\n(Signals + Tailwind)"] -->|Bearer JWT + JSON| SEC["Spring Security\n(CORS + JWT Filter)"]
    SEC --> CTRL["REST Controllers\n(Auth / Events / Bookings)"]
    CTRL --> SVC["Service Layer\n(@Transactional + Clock)"]
    SVC --> REPO["JPA Repositories\n(Atomic SQL + Specs)"]
    REPO --> DB[("MySQL 8.0\nUTC Timestamps")]
    SVC --> PG["PaymentGateway\n(MockPaymentGateway)"]
    SVC --> MAIL["TicketPdfService\n+ EmailService"]
```

### Booking & Payment Sequence

```mermaid
sequenceDiagram
    actor U as User
    participant FE as Angular Booking Modal
    participant TOK as MockTokenizerService
    participant API as BookingController
    participant SVC as BookingService (@Transactional)
    participant DB as MySQL (events/bookings/payments)
    participant PG as MockPaymentGateway
    participant PDF as TicketPdfService + Mail

    U->>FE: Pick seats & enter Card/UPI
    FE->>TOK: tokenize(method, details)
    TOK-->>FE: "tok_success" / "tok_declined"
    FE->>API: POST /api/events/{id}/book {tickets, payment}
    API->>SVC: bookEvent(id, req, email)
    SVC->>DB: reserveSeats(id, tickets, now)
    alt seats unavailable or started
        DB-->>SVC: 0 rows
        SVC-->>FE: 409 Conflict (no booking/payment)
    else seats reserved
        SVC->>DB: save Booking (CONFIRMED)
        SVC->>PG: charge(totalPrice, "INR", method, token)
        alt tok_declined
            PG-->>SVC: PaymentDeclinedException
            SVC-->>FE: 402 Payment Required (tx rolls back)
        else tok_success
            PG-->>SVC: TXN-XXXXXXXXXXXX
            SVC->>DB: save Payment (SUCCESS)
            SVC->>PDF: send ticket + receipt PDFs
            SVC-->>FE: 201 BookingResponse (PAID + TXN ref)
        end
    end
```

### Folder Structure

```text
├── backend/
│   ├── db/schema.sql
│   ├── gradlew / gradlew.bat
│   └── src/main/java/com/incubyte_task/TicketBookingSystem/
│       ├── config/       # Security, CORS, Clock, OpenAPI
│       ├── controller/   # Thin REST endpoints + OpenAPI annotations
│       ├── dto/          # Request/Response records (no entity leaks)
│       ├── entity/       # JPA entities & enums (UTC LocalDateTime, BigDecimal)
│       ├── exception/    # Custom exceptions + @RestControllerAdvice
│       ├── repository/   # JpaRepository + JpaSpecificationExecutor
│       ├── security/     # JWT service, filter, 401/403 JSON handlers
│       └── service/      # Business logic, mappers, PDF & email services
└── frontend/
    └── src/app/
        ├── core/         # Auth, bookings, events, payments, interceptors, guards, errors
        ├── layout/       # Navbar, Footer
        ├── shared/       # UI primitives (Modal, TicketCard, AppButton, Toast, OfflineBanner) & pure utils
        └── features/     # Lazy-loaded auth, events (3D seat map/view + checkout), bookings, admin
```

### Key Design Decisions
- **Layering**: `controller -> service -> repository` with dedicated mappers and DTOs; zero business logic in controllers.
- **No overselling**: Atomic conditional `UPDATE` (`seatsAvailable >= :n AND eventDateTime > :now`) inside a single `@Transactional` method; if `0` rows update, the exact cause (`404` / `409` started / sold out / insufficient seats) is resolved.
- **Idempotent cancellation & single refund**: Atomic `UPDATE Booking SET status = CANCELLED WHERE id = :id AND status = CONFIRMED` ensures concurrent cancels restore seats and trigger `PaymentGateway.refund(...)` at most once.
- **Price snapshot**: `totalPrice = event.ticketPrice * tickets` is computed and persisted at booking time.
- **UTC in DB, local in UI**: Hibernate `jdbc.time_zone=UTC`, MySQL `serverTimezone=UTC`, injected `java.time.Clock` for deterministic tests, and `Intl.DateTimeFormat` in Angular.
- **Stateless JWT & Angular signals**: Bearer JWT validated per request; frontend uses standalone components, signals, and functional interceptors/guards.

---

## Prerequisites

- **JDK 21**
- **Gradle Wrapper** (included in `backend/gradlew` and `backend/gradlew.bat`)
- **Node.js 20+** and **Angular CLI 20** (`npx ng`)
- **MySQL 8.0.16+** (required so `CHECK` constraints are enforced)

---

## Database Setup

Two MySQL databases are used:
- `ticketbooking`: development / runtime database.
- `ticketbooking_test`: dedicated integration-test database (wiped before each test class so dev data is never lost).

Run [backend/db/schema.sql](backend/db/schema.sql) in MySQL Workbench or the `mysql` CLI to create both databases and all tables (`users`, `events`, `bookings`, `payments`):

```bash
mysql -u root -p < backend/db/schema.sql
```

---

## Backend Setup & Run

Configure environment variables (defaults in `application.yaml` are for local dev only; override all secrets in real environments):

| Variable | Description | Example Value |
| --- | --- | --- |
| `DB_URL` | Runtime JDBC URL (UTC) | `jdbc:mysql://localhost:3306/ticketbooking?serverTimezone=UTC&useSSL=false&allowPublicKeyRetrieval=true` |
| `DB_USERNAME` | MySQL username | `root` |
| `DB_PASSWORD` | MySQL password | `your_mysql_password` |
| `JWT_SECRET` | HS256 signing key (min 32 chars) | `replace-with-a-random-32-plus-char-secret-key` |
| `JWT_EXPIRATION_MS` | Token TTL in ms | `86400000` |
| `CORS_ALLOWED_ORIGINS` | Allowed frontend origin(s) | `http://localhost:4200` |

**PowerShell:**
```powershell
$env:DB_URL="jdbc:mysql://localhost:3306/ticketbooking?serverTimezone=UTC&useSSL=false&allowPublicKeyRetrieval=true"
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your_mysql_password"
$env:JWT_SECRET="replace-with-a-random-32-plus-char-secret-key"
$env:JWT_EXPIRATION_MS="86400000"
$env:CORS_ALLOWED_ORIGINS="http://localhost:4200"
cd backend
.\gradlew.bat bootRun
```

**Bash:**
```bash
export DB_URL="jdbc:mysql://localhost:3306/ticketbooking?serverTimezone=UTC&useSSL=false&allowPublicKeyRetrieval=true"
export DB_USERNAME="root"
export DB_PASSWORD="your_mysql_password"
export JWT_SECRET="replace-with-a-random-32-plus-char-secret-key"
export JWT_EXPIRATION_MS="86400000"
export CORS_ALLOWED_ORIGINS="http://localhost:4200"
cd backend && ./gradlew bootRun
```

- **Swagger UI**: `http://localhost:8080/swagger-ui.html`
- **OpenAPI JSON**: `http://localhost:8080/v3/api-docs`

---

## Creating the Admin User

Generate a BCrypt hash using [PasswordHashGenerator.java](backend/src/test/java/com/incubyte_task/TicketBookingSystem/util/PasswordHashGenerator.java) (run via IDE or Gradle test classpath), then insert the admin row into `ticketbooking.users`:

```sql
INSERT INTO ticketbooking.users (name, email, password_hash, role, created_at)
VALUES ('Admin', 'admin@seatr.local', '<PASTE_BCRYPT_HASH_HERE>', 'ADMIN', UTC_TIMESTAMP());
```

---

## Frontend Setup & Run

API base URL is configured in `frontend/src/environments/environment.ts` (`http://localhost:8080`).

```bash
cd frontend
npm install
npx ng serve
```

Open `http://localhost:4200`.

---

## API Summary

| Method | Path | Role | Description | Main Status Codes |
| --- | --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new `USER` | `201`, `400`, `409` |
| `POST` | `/api/auth/login` | Public | Authenticate & issue JWT | `200`, `400`, `401` |
| `POST` | `/api/auth/forgot-password` | Public | Request password reset email | `200`, `400` |
| `POST` | `/api/auth/reset-password` | Public | Reset password using token | `200`, `400` |
| `GET` | `/api/events` | Authenticated | List upcoming events (paginated) | `200`, `401` |
| `GET` | `/api/events/search` | Authenticated | Filter upcoming events | `200`, `400`, `401` |
| `POST` | `/api/events` | `ADMIN` | Create event | `201`, `400`, `401`, `403`, `409` |
| `PUT` | `/api/events/{id}` | `ADMIN` | Update event | `200`, `400`, `401`, `403`, `404`, `409` |
| `DELETE` | `/api/events/{id}` | `ADMIN` | Delete event without bookings | `204`, `401`, `403`, `404`, `409` |
| `POST` | `/api/events/{id}/add-seats` | `ADMIN` | Atomically add seats | `200`, `400`, `401`, `403`, `404`, `409` |
| `POST` | `/api/events/{id}/book` | Authenticated | Book tickets (optional simulated payment) | `201`, `400`, `401`, `402`, `404`, `409` |
| `GET` | `/api/bookings/me` | Authenticated | List current user's bookings | `200`, `400`, `401` |
| `POST` | `/api/bookings/{id}/cancel` | Authenticated | Cancel own booking & refund if paid | `200`, `401`, `403`, `404`, `409` |

---

## Business Rules

- **Email uniqueness & normalization**: Emails are lowercased; duplicate registration returns `409` (`AuthService`).
- **Event code normalization**: Trimmed & uppercased; duplicates return `409`, while an event may retain its own code on update (`EventService`).
- **Upcoming visibility**: Only `eventDateTime > now(UTC)` appears in listing/search (`EventSpecifications`).
- **Strict integer tickets/seats**: Coercion of floats (e.g. `1.5`) is disabled in Jackson (`application.yaml`) and validated client-side (`AddSeatsModal`, `BookingModal`).
- **Atomic seat reservation & concurrency**: `EventRepository.reserveSeats` + `BookingService.bookEvent` prevent overselling under concurrent requests.
- **Cancel order & single refund**: Not found (`404`) -> ownership (`403`) -> already cancelled (`409`) -> started (`409`) -> atomic `markCancelled` + `addSeats` + `PaymentGateway.refund` (`BookingService.cancelBooking`).
- **No raw card data on backend**: `PaymentRequest` rejects unknown JSON fields (e.g. `cardNumber`, `cvv`) with `400`; `MockTokenizerService` tokenizes client-side.

---

## Testing

- **Backend**:
  ```bash
  cd backend
  .\gradlew.bat clean build
  .\gradlew.bat test
  .\gradlew.bat jacocoTestReport
  ```
  - HTML Test Report: `backend/build/reports/tests/test/index.html`
  - JaCoCo HTML Report: `backend/build/reports/jacoco/test/html/index.html`
- **Frontend**:
  ```bash
  cd frontend
  npx ng test --watch=false --browsers=ChromeHeadless
  npx ng build
  ```

> **Troubleshooting tests:** MySQL must be running locally, `ticketbooking_test` must exist with the tables from `backend/db/schema.sql`, and `application-test.yaml` resolves `TEST_DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, and `CORS_ALLOWED_ORIGINS` with local-dev defaults.

---

## Test Report

- **Backend (`.\gradlew.bat clean build`)**: **110 / 110 passed**, 0 failed, 0 skipped.
- **JaCoCo Coverage** (`backend/build/reports/jacoco/test/jacocoTestReport.xml`):
  - **Overall**: `93.8%` line (`623/664`), `84.0%` branch (`131/156`, verification minimum `70%`)
  - `service`: `94.7%` line (`413/436`), `87.3%` branch (`110/126`)
  - `security`: `88.1%` line (`74/84`), `70.8%` branch (`17/24`)
  - `exception`: `93.2%` line (`69/74`), `100%` branch (`2/2`)
  - `repository`: `100%` line (`15/15`)
  - `config`: `100%` line (`40/40`), `50%` branch (`2/4`)
  - `controller`: `80.0%` line (`12/15`)
- **Frontend (`npx ng test --watch=false --browsers=ChromeHeadless`)**: **121 / 121 passed** (`TOTAL: 121 SUCCESS`).
- **Frontend Production Build (`npx ng build`)**: `342.26 kB` initial raw (`95.30 kB` estimated transfer).

---

## TDD Approach

Built strictly test-first (`Red -> Green -> Refactor`):
1. Write failing unit and integration/component tests (`test: ...` commits).
2. Implement the minimum production code to pass (`feat: ...` commits).
3. Refactor and harden (`refactor: ...`, `style: ...`, `perf: ...` commits).

---

## Screenshots

### Sign In & Events Dashboard
| Sign In | Events Dashboard |
| --- | --- |
| ![Sign In](docs/screenshots/login.jpg) | ![Events Dashboard](docs/screenshots/events.jpg) |

### 3D Seat Selection & First-Person View
| 3D Auditorium Seat Map | View From Your Seat |
| --- | --- |
| ![3D Auditorium Seat Map](docs/screenshots/booking-modal.jpg) | ![View From Your Seat](docs/screenshots/seat-view.jpg) |

### 3D Stadium Bowl & Field (Sports)
![3D Stadium Bowl & Field](docs/screenshots/stadium-view.jpg)

### Simulated Checkout (Card & UPI)
| Card Checkout | UPI Checkout |
| --- | --- |
| ![Card Checkout](docs/screenshots/payment-card.jpg) | ![UPI Checkout](docs/screenshots/payment-upi.jpg) |

### Confirmation Email & PDF Attachments
![Confirmation Email](docs/screenshots/email-confirmation.png)

| E-Ticket PDF Soft Copy | Payment Receipt PDF |
| --- | --- |
| ![E-Ticket PDF](docs/screenshots/ticket-pdf.png) | ![Payment Receipt PDF](docs/screenshots/receipt-pdf.png) |

### My Bookings
![My Bookings](docs/screenshots/my-bookings.jpg)

### Admin Box Office
| Create Event Modal | Add Seats Modal |
| --- | --- |
| ![Create Event Modal](docs/screenshots/admin-form.jpg) | ![Add Seats Modal](docs/screenshots/admin-add-seats.jpg) |

---

## Known Limitations

- The 3D auditorium / stadium seat map is a visual-only preview; the backend books by `tickets` count and does not persist seat labels.
- Payments use an in-process simulated `PaymentGateway` (`MockPaymentGateway`) and client-side `MockTokenizerService`; no real payment processor is connected and raw card details never reach the backend.
- The admin events table uses `GET /api/events` and shows upcoming events only.
- The status filter tabs (`All` / `Upcoming` / `Cancelled`) on **My Bookings** filter the currently loaded page client-side.
- The JWT session is stored in `localStorage` (standard XSS tradeoff vs `HttpOnly` cookies).
- Not deployed to a cloud host.

---

## My AI Usage

### Tools used
- **Antigravity** (AI coding assistant in the IDE) for TDD test scaffolding, Spring Boot/Angular implementation, debugging, and documentation.
- **Postman**, **MySQL Workbench**, **Gradle**, and **Angular CLI** for manual API verification, database management, and test/build runs.

### How I used them
- Followed a strict **Red -> Green -> Refactor** workflow across Parts 1–13b: generating failing unit, MockMvc, and Karma/Jasmine tests first, verifying the Red phase, and then implementing the minimum code to pass.
- Used AI to implement Spring Boot REST endpoints, JPA Specifications, stateless JWT auth, atomic seat-reservation/cancellation queries, simulated payment flow (`MockPaymentGateway` + `MockTokenizerService`), OpenPDF e-ticket & receipt email attachments (`TicketPdfService`), and Angular standalone components with 3D auditorium/stadium seat previews.
- Used AI for backend hardening, responsive/accessibility polish, and generating `backend/db/schema.sql`, `.env.example`, `backend/Dockerfile`, and `README.md`.

### What I did not delegate
- Creating and managing the `ticketbooking` and `ticketbooking_test` MySQL schemas in MySQL Workbench.
- Generating and inserting the admin user credentials, configuring SMTP app-password credentials, and manually testing every flow end-to-end in Postman and the browser.
- Deciding product scope and UX refinements (renaming to **Seatr**, light/dark theme, 3D stadium bowl view for sports, PDF ticket/receipt emails), capturing the 13 UI screenshots, and reviewing changes before committing.

### Where the AI was wrong and how I caught it
- **Jackson 3 unknown-field rejection (`PaymentRequest`)**: `@JsonIgnoreProperties(ignoreUnknown = false)` did not reject unknown fields like `"cardNumber"` under Spring Boot 4.2 / Jackson 3 (`FAIL_ON_UNKNOWN_PROPERTIES` defaults to `false`). Caught when `PaymentIntegrationTest` returned `201` instead of `400`, and fixed by adding `@JsonAnySetter` on `PaymentRequest`.
- **FK cleanup order in integration tests**: After adding the `payments` table, existing integration/repository tests failed with `SQLIntegrityConstraintViolationException` on `bookingRepository.deleteAll()`. Caught by running `.\gradlew.bat clean test` and fixed by cleaning `paymentRepository.deleteAll()` first across all 10 affected test classes.
- **3D Stadium visual & `EmailService` default**: Visual inspection of the `SPORTS` booking modal showed the first version still looked like a dark theatre screen, prompting a redesign with an open-air stadium sky, floodlights, grandstand, and green turf pitch. Also caught a null `fromAddress` `IllegalArgumentException` in `EmailServiceTest` and a `forkJoin` cancellation bug in `error.interceptor.spec.ts`.

### Reflection
- Strict TDD (`test:` -> `feat:` -> `refactor:`) kept the codebase reliable and caught subtle framework and concurrency issues before manual testing.
- Separating pure domain helpers (date/UTC conversion, booking/cancel rules, Luhn/expiry validators, seat layout/view geometry) from UI and controllers made both backend (`93.8%` line coverage) and frontend (`121` specs) easy to verify. Next time, I would sync new SQL tables into `ticketbooking_test` immediately before running integration tests.

All AI-assisted commits include `Co-authored-by` trailers.

---

## Live Demo

Not deployed (runs locally via `gradlew.bat bootRun` and `ng serve`).
