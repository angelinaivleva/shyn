// Single source for the deck: used for the HTML/PDF, the PPTX and PRESENTATION_SCRIPT.md.
export const TESTS = {
  backend: { passed: 54, total: 54, classes: 7 },
  frontend: { passed: 39, total: 39, files: 5 },
  e2e: { passed: 1, total: 1 },
};

const T = TESTS;

export const slides = [
  {
    no: '01', kicker: 'Full Stack Development · Final project · Topic #6', title: 'Shyn',
    lead: 'шың — peak. A platform for organizing hiking trips in the Almaty region, with automatic participant management.',
    bullets: ['Author: Lia Xe (individual project)', 'Spring Boot 3 · React · PostgreSQL 16', 'github.com/angelinaivleva/shyn'],
    image: 'screenshots/landing.png',
    notes: 'Hello, my name is Lia Xe. My project is called Shyn, which means "peak" in Kazakh. It is my individual final project for Full Stack Development, course topic number six: a multi-user platform for organizing hiking events with automated participant management. The backend is Spring Boot 3 with PostgreSQL, and the frontend is React. In the next minutes I will show the problem, the architecture, the main algorithm, security, testing, and then a short live demo.',
  },
  {
    no: '02', kicker: 'Why', title: 'Problem',
    bullets: ['Hiking groups in Almaty organise trips in messenger chats', 'Seat limits are not enforced — trips get overbooked', 'No waitlist: when someone drops out, the organiser has to find a replacement by hand', 'Guides lose track of who is really coming'],
    right: ['Target users', 'Hiking guides and organisers', 'Individual hikers', 'Platform administrators'],
    notes: 'Many hiking groups in the Almaty region coordinate trips in messenger chats. This creates real problems. Nobody enforces the seat limit, so trips are overbooked. There is no waitlist, so when a person drops out, the guide must search for a replacement manually. And guides lose track of who is actually coming. My target users are hiking guides and organizers, individual hikers, and platform administrators who manage the community.',
  },
  {
    no: '03', kicker: 'What', title: 'Solution & roles',
    lead: 'Guides publish trips with a fixed capacity. Hikers join. The system enforces capacity and runs the waitlist automatically.',
    table: { head: ['Role', 'Can do'], rows: [
      ['HIKER', 'Browse, search, filter; join / leave; see own trips and waitlist position'],
      ['GUIDE', 'Everything a hiker can + create, edit, delete own trips; see participants'],
      ['ADMIN', 'Search users, change roles, block / unblock, delete any trip, statistics'],
    ] },
    notes: 'My solution is simple: guides publish trips with a fixed capacity, hikers join, and the system enforces the capacity and manages the waitlist automatically. There are three roles. A hiker can browse, search and join trips and see their waitlist position. A guide can do everything a hiker can, plus create, edit and delete their own trips and see participants. An admin manages users, roles and blocking, and can see statistics. All permissions are checked on the server, the UI only reflects them.',
  },
  {
    no: '04', kicker: 'How it is built', title: 'Architecture',
    bullets: ['Three tiers: React SPA → REST API → PostgreSQL', 'Middleware layer: request logging + JWT filter', 'Controllers only delegate; business rules live in services', 'Flyway migrations, DTO records, one error schema'],
    image: 'architecture.png', wide: true,
    notes: 'This is the three-tier architecture. The React single-page app talks to the REST API through one axios client. Every request passes the middleware layer: a request-logging filter and the JWT authentication filter. Then Spring Security checks roles, controllers validate the input and delegate to services, where all business rules live. Repositories use Spring Data JPA. The database is PostgreSQL 16 with Flyway migrations. For tests and as a fallback I use H2 in PostgreSQL mode.',
  },
  {
    no: '05', kicker: 'Data', title: 'ER model',
    bullets: ['users 1—N trips (guide)', 'users N—M trips through registrations', 'UNIQUE(user_id, trip_id): one active registration per trip', 'Indexes: trips(start_date), trips(region), registrations(trip_id, status)'],
    image: 'er.png', wide: true,
    notes: 'The data model has three tables. Users have a role and a blocked flag; users are never deleted, only blocked. Trips belong to a guide and have capacity, difficulty from one to five and metrics like altitude. Registrations connect users and trips with a status: confirmed, waitlisted or cancelled. A unique constraint on user and trip prevents duplicates. I added indexes on start date, region, and trip plus status, because these columns are used in search and in counting.',
  },
  {
    no: '06', kicker: 'Choices', title: 'Technology',
    lead: 'Conventional, well-documented tools, so every part can be explained and defended.',
    bullets: ['No Lombok: plain, explicit Java', 'DTOs are Java records; entities never leave the API', 'Everything configured through environment variables'],
    table: { head: ['Technology', 'Reason'], rows: [
      ['Spring Boot 3 · Java 17', 'Mature, transactions + security built in'],
      ['Spring Security + JWT', 'Stateless API, easy for a SPA'],
      ['PostgreSQL 16 + Flyway', 'Row locks, constraints, versioned schema'],
      ['React + Vite + axios', 'Fast dev server, one API client'],
      ['@react-three/fiber · SVG', '3D hero, generated trip artwork'],
      ['JUnit · Mockito · Vitest · Playwright', 'Unit, API and browser tests'],
    ] },
    notes: 'Here are my technology choices and why. Spring Boot gives transactions, validation and security out of the box. JWT keeps the API stateless, which fits a single-page app. PostgreSQL gives real row locks and check constraints, and Flyway versions the schema. React with Vite gives a fast development loop. For the visual identity I used react-three-fiber for the 3D mountain and generated SVG art instead of stock photos. For quality I use JUnit, Mockito, Vitest and Playwright.',
  },
  {
    no: '07', kicker: 'Key feature', title: 'Waitlist + locking',
    bullets: ['join: lock trip row → count CONFIRMED → CONFIRMED or WAITLISTED (FIFO)', 'leave: CONFIRMED → CANCELLED, then promote the oldest WAITLISTED in the same transaction', 'Capacity below confirmed count → 409; capacity up → promotion', 'SELECT … FOR UPDATE (@Lock PESSIMISTIC_WRITE) — two users never get the last seat'],
    code: 'RegistrationService.join()\n  trip = tripRepository.findByIdForUpdate(id)\n  confirmed = count(trip, CONFIRMED)\n  status = confirmed < capacity ? CONFIRMED : WAITLISTED\n\nRegistrationService.leave()\n  reg.status = CANCELLED\n  fillFreeSeats(trip)   // oldest WAITLISTED → CONFIRMED',
    notes: 'This is the key algorithm, in RegistrationService. When a user joins, I first lock the trip row with a pessimistic write lock, which is SELECT FOR UPDATE. Then I count confirmed participants. If there is a free seat, the registration is confirmed; otherwise it is waitlisted, ordered first-in first-out by creation time. When a confirmed user leaves, the oldest waitlisted person is promoted in the same transaction. Because of the lock, two users can never both take the last seat. I proved this with a test using eight parallel threads.',
  },
  {
    no: '08', kicker: 'Protection', title: 'Security',
    bullets: ['BCrypt password hashes; password ≥ 8 chars with a letter and a digit', 'JWT HS256, 24h, claims userId + role; secret ≥ 256 bits from env', 'User re-loaded on every request → blocked users are cut off at once', 'Registration always creates HIKER; only ADMIN promotes', 'Admin cannot block or demote self; last admin is protected', 'JSON 401 / 403 handlers, no stack traces, CORS from env'],
    right: ['Status codes', '401 — no / invalid / expired token', '403 — wrong role or not the owner', '409 — business rule conflict', '400 — validation, with fieldErrors'],
    notes: 'For security: passwords are hashed with BCrypt and must contain a letter and a digit. Login returns a JWT signed with HS256, valid for 24 hours, with user id and role claims. The secret comes from an environment variable. My JWT filter reloads the user on every request, so a blocked user loses access immediately. Public registration always creates a hiker, so nobody can make themselves admin. An admin cannot block or demote themselves, and the last admin is protected. Errors use one JSON format, without stack traces.',
  },
  {
    no: '09', kicker: 'Quality', title: 'Testing',
    stats: [
      [`${T.backend.passed}/${T.backend.total}`, `Backend tests · ${T.backend.classes} classes`],
      [`${T.frontend.passed}/${T.frontend.total}`, `Frontend tests · ${T.frontend.files} files`],
      [`${T.e2e.passed}/${T.e2e.total}`, 'Playwright E2E journey'],
    ],
    bullets: ['Unit: rules R1-R9 with Mockito', 'API: CRUD, search, error schema, roles (401 / 403 / 409)', 'Concurrency: 8 threads, 1 seat → exactly 1 CONFIRMED', 'E2E: hiker logs in, searches, joins, sees My Expeditions'],
    notes: `Testing. On the backend I have ${T.backend.total} tests in ${T.backend.classes} classes, all passing. Unit tests with Mockito cover every domain rule from R1 to R9. Integration tests with MockMvc and H2 check CRUD, search and pagination, the error format, and the role restrictions. One test starts eight threads that try to join a trip with one seat, and exactly one is confirmed. On the frontend I have ${T.frontend.total} Vitest tests for validation and components, and a Playwright end-to-end test of the hiker journey.`,
  },
  {
    no: '10', kicker: 'Demo', title: 'Screens & live demo',
    shots: ['screenshots/trips.png', 'screenshots/trip-detail.png', 'screenshots/guide-studio.png', 'screenshots/admin.png'],
    bullets: ['1 Register → 2 Login as hiker → 3 Role restrictions', '4 Guide: create / edit / delete trip', '5 Join a full trip → waitlist #', '6 Leave → automatic promotion', '7 Admin: block, role change, stats', '8 Validation & errors · 9 Swagger · 10 Git history'],
    notes: 'These are the main screens: the trip catalogue, the trip detail page with capacity and waitlist, the guide studio, and the admin panel. Every trip is shown as a numbered exhibit with artwork generated from its elevation profile. In the live demo I will register a user, log in as a hiker, show role restrictions, create and edit a trip as a guide, join a full trip to get a waitlist position, leave to show automatic promotion, use the admin panel, show validation errors, Swagger, and the Git history.',
  },
  {
    no: '11', kicker: 'Process & next steps', title: 'Git, limits, future',
    bullets: ['Git: main + fix/integration + docs-and-tests, scoped commits (feat/fix/test/docs)', 'CI: GitHub Actions runs backend tests, frontend tests and build', 'Limits: no email notifications; no payments; images are generated, not uploaded', 'Future: email / Telegram notification on promotion, maps and GPX tracks, trip reviews, deployment to a cloud host'],
    right: ['Commit history', 'feat(auth) · feat(trips)', 'feat(registrations)', 'feat(ui) · feat(web)', 'fix(web) · test(backend)', 'docs · build · chore'],
    notes: 'Finally, process and next steps. I used Git with a main branch and feature branches for integration and for docs and tests, with scoped commit messages. GitHub Actions runs backend tests, frontend tests and the build. Current limitations: there are no email notifications, no payments, and trip images are generated, not uploaded. In the future I want to notify users by email or Telegram when they are promoted from the waitlist, add maps and GPX tracks, and deploy to a cloud host. Thank you, I am ready for questions.',
  },
];
