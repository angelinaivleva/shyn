# Shyn — presentation script

Deck: docs/presentation/Shyn_Presentation.pptx / .pdf · 11 slides · about 40 seconds per slide (6-8 minutes).
Test numbers used: backend 54/54, frontend 39/39, E2E 1/1.

## Slide 01 — Shyn

Hello, my name is Lia Xe. My project is called Shyn, which means "peak" in Kazakh. It is my individual final project for Full Stack Development, course topic number six: a multi-user platform for organizing hiking events with automated participant management. The backend is Spring Boot 3 with PostgreSQL, and the frontend is React. In the next minutes I will show the problem, the architecture, the main algorithm, security, testing, and then a short live demo.

## Slide 02 — Problem

Many hiking groups in the Almaty region coordinate trips in messenger chats. This creates real problems. Nobody enforces the seat limit, so trips are overbooked. There is no waitlist, so when a person drops out, the guide must search for a replacement manually. And guides lose track of who is actually coming. My target users are hiking guides and organizers, individual hikers, and platform administrators who manage the community.

## Slide 03 — Solution & roles

My solution is simple: guides publish trips with a fixed capacity, hikers join, and the system enforces the capacity and manages the waitlist automatically. There are three roles. A hiker can browse, search and join trips and see their waitlist position. A guide can do everything a hiker can, plus create, edit and delete their own trips and see participants. An admin manages users, roles and blocking, and can see statistics. All permissions are checked on the server, the UI only reflects them.

## Slide 04 — Architecture

This is the three-tier architecture. The React single-page app talks to the REST API through one axios client. Every request passes the middleware layer: a request-logging filter and the JWT authentication filter. Then Spring Security checks roles, controllers validate the input and delegate to services, where all business rules live. Repositories use Spring Data JPA. The database is PostgreSQL 16 with Flyway migrations. For tests and as a fallback I use H2 in PostgreSQL mode.

## Slide 05 — ER model

The data model has three tables. Users have a role and a blocked flag; users are never deleted, only blocked. Trips belong to a guide and have capacity, difficulty from one to five and metrics like altitude. Registrations connect users and trips with a status: confirmed, waitlisted or cancelled. A unique constraint on user and trip prevents duplicates. I added indexes on start date, region, and trip plus status, because these columns are used in search and in counting.

## Slide 06 — Technology

Here are my technology choices and why. Spring Boot gives transactions, validation and security out of the box. JWT keeps the API stateless, which fits a single-page app. PostgreSQL gives real row locks and check constraints, and Flyway versions the schema. React with Vite gives a fast development loop. For the visual identity I used react-three-fiber for the 3D mountain and generated SVG art instead of stock photos. For quality I use JUnit, Mockito, Vitest and Playwright.

## Slide 07 — Waitlist + locking

This is the key algorithm, in RegistrationService. When a user joins, I first lock the trip row with a pessimistic write lock, which is SELECT FOR UPDATE. Then I count confirmed participants. If there is a free seat, the registration is confirmed; otherwise it is waitlisted, ordered first-in first-out by creation time. When a confirmed user leaves, the oldest waitlisted person is promoted in the same transaction. Because of the lock, two users can never both take the last seat. I proved this with a test using eight parallel threads.

## Slide 08 — Security

For security: passwords are hashed with BCrypt and must contain a letter and a digit. Login returns a JWT signed with HS256, valid for 24 hours, with user id and role claims. The secret comes from an environment variable. My JWT filter reloads the user on every request, so a blocked user loses access immediately. Public registration always creates a hiker, so nobody can make themselves admin. An admin cannot block or demote themselves, and the last admin is protected. Errors use one JSON format, without stack traces.

## Slide 09 — Testing

Testing. On the backend I have 54 tests in 7 classes, all passing. Unit tests with Mockito cover every domain rule from R1 to R9. Integration tests with MockMvc and H2 check CRUD, search and pagination, the error format, and the role restrictions. One test starts eight threads that try to join a trip with one seat, and exactly one is confirmed. On the frontend I have 39 Vitest tests for validation and components, and a Playwright end-to-end test of the hiker journey.

## Slide 10 — Screens & live demo

These are the main screens: the trip catalogue, the trip detail page with capacity and waitlist, the guide studio, and the admin panel. Every trip is shown as a numbered exhibit with artwork generated from its elevation profile. In the live demo I will register a user, log in as a hiker, show role restrictions, create and edit a trip as a guide, join a full trip to get a waitlist position, leave to show automatic promotion, use the admin panel, show validation errors, Swagger, and the Git history.

## Slide 11 — Git, limits, future

Finally, process and next steps. I used Git with a main branch and feature branches for integration and for docs and tests, with scoped commit messages. GitHub Actions runs backend tests, frontend tests and the build. Current limitations: there are no email notifications, no payments, and trip images are generated, not uploaded. In the future I want to notify users by email or Telegram when they are promoted from the waitlist, add maps and GPX tracks, and deploy to a cloud host. Thank you, I am ready for questions.

## Live demo order

1. Register a new account (role is HIKER).
2. Log in as hiker@shyn.kz.
3. Open /studio or /admin as hiker → access is refused.
4. Log in as guide@shyn.kz: create, edit and delete a trip.
5. As hiker, join Kim-Asar (full) → waitlist position.
6. As a confirmed participant, leave → the first person on the waitlist is promoted.
7. Admin: block a user, change a role, look at statistics.
8. Show validation errors in the trip form and a 409 (capacity below confirmed).
9. Swagger at http://localhost:8080/swagger-ui.html.
10. Git history on GitHub (branches and scoped commits).
