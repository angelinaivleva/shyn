# Shyn — API & UI Contract (single source of truth)

Base URL (dev): `http://localhost:8080`. All bodies are JSON. Dates `YYYY-MM-DD`; timestamps ISO-8601 UTC (`2026-12-14T15:56:00Z`), displayed in `Asia/Almaty` by the UI.
Auth: `Authorization: Bearer <jwt>`. JWT HS256, 24h, claims `sub` (email), `userId`, `role`.

## 1. Error schema (every 400/401/403/404/409)
```json
{ "timestamp": "2026-12-14T15:56:00Z", "status": 400, "error": "Bad Request",
  "message": "Validation failed", "path": "/api/trips",
  "fieldErrors": [ { "field": "title", "message": "must not be blank" } ] }
```
`fieldErrors` is always present (empty array when not a validation error).

## 2. Role matrix
| Action | Anonymous | HIKER | GUIDE | ADMIN |
|---|---|---|---|---|
| Register / login | yes | – | – | – |
| List / view trips | yes | yes | yes | yes |
| Join / leave trip, my registrations | – | yes | yes (not own trip, R6) | yes |
| Create trip | – | 403 | yes | yes |
| Update trip | – | 403 | own only (else 403) | own only |
| Delete trip | – | 403 | own only | any |
| Participants of trip | – | 403 | own trip | any |
| /api/admin/** | – | 403 | 403 | yes |

## 3. Objects
**UserResponse** `{ "id": 1, "email": "hiker@shyn.kz", "displayName": "Aru Hiker", "role": "HIKER|GUIDE|ADMIN", "blocked": false, "createdAt": "..." }`

**AuthResponse** `{ "token": "eyJ...", "user": UserResponse }`

**TripResponse**
```json
{ "id": 7, "title": "Kolsai Lakes", "region": "Kolsai", "description": "...",
  "startDate": "2027-01-10", "difficulty": 3, "distanceKm": 16.5, "elevationGainM": 820,
  "maxAltitudeM": 2850, "maxParticipants": 10, "meetingPoint": "Sayran bus station",
  "elevationProfile": [1800, 2100, 2500, 2850, 2400],
  "guide": { "id": 2, "displayName": "Daniyar Guide" },
  "confirmedCount": 10, "waitlistCount": 2, "availableSeats": 0, "full": true, "past": false,
  "myStatus": "CONFIRMED|WAITLISTED|null", "myWaitlistPosition": 1,
  "createdAt": "...", "updatedAt": "..." }
```
`myStatus`/`myWaitlistPosition` are null for anonymous users or users without an active registration.

**TripRequest** (POST/PUT)
```json
{ "title": "Kolsai Lakes", "region": "Kolsai", "description": "...", "startDate": "2027-01-10",
  "difficulty": 3, "distanceKm": 16.5, "elevationGainM": 820, "maxAltitudeM": 2850,
  "maxParticipants": 10, "meetingPoint": "Sayran bus station", "elevationProfile": "1800,2100,2500,2850,2400" }
```
Rules: title 3-120 (required); region required (max 60); description max 2000; startDate required, today or later (`@FutureOrToday`); difficulty 1-5; distanceKm 0-200; elevationGainM 0-9000; maxAltitudeM 0-8000; maxParticipants 1-100; meetingPoint max 200; elevationProfile optional, 2-40 comma-separated integers 0-8000 (`@ValidElevationProfile`).

**RegistrationResponse** `{ "id": 31, "tripId": 7, "status": "CONFIRMED|WAITLISTED", "waitlistPosition": null, "createdAt": "..." }`

**MyRegistrationResponse** `{ "id": 31, "status": "...", "waitlistPosition": 2, "createdAt": "...", "trip": TripResponse }`

**ParticipantResponse** `{ "registrationId": 31, "userId": 4, "displayName": "...", "email": "...", "status": "CONFIRMED|WAITLISTED", "waitlistPosition": null, "joinedAt": "..." }`

**PageResponse<T>** `{ "content": [T], "page": 0, "size": 12, "totalElements": 42, "totalPages": 4 }`

**StatsResponse** `{ "totalUsers": 7, "hikers": 4, "guides": 2, "admins": 1, "blockedUsers": 0, "totalTrips": 12, "upcomingTrips": 9, "confirmedRegistrations": 30, "waitlistedRegistrations": 4 }`

## 4. Endpoints
| Method | Path | Auth | Body | Success | Errors |
|---|---|---|---|---|---|
| POST | /api/auth/register | – | `{email, password, displayName}` | 201 AuthResponse (role always HIKER) | 400, 409 email taken |
| POST | /api/auth/login | – | `{email, password}` | 200 AuthResponse | 400, 401 bad credentials / blocked (message "Account is blocked") |
| GET | /api/auth/me | any | – | 200 UserResponse | 401 |
| GET | /api/trips | public | query `q, region, difficulty, dateFrom, mine(bool, auth), includePast(bool, default false), sort, page(0-based), size(default 12, max 50)` | 200 PageResponse<TripResponse> | 400 |
| POST | /api/trips | GUIDE/ADMIN | TripRequest | 201 TripResponse | 400, 401, 403 |
| GET | /api/trips/{id} | public | – | 200 TripResponse | 404 |
| PUT | /api/trips/{id} | owner | TripRequest | 200 TripResponse | 400, 403, 404, 409 (R8) |
| DELETE | /api/trips/{id} | owner/ADMIN | – | 204 | 403, 404 |
| POST | /api/trips/{id}/join | any | – | 201 RegistrationResponse | 404, 409 (R4/R5/R6) |
| POST | /api/trips/{id}/leave | any | – | 204 | 404 (no active registration) |
| GET | /api/me/registrations | any | – | 200 [MyRegistrationResponse] (active only, by trip date) | 401 |
| GET | /api/trips/{id}/participants | owner/ADMIN | – | 200 [ParticipantResponse] (confirmed first, then waitlist FIFO) | 403, 404 |
| GET | /api/admin/users | ADMIN | query `q, page, size` | 200 PageResponse<UserResponse> | 403 |
| PATCH | /api/admin/users/{id} | ADMIN | `{ "role"?: "...", "blocked"?: bool }` | 200 UserResponse | 400, 403, 404, 409 (self-block, self-demote, last admin) |
| GET | /api/admin/stats | ADMIN | – | 200 StatsResponse | 403 |

`sort` values: `date_asc` (default), `date_desc`, `difficulty_asc`, `difficulty_desc`, `title_asc`.
`q` matches title, region, description (case-insensitive). `dateFrom` = startDate >= value. Past trips hidden unless `includePast=true` or `mine=true`.
Regions used in seed / UI select: `Ile-Alatau`, `Talgar`, `Kolsai`, `Charyn`, `Medeu`.

## 5. Domain rules
R1 free seat → CONFIRMED. R2 full → WAITLISTED, FIFO by createdAt. R3 confirmed leaves → earliest waitlisted promoted in the same transaction. R4 one active registration per user/trip (409). R5 past trip → 409. R6 guide cannot join own trip → 409. R7 blocked → login 401 and existing tokens rejected (401). R8 maxParticipants < confirmedCount → 409; raising it promotes waitlist. R9 join/leave lock trip row with PESSIMISTIC_WRITE.
A cancelled registration row is reused on re-join (UNIQUE(user_id, trip_id)); it re-enters the queue at the back.

## 6. DB schema
users(id BIGSERIAL PK, email VARCHAR(120) UNIQUE NOT NULL, password_hash NOT NULL, display_name VARCHAR(80) NOT NULL, role VARCHAR(10) NOT NULL, blocked BOOLEAN NOT NULL DEFAULT false, created_at TIMESTAMPTZ NOT NULL)
trips(id BIGSERIAL PK, title, region, description, start_date DATE, difficulty SMALLINT CHECK 1-5, distance_km NUMERIC(6,1), elevation_gain_m INT, max_altitude_m INT, max_participants INT CHECK >0, meeting_point, elevation_profile VARCHAR(400), guide_id FK users, created_at, updated_at)
registrations(id BIGSERIAL PK, user_id FK users, trip_id FK trips ON DELETE CASCADE, status VARCHAR(12), created_at, UNIQUE(user_id, trip_id))
Indexes: trips(start_date), trips(region), registrations(trip_id, status).

## 7. Frontend module contract
Owners: FRONTEND-APP → `src/{pages,features,api,context,routes}`, `src/App.jsx`, `src/main.jsx`. DESIGN-SYSTEM → `src/{design,three,art}`.
`src/design/index.js` exports (named):
- `Button({variant='primary'|'ghost'|'danger', type='button', loading, disabled, onClick, children, ...rest})`
- `Field({label, name, error, hint, as='input'|'textarea', ...inputProps})` — renders label, input with `aria-invalid`, `aria-describedby`, error text.
- `Select({label, name, value, onChange, options:[{value,label}], error, ...rest})`
- `ConfirmDialog({open, title, message, confirmLabel='Confirm', onConfirm, onCancel, busy})` — native `<dialog>`-like modal, focus trap, Esc closes.
- `ToastProvider` + `useToast()` → `{ success(msg), error(msg), info(msg) }`; region `aria-live="polite"`.
- `Loader({label='Loading'})`, `EmptyState({title, message, action})`, `ErrorState({title, message, onRetry})`
- `Pagination({page, totalPages, onChange})` (0-based page)
- `TripCard({trip, index})` — link to `/trips/:id`, "EXHIBIT 07 — TITLE", art, date, difficulty, seats/full/waitlist/past state, myStatus label.
- `DifficultyScale({value})`, `ElevationLine({profile, height=120, label})` (role="img", aria-label), `RoleBadge({role})`
- `RidgeArt({profile, seed, title})` from `src/art/RidgeArt.jsx` (also re-exported), `Hero3D()` from `src/three/Hero3D.jsx` (lazy-loadable default export, SVG fallback + reduced-motion), `Marquee({items})`, `CursorDot()`, `PageTransition({children})`.
- Helpers: `exhibitNo(id)` → "07", `formatAltitude(n)` → "4 376 M", `formatDate(iso)` in Asia/Almaty.
Global CSS `src/design/global.css` (imported by main.jsx) provides classes: `.container`, `.mono`, `.display`, `.hairline`, `.caption`, `.grid-editorial`, `.table-editorial`, `.page-title`, `.stack`, `.row`, `.sr-only`, `.visually-hidden-focusable`, `.form`, `.status-label`.
API client `src/api/client.js` (axios, `import.meta.env.VITE_API_URL`), `src/context/AuthContext.jsx` (`useAuth()` → `{user, token, login, register, logout, isRole}`).
