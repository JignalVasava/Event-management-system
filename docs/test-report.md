# SPARK — Executed Test & Coverage Report

Generated after final code and UI updates on **2026-12-12**.

## 1. Backend Test Suite (`Jest` + `Supertest`)

Command: `npm run test:coverage` (inside `backend/`)

- **Test Suites:** `8 passed, 8 total`
- **Tests:** `51 passed, 51 total`
- **Execution Time:** `29.68 s`
- **Database Mode:** Isolated temporary file-based SQLite databases (`PRAGMA foreign_keys = ON`, WAL mode) per test suite.

### Suite Breakdown
- `tests/unit/migration.test.js` (`3/3` passed): Foreign key enforcement, schema tables/indexes, idempotent migrations, negative price/seat `CHECK` constraints.
- `tests/unit/authorization.test.js` (`3/3` passed): `requireRole('ADMIN')` unauthenticated (`401`), non-admin (`403`), and admin pass-through.
- `tests/unit/bookingRollback.test.js` (`1/1` passed): SQLite transaction rollback when booking insert fails after seat decrement.
- `tests/integration/health.test.js` (`2/2` passed): `GET /api/health` and uniform `404` error envelope.
- `tests/integration/auth.test.js` (`9/9` passed): Registration, bcrypt hashing, `ADMIN` role escalation prevention, duplicate email rejection (`409`), validation errors (`400`), login + expiring JWT, invalid credentials (`401`), `GET /api/auth/me` with valid/missing/malformed/invalid/expired JWTs.
- `tests/integration/events.test.js` (`16/16` passed): Admin create/update/soft-delete, `includeDeleted=true` admin listing, admin image upload (`POST /api/events/upload-image`) + static serving, non-admin `403`, unauthenticated `401`, duplicate `eventCode` (`409`), update retaining own `eventCode`, upcoming-only listing, past event exclusion, search by name/venue/category/date range/price range/combined filters, invalid filter ranges (`400`), `404` handling.
- `tests/integration/bookings.test.js` (`10/10` passed): Single/multi-ticket booking, seat decrement, booking-time price snapshot immunity to later event price updates, invalid ticket quantities (`0`, negative, fractional, missing, non-numeric), sold-out & excess seat rejection, past-event & exact-start-time rejection, concurrency safety (`Promise.all`), admin `add-seats` + concurrent booking consistency.
- `tests/integration/cancellations.test.js` (`7/7` passed): `GET /api/bookings/me` owner isolation & empty state, confirmed/cancelled history with event metadata, owner cancellation before start restoring exact seats, non-owner `403`, exact-start-time & post-start rejection, double & concurrent cancellation safety, `404` on unknown booking.

### Backend Coverage Summary (`jest --coverage`)

| Metric | Coverage |
| :--- | :--- |
| **Statements** | `93.27%` |
| **Branches** | `70.73%` |
| **Functions** | `97.43%` |
| **Lines** | `93.42%` |

- `src/app.js`: `100%` statements
- `src/db/migrate.js`: `100%` statements
- `src/modules/auth/`: `95.77%` statements (`100%` repository, routes, schemas)
- `src/modules/events/`: `92.89%` statements (`97.61%` repository, `100%` routes, schemas)
- `src/modules/bookings/`: `94.95%` statements (`100%` repository, routes, schemas)

---

## 2. Frontend Test Suite (`Vitest` + `React Testing Library`)

Command: `npm run test:coverage` (inside `frontend/`)

- **Test Files:** `5 passed, 5 total`
- **Tests:** `21 passed, 21 total`
- **Production Build (`vite build`):** Passed (`1682 modules transformed`, `0` errors)

### Suite Breakdown
- `tests/App.test.jsx` (`3/3` passed): Homepage hero/discovery/footer render, `My tickets` hidden on `/admin/*` routes, 404 fallback route.
- `tests/authPages.test.jsx` (`5/5` passed): `ProtectedRoute` redirect to `/login`, `AdminRoute` non-admin redirect & admin pass-through, `LoginPage` validation/password toggle/backend error display, `RegisterPage` submission & redirect.
- `tests/homeAndBooking.test.jsx` (`5/5` passed): Public event cards & Sign In modal on unauthenticated Book click, sold-out & past event disabled buttons, upcoming fetch error/retry & search filter execution, `BookingModal` quantity bounds, dynamic total price calculation, conflict error refresh, booking confirmation, and immediate `HomePage` card seat update without refreshing.
- `tests/eventDetailsAndDelete.test.jsx` (`3/3` passed): `EventDetailsPage` split-screen metadata rendering, `ConcaveEventCarousel` prev/next/pause controls, `DeleteEventModal` soft deletion.
- `tests/myBookingsAndAdmin.test.jsx` (`5/5` passed): `MyBookingsPage` cancellation eligibility (only confirmed upcoming bookings) + confirmation dialog, `AdminEventsPage` schedule ordering (`Current -> Upcoming -> Past`), event creation, image upload beside URL, past & `Cancelled Events` dropdown filtering, date range filtering (without price filters) with validation and reset, add-seats modals, and immediate inventory sync updates.

### Frontend Coverage Summary (`vitest --coverage`)

| Metric | Coverage |
| :--- | :--- |
| **Statements** | `81.6%` |
| **Branches** | `73.54%` |
| **Functions** | `54.32%` |
| **Lines** | `81.6%` |

---

## 3. Live End-to-End Smoke Verification

Executed against live Express (`http://localhost:5000`) + Vite preview (`http://localhost:5173`) backed by `backend/data/spark.db`:
1. Verified `GET /api/events` returned the 6 seeded upcoming events.
2. Registered a new `USER`, logged in, booked 2 tickets (seats decremented), booked 1 ticket on a second event and cancelled it (seats restored).
3. Verified all 7 desktop (`1440×900`) and mobile (`390×844`) views visually in headless Microsoft Edge and saved screenshots to `screenshots/`.
