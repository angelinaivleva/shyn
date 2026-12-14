# Shyn — a platform for hiking events

**Shyn** (Kazakh *шың* = "peak") is a multi-user web platform for organising hiking and tourist events, with automatic participant management.

- **Author:** Lia Xe (individual project)
- **Course:** Full Stack Development — final exam project, topic #6
- **Stack:** Spring Boot 3.3 (Java 17) + React 18 (Vite) + PostgreSQL 16
- **Repository:** https://github.com/angelinaivleva/shyn

---

## 1. Description

Guides publish hiking trips in the Almaty region (date, difficulty, distance, altitude, number of seats). Hikers find a trip and press **Join**. If a seat is free, they are **confirmed**. If the trip is full, they go to the **waitlist**. When a confirmed hiker leaves, the first person on the waitlist gets the seat **automatically**. An administrator manages users, roles and blocking, and sees platform statistics.

The design idea is "**the mountain as an exhibition**": a gallery-style white / black / stone palette with one orange accent (`#FF4A1C`), fonts Archivo, JetBrains Mono and Inter Tight. Every trip is shown as an "EXHIBIT NN" with SVG ridge art made from its elevation profile. The landing page has a 3D low-poly mountain (`@react-three/fiber`) with an SVG fallback, and it respects `prefers-reduced-motion`.

## 2. Problem statement and target users

**Problem.** Small hiking groups are often organised in chats (WhatsApp, Telegram). The guide counts people by hand. When the group is full, people who also want to go are lost, and when someone cancels, the guide must find a replacement manually. Mistakes are common: too many people, or empty seats.

**Target users.**
- **Hikers** — people who want to find and join trips near Almaty.
- **Guides** — people who lead trips and need a clean participant list.
- **Administrators** — people who run the platform and moderate users.

## 3. Aim and objectives

**Aim:** build a secure, easy-to-use web platform where seats on hiking trips are managed automatically and fairly.

**Objectives:**
1. Implement a REST API with JWT authentication and three roles.
2. Let guides create, edit and delete their trips with strong validation.
3. Enforce trip capacity and keep a fair first-come-first-served (FIFO) waitlist with automatic promotion.
4. Make the system safe when many users join at the same moment (no overbooking).
5. Build a responsive and accessible React interface.
6. Cover the logic with unit, integration and end-to-end tests, and document the API (Swagger + Postman).

## 4. Requirements

### 4.1 Functional requirements

| ID | Requirement |
|---|---|
| F1 | Registration and login with JWT. New accounts are always HIKER. |
| F2 | Role-based access (HIKER, GUIDE, ADMIN), checked on the server for every request. |
| F3 | Guides create, update and delete their own trips (CRUD) with validation. |
| F4 | Trip list with search (`q`), filters (region, difficulty, date), sorting and pagination. |
| F5 | Join a trip with capacity enforcement: a user gets a confirmed seat only if one is free. |
| F6 | Automatic waitlist (FIFO) and automatic promotion when a seat becomes free. |
| F7 | Participant list (confirmed, then waitlist in order) for the trip's guide and for admins. |
| F8 | Admin panel: list/search users, change roles, block/unblock users, platform statistics. |
| F9 | Interface in three languages: English, Russian and Kazakh (EN / RU / KZ switcher in the header; the choice is saved in the browser). |

### 4.2 Non-functional requirements

| Area | How it is met |
|---|---|
| Security | BCrypt password hashes; signed JWT (HS256, 24h); stateless API; role checks in `SecurityConfig` plus ownership checks in services; blocked users are cut off at once; no stack traces in error responses; CORS limited to the frontend origin. |
| Performance | Indexes on `trips(start_date)`, `trips(region)`, `registrations(trip_id, status)`; seat counts for a page are loaded in one grouped query (no N+1); page size max 50. |
| Concurrency | Join, leave and capacity changes lock the trip row (`SELECT ... FOR UPDATE`), so two users can never take the last seat. |
| Usability / accessibility | Clear form errors under each field (`aria-invalid`, `aria-describedby`), toasts in an `aria-live` region, keyboard focus styles, confirm dialogs, reduced-motion support. |
| Responsiveness | The layout adapts from phones to desktop (see `mobile.png`). |
| Maintainability | Layered backend (controller → service → repository), DTOs as Java records, one error format, Javadoc, a written API contract (`docs/CONTRACT.md`), CI on every push. |
| Portability | Runs with Docker Compose, or with local PostgreSQL, or with no database server at all (H2 profile). Config only through environment variables. |

## 5. User roles

| Role | Can do |
|---|---|
| Anonymous | View landing page, list and view trips, register, log in. |
| HIKER | Everything above + join/leave trips, see "My expeditions" (status and waitlist position). |
| GUIDE | Everything a hiker can + create trips, edit/delete own trips, see participants of own trips. Cannot join own trip. |
| ADMIN | Everything + delete any trip, see participants of any trip, manage users (role, block), see statistics. |

## 6. Main use-case scenarios

1. **Hiker joins a trip.** The hiker logs in, opens *Trips*, filters by region "Kolsai", opens a trip and presses *Join*. A seat is free, so the status becomes **CONFIRMED** and a toast says "You joined the expedition".
2. **Hiker joins a full trip.** The trip "Big Almaty Peak" is full. The hiker presses *Join* and gets **WAITLISTED**, position #N. The page shows the position; *My expeditions* shows it too.
3. **Automatic promotion.** A confirmed participant presses *Leave*. In the same database transaction, the first person on the waitlist becomes **CONFIRMED**. Nobody needs to do anything by hand.
4. **Guide manages a trip.** The guide opens *Guide studio*, creates a new trip (the form shows validation errors, e.g. a date in the past), later raises the capacity from 4 to 6 — two people from the waitlist are promoted automatically — and opens the participant list.
5. **Admin moderates.** The admin opens the *Admin* page, finds a user, blocks them (their current token stops working at once) and promotes another user to GUIDE. The statistics panel updates.

## 7. Technologies

| Technology | Why I chose it |
|---|---|
| Java 17 + Spring Boot 3.3 | Mature, widely used in Kazakhstan companies, strong security and data libraries, required by the course. |
| Spring Security + JJWT | Standard way to protect a REST API; JWT keeps the server stateless. |
| Spring Data JPA (Hibernate) | Less SQL boilerplate; easy row locking with `@Lock(PESSIMISTIC_WRITE)`. |
| PostgreSQL 16 | Reliable relational DB, real row locks, CHECK and UNIQUE constraints. |
| Flyway | Versioned SQL migrations: the schema is the same on every machine. |
| Bean Validation | Declarative rules on DTOs + two custom validators (`@FutureOrToday`, `@ValidElevationProfile`). |
| springdoc-openapi (Swagger UI) | Live, clickable API documentation generated from the code. |
| React 18 + Vite | Component-based SPA; Vite gives very fast dev server and build. |
| React Router 6 | Client-side routes and protected routes by role. |
| Axios | Interceptors add the token and handle 401 in one place. |
| @react-three/fiber + drei | 3D hero mountain written as React components. |
| JUnit 5, Mockito, MockMvc, H2 | Unit tests for rules, integration tests of the real HTTP API on an in-memory DB. |
| Vitest + Testing Library | Fast frontend unit/component tests. |
| Playwright | End-to-end tests in a real browser. |
| Docker Compose, Nginx | One-command database / full stack; Nginx serves the built SPA and proxies the API. |
| GitHub Actions | Runs all tests on every push (CI). |

## 8. Architecture

Three tiers: React SPA → Spring Boot REST API → PostgreSQL.

```mermaid
flowchart LR
    subgraph Client["Tier 1 — Browser"]
        UI["React SPA (Vite)<br/>pages, design system, 3D hero"]
        AX["api/client.js (Axios)<br/>adds Bearer token, handles 401"]
        LS[("localStorage<br/>shyn.token")]
        UI --> AX
        AX -. reads .-> LS
    end

    subgraph Server["Tier 2 — Spring Boot REST API :8080"]
        direction TB
        RLF["middleware/RequestLoggingFilter<br/>method, path, status, ms"]
        JWTF["middleware/JwtAuthenticationFilter<br/>verifies JWT, loads user"]
        SEC["config/SecurityConfig<br/>role rules, CORS, stateless"]
        CTRL["controller<br/>Auth, Trip, Me, Admin"]
        SVC["service<br/>Auth, Trip, Registration, Admin"]
        REPO["repository<br/>Spring Data JPA"]
        JWTS["security/JwtService<br/>HS256, 24h"]
        EXC["exception/GlobalExceptionHandler<br/>one JSON error format"]
        RLF --> JWTF --> SEC --> CTRL --> SVC --> REPO
        JWTF -. uses .-> JWTS
        SVC -. login .-> JWTS
        CTRL -. errors .-> EXC
    end

    subgraph Data["Tier 3 — Database"]
        PG[("PostgreSQL 16<br/>users, trips, registrations<br/>Flyway migrations")]
    end

    AX -- "HTTPS/JSON + Authorization: Bearer" --> RLF
    REPO -- "JDBC / SQL (SELECT … FOR UPDATE)" --> PG

    subgraph Tests["Tests"]
        T1["JUnit 5 + Mockito<br/>(service rules)"]
        T2["MockMvc + H2<br/>(API integration, concurrency)"]
        T3["Vitest + Testing Library"]
        T4["Playwright (E2E)"]
    end

    subgraph Infra["Infrastructure"]
        DC["Docker Compose<br/>(db / full stack)"]
        NG["Nginx<br/>serves SPA, proxies /api"]
        GA["GitHub Actions CI"]
    end

    T1 -.-> SVC
    T2 -.-> CTRL
    T3 -.-> UI
    T4 -.-> UI
    DC -.-> PG
    NG -.-> UI
    GA -.-> Tests
```

## 9. Modules

### 9.1 Backend (`backend/src/main/java/kz/shyn`)

| Package | What it contains |
|---|---|
| `config` | `SecurityConfig` (URL role rules, CORS, BCrypt, stateless sessions), `AppConfig`, `DataSeeder` (demo data at startup, safe to run many times). |
| `controller` | REST endpoints: `AuthController`, `TripController`, `MeController`, `AdminController`. They only read the request and call a service. |
| `service` | Business logic: `AuthService`, `TripService`, `RegistrationService` (join / leave / waitlist), `AdminService`, `TripResponseAssembler`, `TimeService`. |
| `repository` | Spring Data JPA interfaces: `UserRepository`, `TripRepository` (with `findByIdForUpdate` lock), `RegistrationRepository`. |
| `entity` | JPA entities `User`, `Trip`, `Registration` and enums `Role`, `RegistrationStatus`. |
| `dto` | Request/response objects as Java **records** (e.g. `TripRequest`, `TripResponse`, `PageResponse`, `ErrorResponse`). |
| `mapper` | `TripMapper`, `UserMapper`: entity ↔ DTO conversion. |
| `security` | `JwtService` (create/verify tokens), `AuthUser` (current user principal), `RestAuthenticationEntryPoint` (401 JSON), `RestAccessDeniedHandler` (403 JSON). |
| `middleware` | **The middleware layer.** HTTP filters that run before every controller: `JwtAuthenticationFilter` (reads `Authorization: Bearer`, checks the JWT, loads the user, rejects blocked users) and `RequestLoggingFilter` (logs method, path, status and time of every `/api/` request). |
| `validation` | Custom annotations and validators: `@FutureOrToday`, `@ValidElevationProfile`. |
| `exception` | `ApiException` and subclasses (`NotFound`, `Conflict`, `Forbidden`, `Unauthorized`), `GlobalExceptionHandler`, `ErrorResponseFactory`. |

Resources: `application.yml`, `application-h2.yml`, `db/migration/V1__init_schema.sql`.

### 9.2 Frontend (`frontend/src`)

| Folder | What it contains |
|---|---|
| `api` | `client.js` (Axios instance + interceptors), `session.js` (token in localStorage), `auth.js`, `trips.js`, `registrations.js`, `admin.js`. |
| `context` | `AuthContext.jsx` — `useAuth()` gives `user, token, login, register, logout, isRole`. |
| `routes` | `Layout`, `ProtectedRoute` (by role), `ErrorBoundary`, `useTitle`. |
| `pages` | `Landing`, `Trips`, `TripDetail`, `Login`, `Register`, `MyExpeditions`, `GuideStudio`, `TripForm`, `Admin`, `NotFound`. |
| `features` | Shared logic: `useAsync` hook, client-side `validation`, `errors` (turn API errors into messages), `options`. |
| `design` | Design system: `Button`, `Field`, `Select`, `ConfirmDialog`, `Toast`, `Pagination`, `TripCard`, `DifficultyScale`, `ElevationLine`, CSS tokens. |
| `art` | `RidgeArt.jsx` — SVG mountain ridge generated from the elevation profile. |
| `three` | `Hero3D.jsx` (3D low-poly mountain) and `HeroFallback.jsx` (SVG fallback). |

## 10. Database (ER diagram)

```mermaid
erDiagram
    USERS ||--o{ TRIPS : "guides"
    USERS ||--o{ REGISTRATIONS : "makes"
    TRIPS ||--o{ REGISTRATIONS : "has (ON DELETE CASCADE)"

    USERS {
        BIGSERIAL id PK
        VARCHAR_120 email UK "NOT NULL"
        VARCHAR password_hash "NOT NULL, BCrypt"
        VARCHAR_80 display_name "NOT NULL"
        VARCHAR_10 role "HIKER | GUIDE | ADMIN"
        BOOLEAN blocked "default false"
        TIMESTAMPTZ created_at "NOT NULL"
    }
    TRIPS {
        BIGSERIAL id PK
        VARCHAR_120 title "NOT NULL"
        VARCHAR_60 region "NOT NULL, indexed"
        VARCHAR_2000 description
        DATE start_date "NOT NULL, indexed"
        SMALLINT difficulty "CHECK 1-5"
        NUMERIC_6_1 distance_km
        INT elevation_gain_m
        INT max_altitude_m
        INT max_participants "CHECK > 0"
        VARCHAR_200 meeting_point
        VARCHAR_400 elevation_profile "comma-separated"
        BIGINT guide_id FK "users.id"
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }
    REGISTRATIONS {
        BIGSERIAL id PK
        BIGINT user_id FK "users.id"
        BIGINT trip_id FK "trips.id, ON DELETE CASCADE"
        VARCHAR_12 status "CONFIRMED | WAITLISTED | CANCELLED"
        TIMESTAMPTZ created_at "queue order"
    }
```

Constraints and indexes: `UNIQUE(user_id, trip_id)` on registrations; indexes `trips(start_date)`, `trips(region)`, `registrations(trip_id, status)`.

## 11. API documentation

- **Swagger UI:** http://localhost:8080/swagger-ui.html (OpenAPI JSON: http://localhost:8080/v3/api-docs)
- **Postman:** import `docs/postman/shyn.postman_collection.json` and the environment `docs/postman/shyn.postman_environment.json`. Run a *Login* request first — it saves the token to `{{token}}` automatically.
- **Full contract:** `docs/CONTRACT.md`
- **Health check:** http://localhost:8080/actuator/health

| Method | Path | Who | Success | Main errors |
|---|---|---|---|---|
| POST | `/api/auth/register` | anyone | 201 token + user | 400, 409 email taken |
| POST | `/api/auth/login` | anyone | 200 token + user | 400, 401 (bad password / blocked) |
| GET | `/api/auth/me` | logged in | 200 user | 401 |
| GET | `/api/trips?q&region&difficulty&dateFrom&mine&includePast&sort&page&size` | anyone | 200 page of trips | 400 |
| POST | `/api/trips` | GUIDE, ADMIN | 201 trip | 400, 401, 403 |
| GET | `/api/trips/{id}` | anyone | 200 trip | 404 |
| PUT | `/api/trips/{id}` | owner | 200 trip | 400, 403, 404, 409 capacity < confirmed |
| DELETE | `/api/trips/{id}` | owner or ADMIN | 204 | 403, 404 |
| POST | `/api/trips/{id}/join` | logged in | 201 registration | 404, 409 (duplicate, past trip, own trip) |
| POST | `/api/trips/{id}/leave` | logged in | 204 | 404 (not registered) |
| GET | `/api/me/registrations` | logged in | 200 list | 401 |
| GET | `/api/trips/{id}/participants` | owner or ADMIN | 200 list | 403, 404 |
| GET | `/api/admin/users?q&page&size` | ADMIN | 200 page of users | 403 |
| PATCH | `/api/admin/users/{id}` | ADMIN | 200 user | 400, 403, 404, 409 (self-block, self-demote, last admin) |
| GET | `/api/admin/stats` | ADMIN | 200 stats | 403 |

`sort`: `date_asc` (default), `date_desc`, `difficulty_asc`, `difficulty_desc`, `title_asc`. Pages are 0-based, default size 12, max 50.

Every error has the same JSON shape:

```json
{ "timestamp": "2026-12-14T15:56:00Z", "status": 400, "error": "Bad Request",
  "message": "Validation failed", "path": "/api/trips",
  "fieldErrors": [ { "field": "title", "message": "must not be blank" } ] }
```

## 12. Local setup (step by step)

**You need:** Java 17+, Node.js 18+ (20 recommended), Docker Desktop (optional but easiest).

### 12.1 macOS / Linux (bash)

```bash
# 1. Start PostgreSQL (port 5433)
docker compose up -d db

# 2. Start the backend (Flyway creates tables, DataSeeder adds demo data)
cd backend
./mvnw spring-boot:run
# API: http://localhost:8080  Swagger: http://localhost:8080/swagger-ui.html

# 3. In a second terminal: start the frontend
cd frontend
cp .env.example .env
npm install
npm run dev
# Open http://localhost:5173
```

### 12.2 Windows (PowerShell)

```powershell
# 1. Start PostgreSQL (port 5433)
docker compose up -d db

# 2. Start the backend
cd backend
.\mvnw.cmd spring-boot:run

# 3. In a second PowerShell window: start the frontend
cd frontend
Copy-Item .env.example .env      # from the repo root: Copy-Item frontend\.env.example frontend\.env
npm install
npm run dev
# Open http://localhost:5173
```

### 12.3 Without Docker

- **Local PostgreSQL:** create a database and user, then set `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` before starting the backend, e.g.
  bash: `export DB_URL=jdbc:postgresql://localhost:5432/shyn` — PowerShell: `$env:DB_URL="jdbc:postgresql://localhost:5432/shyn"`.
- **No database server at all (H2):**
  bash: `./mvnw spring-boot:run -Dspring-boot.run.profiles=h2`
  PowerShell: `.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=h2"`
  Data is saved in a file in `backend/data/`.

## 13. Environment variables

The backend works with the defaults below. A full example is in `.env.example`.

| Variable | Used by | Default | Meaning |
|---|---|---|---|
| `DB_URL` | backend | `jdbc:postgresql://localhost:5433/shyn` | JDBC URL of the database |
| `DB_USERNAME` | backend | `shyn` | Database user |
| `DB_PASSWORD` | backend | `shyn` | Database password |
| `JWT_SECRET` | backend | dev-only value | Key for signing JWTs. **Must be at least 32 bytes**; change it in production. |
| `JWT_EXPIRATION_MS` | backend | `86400000` (24 h) | Token lifetime in milliseconds |
| `CORS_ORIGIN` | backend | `http://localhost:5173,http://127.0.0.1:5173` | Allowed frontend origins (comma-separated) |
| `SERVER_PORT` | backend | `8080` | HTTP port of the API |
| `SEED_ENABLED` | backend | `true` | Fill demo data at startup |
| `VITE_API_URL` | frontend (`frontend/.env`) | `http://localhost:8080` | Base URL of the API |

## 14. Database creation and seed data

1. `docker compose up -d db` starts **PostgreSQL 16** on host port **5433** (database, user and password are all `shyn`). Data is kept in the Docker volume `shyn-data`.
2. When the backend starts, **Flyway** runs `backend/src/main/resources/db/migration/V1__init_schema.sql` and creates the tables, constraints and indexes. Hibernate only *validates* the schema (`ddl-auto: validate`).
3. **`DataSeeder`** (`config/DataSeeder.java`) then adds demo data. It checks what already exists, so restarting does not create duplicates. Turn it off with `SEED_ENABLED=false`.

Seed data (all people are fictional):
- 7 users: 1 admin, 2 guides, 4 hikers (see §17).
- 12 trips in the Almaty region (Ile-Alatau, Talgar, Kolsai, Charyn, Medeu).
- **Big Almaty Peak** (capacity 4) and **Kim-Asar** (capacity 3) are **full and have waitlists** — good for testing promotion.
- **Ayusai Gorge** and **Prohodnoye Gorge** are **past trips** (joining is closed).

To reset the database: `docker compose down -v` and start again.

## 15. Tests

```bash
# Backend: unit (JUnit 5 + Mockito) and API integration tests (MockMvc + H2), incl. a concurrency test
cd backend && ./mvnw test            # PowerShell: cd backend; .\mvnw.cmd test

# Frontend: unit / component tests (Vitest + Testing Library)
cd frontend && npm test

# End-to-end (Playwright) — backend and frontend must be running
cd frontend && npx playwright install chromium && npm run e2e
```

Results are in `docs/TEST_RESULTS.md`. CI (`.github/workflows/ci.yml`) runs the tests on every push.

## 16. Deployment

**Deployed locally — http://localhost:5173** (frontend) with the API on http://localhost:8080.

**Full Docker option** (database + backend + frontend served by Nginx, no Java/Node needed on the machine):

```bash
docker compose -f docker-compose.full.yml up --build
# Open http://localhost:8081
```

**Submission package:** `scripts/package.sh` (bash) or `scripts/package.ps1` (PowerShell) creates `shyn-submission.zip`.

Git branches used: `main`, `fix/integration`, `docs-and-tests`.

## 17. Evaluation accounts

Password for **all** accounts: `Test1234!`

| Email | Role | Notes |
|---|---|---|
| `admin@shyn.kz` | ADMIN | Admin panel, any trip |
| `guide@shyn.kz` | GUIDE | Owns trips, Guide studio |
| `hiker@shyn.kz` | HIKER | Join / leave, My expeditions |
| `aigerim@shyn.kz` | GUIDE | Second guide (for "not your trip" checks) |
| `timur@shyn.kz`, `madina@shyn.kz`, `yerlan@shyn.kz` | HIKER | Extra participants / waitlist |

## 18. Screenshots

| | |
|---|---|
| **Landing** ![Landing](docs/screenshots/landing.png) | **Trips list** ![Trips](docs/screenshots/trips.png) |
| **Trip detail** ![Trip detail](docs/screenshots/trip-detail.png) | **My expeditions** ![My expeditions](docs/screenshots/my-expeditions.png) |
| **Guide studio** ![Guide studio](docs/screenshots/guide-studio.png) | **Form validation** ![Trip form validation](docs/screenshots/trip-form-validation.png) |
| **Admin panel** ![Admin](docs/screenshots/admin.png) | **Swagger UI** ![Swagger](docs/screenshots/swagger.png) |
| **Mobile** ![Mobile](docs/screenshots/mobile.png) | |

## 19. Known limitations and future work

**Limitations**
- The JWT is kept in `localStorage`. It is simple, but an XSS bug could read it. There is no refresh token: after 24 h the user logs in again.
- No email notifications (e.g. "you were promoted from the waitlist") — the user sees it in *My expeditions*.
- No password reset and no email confirmation.
- Trips have only a start date (no multi-day schedule), and no photos upload.
- Dates are shown in the `Asia/Almaty` time zone only; the UI is English only.

**Future work**
- Email / Telegram notifications on promotion and trip changes.
- Refresh tokens in an `HttpOnly` cookie.
- Kazakh and Russian language versions.
- Map with the route and meeting point; weather forecast for the trip date.
- Reviews and ratings for guides; payment for paid trips.
- Cloud deployment with HTTPS.

## 20. Contribution statement

This is individual work by **Lia Xe**: requirements, design, implementation, testing and documentation. AI-assisted tooling was used to help scaffold code and documentation; I reviewed, tested and can explain all of it.
