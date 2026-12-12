# SPARK — Assessment Requirement-to-Implementation Compliance Checklist

| Requirement | Implementation | Verification / Tests |
| :--- | :--- | :--- |
| **Node.js + Express REST API** | `backend/src/app.js`, `backend/src/server.js` | `backend/tests/integration/health.test.js` |
| **Persistent file-based SQLite (`PRAGMA foreign_keys = ON`)** | `backend/src/config/database.js`, `backend/src/db/migrations/001_initial_schema.sql` | `backend/tests/unit/migration.test.js` |
| **`POST /api/auth/register` (USER role, bcrypt, no duplicate email)** | `backend/src/modules/auth/` (`auth.routes.js`, `auth.service.js`, `auth.repository.js`) | `backend/tests/integration/auth.test.js` |
| **`POST /api/auth/login` (expiring JWT + safe user)** | `backend/src/modules/auth/auth.service.js`, `backend/src/utils/jwt.js` | `backend/tests/integration/auth.test.js` |
| **JWT & RBAC middleware (`401` / `403`)** | `backend/src/middleware/authenticate.js`, `backend/src/middleware/authorize.js` | `backend/tests/unit/authorization.test.js`, `auth.test.js` |
| **`POST /api/events` (Admin only, unique `event_code`, paise storage)** | `backend/src/modules/events/`, `backend/src/utils/money.js` | `backend/tests/integration/events.test.js` |
| **`GET /api/events` (Protected, upcoming & non-deleted)** | `backend/src/modules/events/events.repository.js` | `backend/tests/integration/events.test.js` |
| **`GET /api/events/search` (Name, venue, category, date/price ranges)** | `backend/src/modules/events/events.schemas.js`, `events.repository.js` | `backend/tests/integration/events.test.js` |
| **`PUT /api/events/:id` (Admin only, retain own code, reject duplicate)** | `backend/src/modules/events/events.service.js` | `backend/tests/integration/events.test.js` |
| **`DELETE /api/events/:id` (Admin only, soft delete preserving history)** | `backend/src/modules/events/events.repository.js` (`deleted_at`) | `backend/tests/integration/events.test.js` |
| **`POST /api/events/:id/book` (Atomic txn, `>=1`, `<=seats`, no past/exact start, price snapshot)** | `backend/src/modules/bookings/bookings.service.js`, `bookings.repository.js` | `backend/tests/integration/bookings.test.js`, `bookingRollback.test.js` |
| **`POST /api/events/:id/add-seats` (Admin only, atomic increment)** | `backend/src/modules/bookings/bookings.service.js` | `backend/tests/integration/bookings.test.js` |
| **`GET /api/bookings/me` (Owner-scoped confirmed & cancelled history)** | `backend/src/modules/bookings/bookings.routes.js`, `bookings.repository.js` | `backend/tests/integration/cancellations.test.js` |
| **`POST /api/bookings/:id/cancel` (Owner only, before start, atomic seat restore, no double cancel)** | `backend/src/modules/bookings/bookings.service.js` | `backend/tests/integration/cancellations.test.js` |
| **React + Vite + Tailwind SPA + Figma Homepage & 3D Carousel** | `frontend/src/pages/HomePage.jsx`, `ConcaveEventCarousel.jsx` | `frontend/tests/App.test.jsx`, `eventDetailsAndDelete.test.jsx` |
| **Search & Filters, Event Details, Booking Modal** | `EventFilters.jsx`, `EventDetailsPage.jsx`, `BookingModal.jsx` | `frontend/tests/homeAndBooking.test.jsx`, `eventDetailsAndDelete.test.jsx` |
| **Login, Register, Route Guards, My Bookings, Admin UI** | `LoginPage.jsx`, `RegisterPage.jsx`, `ProtectedRoute.jsx`, `AdminRoute.jsx`, `MyBookingsPage.jsx`, `AdminEventsPage.jsx` | `frontend/tests/authPages.test.jsx`, `myBookingsAndAdmin.test.jsx` |
| **Red–Green–Refactor Git History & AI Co-authorship** | Fresh repo commits with `[RED]` / `[GREEN]` / `refactor` + `Co-authored-by: Antigravity <AI@users.noreply.github.com>` | `git log` |
| **Test Report, Screenshots, Prompts Folder, README** | `docs/test-report.md`, `screenshots/*.png`, `prompts/`, `README.md` | Verified in Phase 10 |
