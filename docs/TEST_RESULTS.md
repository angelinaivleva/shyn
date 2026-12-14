# Shyn — Test Results

**Date:** 2026-12-14
**Result:** all suites green — **94 tests, 0 failures** (54 backend + 39 frontend unit + 1 end-to-end)

## Environment

| Component | Version |
|---|---|
| Java | OpenJDK 21.0.13 runtime, compiled for Java 17 (`<java.version>17</java.version>`) |
| Build | Maven Wrapper (`./mvnw`), Spring Boot |
| Backend test DB | H2 in-memory, PostgreSQL mode (`application-test.yml`) |
| Runtime DB (e2e) | PostgreSQL 16, fresh seed data |
| Node.js | 22 (v22.23.5) |
| Frontend unit tests | Vitest 2 + Testing Library + jsdom |
| E2E | Playwright 1.66, Google Chrome (`CHROME_PATH=/usr/bin/google-chrome`) |

## 1. Backend (JUnit 5, Spring Boot Test)

Command: `cd backend && ./mvnw -q -B test` (counts from `target/surefire-reports/TEST-*.xml`)

| Test class | Tests | Passed | Failed | Errors | Skipped |
|---|---:|---:|---:|---:|---:|
| `kz.shyn.service.RegistrationServiceTest` | 16 | 16 | 0 | 0 | 0 |
| `kz.shyn.service.TripServiceTest` | 6 | 6 | 0 | 0 | 0 |
| `kz.shyn.service.AdminServiceTest` | 4 | 4 | 0 | 0 | 0 |
| `kz.shyn.api.AuthApiTest` | 8 | 8 | 0 | 0 | 0 |
| `kz.shyn.api.TripApiTest` | 9 | 9 | 0 | 0 | 0 |
| `kz.shyn.api.RegistrationApiTest` | 4 | 4 | 0 | 0 | 0 |
| `kz.shyn.api.AdminApiTest` | 7 | 7 | 0 | 0 | 0 |
| **Total (7 classes)** | **54** | **54** | **0** | **0** | **0** |

Coverage: business rules R1–R9 at service level (join/leave, capacity, waitlist ordering and promotion,
past-trip and own-trip restrictions, capacity edits); a concurrency boundary test
(`RegistrationApiTest.concurrentJoinsNeverOverbook`) where 8 threads join a 1-seat trip at once
and the trip is never overbooked; API tests for authentication (register/login/JWT, validation errors), role-based access
(HIKER / GUIDE / ADMIN, 401 vs 403), trip CRUD and search, registrations and admin endpoints.

## 2. Frontend unit tests (Vitest)

Command: `cd frontend && npx vitest run`

| Test file | Tests | Passed | Failed |
|---|---:|---:|---:|
| `src/features/validation.test.js` | 18 | 18 | 0 |
| `src/pages/Register.test.jsx` | 7 | 7 | 0 |
| `src/design/TripCard.test.jsx` | 7 | 7 | 0 |
| `src/design/Field.test.jsx` | 3 | 3 | 0 |
| `src/i18n/i18n.test.jsx` (EN / RU / KZ dictionaries) | 4 | 4 | 0 |
| **Total (5 files)** | **39** | **39** | **0** |

Coverage: client-side validation rules (login, register, trip form), Register/Login form behaviour
(field errors, submit), TripCard states (confirmed, waitlist position, full, past, seats left, link),
and the accessible `Field` component (label, error, `aria-invalid`/`aria-describedby`).

## 3. End-to-end (Playwright)

Command: `cd frontend && npm run e2e` (here: `CHROME_PATH=/usr/bin/google-chrome npx playwright test`)
Requires the backend (:8080) and Vite dev server (:5173) running against seeded data.

| Spec | Tests | Passed | Failed |
|---|---:|---:|---:|
| `tests/e2e/hiker-journey.spec.js` | 1 | 1 | 0 |

Hiker journey: log in as `hiker@shyn.kz` → Trips → search "Kim" → open the full trip *Kim-Asar*
(FULL — WAITLIST 1) → "Join waitlist" → UI shows "YOU ARE ON THE WAITLIST — POSITION 2" →
My Expeditions lists Kim-Asar in the waitlist table with position #2 → leave via the confirmation
dialog → waitlist empty again. An API clean-up in `beforeAll`/`afterAll` keeps the test repeatable;
it was run twice in a row, green both times (~6 s).

## Summary

| Suite | Files / classes | Tests | Passed | Failed |
|---|---:|---:|---:|---:|
| Backend (JUnit) | 7 | 54 | 54 | 0 |
| Frontend unit (Vitest) | 5 | 39 | 39 | 0 |
| E2E (Playwright) | 1 | 1 | 1 | 0 |
| **Total** | **13** | **94** | **94** | **0** |
