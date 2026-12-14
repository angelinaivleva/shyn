# Shyn — Defence notes

Short notes to explain the project to the examiner. All file paths are real files in this repository.
Backend code is in `backend/src/main/java/kz/shyn/`, frontend code is in `frontend/src/`.

---

## 1. Request lifecycle: "a hiker joins a trip"

This is the full path of one click, from the button to the database and back.

```mermaid
sequenceDiagram
    actor H as Hiker
    participant UI as TripDetail.jsx
    participant API as api/registrations.js + client.js
    participant F as middleware filters
    participant C as TripController.join
    participant S as RegistrationService.join
    participant DB as PostgreSQL
    H->>UI: click "Join"
    UI->>API: joinTrip(trip.id)
    API->>F: POST /api/trips/7/join + Authorization: Bearer <jwt>
    F->>F: RequestLoggingFilter, JwtAuthenticationFilter (verify token, load user)
    F->>C: authenticated request (AuthUser)
    C->>S: join(tripId, user.id())
    S->>DB: SELECT ... FROM trips WHERE id=7 FOR UPDATE (lock)
    S->>DB: count CONFIRMED, insert/update registration
    DB-->>S: commit (lock released)
    S-->>C: RegistrationResponse
    C-->>UI: 201 JSON {status, waitlistPosition}
    UI->>H: toast + reload trip
```

**Step by step**

1. **UI** — `pages/TripDetail.jsx`. The *Join* button calls `run(() => joinTrip(trip.id), ...)`. The success message depends on the state: *"You joined the expedition"* or *"Added to the waitlist"* if the trip is full.
2. **API module** — `api/registrations.js`: `joinTrip(tripId)` does `client.post('/api/trips/{id}/join')`.
3. **Axios interceptor** — `api/client.js`. The *request* interceptor reads the token (`getToken()` from `api/session.js`, localStorage key `shyn.token`) and adds the header `Authorization: Bearer <token>`.
4. **Middleware (backend)** — package `middleware`:
   - `RequestLoggingFilter` (runs first, `HIGHEST_PRECEDENCE`) measures the time and later logs `POST /api/trips/7/join -> 201 (12 ms)`.
   - `JwtAuthenticationFilter.doFilterInternal` takes the token, calls `JwtService.parseUserId` (checks signature and expiry), loads the user with `UserRepository.findById`, **skips blocked users**, and puts an `AuthUser` with authority `ROLE_HIKER` into the `SecurityContext`.
5. **Security rules** — `config/SecurityConfig`: `/api/trips/{id}/join` matches `anyRequest().authenticated()`. Without a valid token, `RestAuthenticationEntryPoint` returns 401 JSON.
6. **Controller** — `controller/TripController.join(@PathVariable id, @AuthenticationPrincipal AuthUser user)` with `@ResponseStatus(CREATED)`. It only calls the service.
7. **Service** — `service/RegistrationService.join(tripId, userId)`, inside `@Transactional`:
   - `lockTrip()` → `TripRepository.findByIdForUpdate(id)` = `SELECT ... FOR UPDATE` (row lock).
   - Checks: past trip (R5), own trip (R6), existing active registration (R4) via `RegistrationRepository.findByUserIdAndTripId`.
   - `RegistrationRepository.countByTripIdAndStatus(tripId, CONFIRMED)` → CONFIRMED if `confirmed < maxParticipants` (R1), else WAITLISTED (R2).
   - `saveAndFlush(...)`, then `TripResponseAssembler.waitlistPosition(...)`.
8. **Database** — PostgreSQL commits the transaction; the lock is released.
9. **Response** — `RegistrationResponse` (a Java record) is turned into JSON by Jackson: `{ "id": 31, "tripId": 7, "status": "WAITLISTED", "waitlistPosition": 2, "createdAt": "..." }`, status **201**.
10. **UI again** — `TripDetail.jsx` shows a **toast** (`useToast().success`) and calls `reload()` (from `features/useAsync.js`) to **refetch** the trip, so the seat counter, `myStatus` and waitlist position are fresh. On error, `features/errors.js` turns the JSON error into a message for `toast.error`, and on 409/404 the page also reloads.

If something goes wrong, the service throws e.g. `ConflictException`, and `exception/GlobalExceptionHandler` turns it into the standard error JSON (409).

---

## 2. JWT flow in this codebase

**Login (backend)**
1. `AuthController` → `AuthService.login(LoginRequest)`.
2. `UserRepository.findByEmailIgnoreCase` + `PasswordEncoder.matches` (BCrypt). Wrong email and wrong password give the **same** message, *"Invalid email or password"*, so nobody can find out which emails exist.
3. If `user.isBlocked()` → 401 *"Account is blocked"* (R7).
4. `JwtService.generateToken(user)`: subject = email, claims **`userId`** and **`role`**, `issuedAt`, expiry **24 h** (`JWT_EXPIRATION_MS=86400000`), signed with **HS256**. The secret must be at least 32 bytes, otherwise the app does not start.
5. Response: `AuthResponse { token, user }`.

**Every next request (backend)**
- `JwtAuthenticationFilter` verifies the token and then **reads the user from the database again**. So:
  - a **blocked** user is cut off immediately, even with a token that is still valid;
  - a **role change** by the admin works immediately (the role is taken from the DB, not from the token).
- An invalid or expired token simply leaves the request anonymous; Spring Security then answers **401** on protected endpoints.
- The server keeps **no session** (`SessionCreationPolicy.STATELESS`).

**Frontend**
- `AuthContext.jsx` saves the token with `setToken()` → `localStorage['shyn.token']`.
- `client.js` request interceptor adds `Authorization: Bearer ...` to every call.
- `client.js` response interceptor: on **401** (not for login/register calls) it calls `emitSessionExpired()`. `AuthContext` listens with `onSessionExpired`, **logs the user out** and shows the toast *"Session expired — please log in again"*.
- `routes/ProtectedRoute.jsx` hides pages from users without the right role (only for comfort — the real check is on the server).

---

## 3. Waitlist and locking algorithm

Rules R1–R9 are defined in `docs/CONTRACT.md` §5. Code: `service/RegistrationService.java`, `service/TripService.java`, `repository/TripRepository.java`, `repository/RegistrationRepository.java`.

### 3.1 Join — `RegistrationService.join`
| Rule | What happens |
|---|---|
| R9 | First `lockTrip()` → `TripRepository.findByIdForUpdate` (`@Lock(PESSIMISTIC_WRITE)`, SQL `SELECT ... FOR UPDATE`). |
| R5 | `startDate` before today → 409 *"registration is closed"*. (A trip **today** is still open.) |
| R6 | User is the trip's guide → 409. |
| R4 | User already has a CONFIRMED or WAITLISTED row → 409. |
| R1 | `countByTripIdAndStatus(CONFIRMED) < maxParticipants` → **CONFIRMED**. |
| R2 | Otherwise → **WAITLISTED**, at the back of the queue. |

**Reused rows.** The table has `UNIQUE(user_id, trip_id)`, so one user has at most one row per trip. If the user left before (status `CANCELLED`), the same row is **reused**: new status, and `createdAt = now`. Because the queue is ordered by `createdAt`, the user goes to the **back** of the queue — fair for people who waited.

### 3.2 Leave — `RegistrationService.leave` (R3)
1. Lock the trip (R9).
2. Find the active registration, else 404.
3. Set status `CANCELLED`.
4. If it **was CONFIRMED**, call `fillFreeSeats(trip)` in the **same transaction**.

`fillFreeSeats(trip)`: while `confirmed < maxParticipants`, take the head of the waitlist with `findFirstByTripIdAndStatusOrderByCreatedAtAscIdAsc(tripId, WAITLISTED)` and set it to CONFIRMED. Stops when the trip is full or the waitlist is empty. Returns the number promoted.

### 3.3 Update capacity — `TripService.update` (R8)
1. Lock the trip with `findByIdForUpdate`.
2. Only the owner can edit (else 403).
3. If new `maxParticipants` < current confirmed count → 409 (we never remove confirmed people).
4. Save, then `registrationService.fillFreeSeats(trip)` — if capacity went up, people from the waitlist are promoted automatically.

### 3.4 FIFO order and waitlist position
- Order = `created_at` ascending, then `id` ascending (the id breaks ties if two timestamps are equal).
- Position = (number of WAITLISTED rows of this trip that are **before** me) + 1.
  Query: `RegistrationRepository.countWaitlistedAhead(tripId, createdAt, id)`, used in `TripResponseAssembler.waitlistPosition`.
- The position is **computed**, not stored. So when someone leaves or is promoted, positions are always correct without extra updates.

### 3.5 Why two users can never both get the last seat (R9)
Without a lock, this could happen:

```
User A: count confirmed = 3 (capacity 4)      User B: count confirmed = 3
User A: insert CONFIRMED                       User B: insert CONFIRMED   -> 5 people, overbooked!
```

With `SELECT ... FOR UPDATE` on the trip row:
- Transaction A locks the trip row. Transaction B tries to lock the same row and **waits**.
- A counts (3), inserts CONFIRMED, commits → lock released.
- B now gets the lock, counts again (**4**), so B becomes **WAITLISTED**.

"Count, then insert" is now one atomic step per trip. Different trips do not block each other (the lock is per row). The test `RegistrationApiTest.concurrentJoinsNeverOverbook` starts 8 threads at the same moment on a trip with 1 seat and checks: exactly 1 CONFIRMED and 7 WAITLISTED.

---

## 4. Why each technology

| Technology | Reason |
|---|---|
| Spring Boot 3.3 / Java 17 | Course requirement; stable, many ready modules (web, security, JPA, validation). Java 17 records for DTOs. |
| Spring Security + JJWT | Standard, tested security filter chain; JWT = stateless API, easy for an SPA. |
| Spring Data JPA | Repositories without SQL boilerplate; `@Lock` for row locks; derived queries like `findFirstBy...OrderBy...`. |
| PostgreSQL 16 | Real row locking, constraints (CHECK, UNIQUE, FK), free and reliable. |
| H2 (PostgreSQL mode) | Tests run with no external DB; also a fallback profile without Docker. |
| Flyway | The schema is versioned SQL in Git; every machine gets the same tables. |
| Bean Validation | Rules are written once as annotations on DTOs; custom `@FutureOrToday` and `@ValidElevationProfile`. |
| springdoc / Swagger | API docs generated from code, always up to date, can try requests in the browser. |
| React 18 + Vite | Components, big ecosystem; Vite is very fast for dev and build. |
| React Router | Routes and role-protected pages in the SPA. |
| Axios | Interceptors: add token and handle 401 in one place. |
| three.js / @react-three/fiber | 3D hero written as React components; fallback to SVG when WebGL or motion is not wanted. |
| JUnit 5 + Mockito | Fast unit tests for every rule R1–R9 without a database. |
| MockMvc + H2 | Integration tests of real HTTP endpoints, security and JSON. |
| Vitest + Testing Library | Same config as Vite; tests components like a user sees them. |
| Playwright | Real-browser end-to-end tests of main scenarios. |
| Docker Compose + Nginx | One command to start; Nginx serves the static SPA and proxies `/api`. |
| GitHub Actions | Tests run automatically on every push. |

---

## 5. Likely examiner questions

**1. Why JWT and not server sessions?**
The API is stateless: the server does not store sessions, so it is simpler to scale and fits a separate SPA. The token is signed (HS256), so it cannot be changed by the client. Trade-off: a token cannot be "revoked" — so our filter re-reads the user on every request, and blocked users are still cut off immediately.

**2. Why pessimistic locking and not optimistic locking?**
Join is a "hot spot": many people press *Join* on a popular trip at the same time. With optimistic locking (`@Version`) the losers get an error and must retry. With a pessimistic lock they just wait a few milliseconds and get the correct answer (CONFIRMED or WAITLISTED). The lock is short and per trip, so the cost is small.

**3. What happens if two people join at the same time?**
Both transactions try `SELECT ... FOR UPDATE` on the same trip row. The second one waits until the first commits, then counts again. So only one gets the last seat; the other is waitlisted. Proved by `RegistrationApiTest.concurrentJoinsNeverOverbook`.

**4. How is the waitlist position computed?**
It is not stored. Position = number of WAITLISTED registrations of the trip with earlier `created_at` (or the same `created_at` and smaller `id`) + 1 (`countWaitlistedAhead`). So it is always correct after any change.

**5. How is role escalation prevented?**
`/api/auth/register` always creates a HIKER — the request has no role field. Only an ADMIN can change roles (`/api/admin/**` requires `ROLE_ADMIN`). The role is read from the database on each request, not trusted from the token or the client. `AdminService` also blocks self-demotion, self-blocking, and demoting the last admin.

**6. How do you check that a guide edits only their own trip?**
Two levels: `SecurityConfig` allows `PUT/DELETE /api/trips/{id}` only for GUIDE/ADMIN; then `TripService.update/delete` compares `trip.guide.id` with the current user id and throws `ForbiddenException` (403). Ownership needs DB data, so it is in the service.

**7. Why DTOs, and why records?**
DTOs separate the API from the database entities: we never send `password_hash`, we avoid lazy-loading problems and loops, and we can change the DB without breaking clients. Records are short, immutable, and give `equals`/`toString` for free.

**8. Why Flyway?**
`ddl-auto=update` can change the schema in unexpected ways. Flyway runs versioned SQL files (`V1__init_schema.sql`) in order, so the schema is the same in dev, tests, Docker and CI, and Hibernate only validates it.

**9. How do you test concurrency?**
An integration test with 8 threads, a `CountDownLatch` so they all start at the same moment, and a trip with 1 seat. We assert exactly 1 CONFIRMED and 7 WAITLISTED rows. The unit tests (`RegistrationServiceTest.r9_joinUsesLock`, `r9_leaveUsesLock`) also check that the lock method is called.

**10. What is CORS and how is it configured?**
Browsers block JavaScript calls to another origin (here 5173 → 8080) unless the server allows it. `SecurityConfig.corsConfigurationSource` allows only the origins from `CORS_ORIGIN`, methods GET/POST/PUT/PATCH/DELETE/OPTIONS, and headers `Authorization` and `Content-Type`. Preflight (`OPTIONS`) requests are allowed without a token.

**11. Why BCrypt?**
BCrypt is slow on purpose and adds a random salt to each password, so leaked hashes are very hard to crack, and two equal passwords have different hashes.

**12. How are errors formatted?**
Always the same JSON: `timestamp, status, error, message, path, fieldErrors`. `GlobalExceptionHandler` handles our `ApiException`s, validation errors (with a list of `fieldErrors`), bad JSON, 404, 405 and unknown errors (500 without a stack trace). 401 and 403 from Spring Security use the same format through `RestAuthenticationEntryPoint` and `RestAccessDeniedHandler`.

**13. How does pagination work?**
`GET /api/trips?page=0&size=12&sort=date_asc`. `TripService.search` builds a Spring `PageRequest` (page is 0-based, size limited to 1–50) and a JPA `Specification` for filters. The response is `PageResponse {content, page, size, totalElements, totalPages}`. Sorting always adds `id` as the last key, so the order is stable between pages. Seat counts for the whole page come from one grouped query (no N+1).

**14. What happens when the token expires?**
After 24 h `JwtService.parseUserId` fails, the request becomes anonymous, and protected endpoints return 401. The Axios response interceptor sees the 401, calls `emitSessionExpired()`, `AuthContext` logs out and shows a toast *"Session expired — please log in again"*. Public pages still work.

**15. Why no Lombok?**
Records already remove most boilerplate for DTOs. Entities have plain getters/setters, which are easy to read, debug and explain, and there is no annotation-processor magic or IDE plugin needed.

**16. What would you improve?**
Refresh tokens in an `HttpOnly` cookie instead of localStorage; email/Telegram notifications on promotion; a scheduled job to close old trips; Kazakh and Russian UI; cloud deployment with HTTPS; more Playwright scenarios; rate limiting on login.
