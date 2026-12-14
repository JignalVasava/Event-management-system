# SPARK — Full-Stack Event Ticket Booking System

SPARK is a student-focused Event Discovery and Ticket Booking platform built for the **Incubyte TDD Kata Assessment**. Students can discover upcoming campus concerts, Garba nights, college festivals, hackathons, workshops, and sports events, reserve tickets atomically, view booking history, and cancel eligible passes—while admins manage events and seat inventory through a role-protected management console.

---

## Problem Statement

Campus and community event ticketing often breaks under concurrent demand (overselling seats), lacks price immutability when ticket prices change after booking, or leaks booking history when events are removed. SPARK solves these with:
- Persistent file-based SQLite transactions (`BEGIN IMMEDIATE`) with conditional seat updates to eliminate overselling and double cancellations.
- Immutable booking-time unit & total price snapshots stored internally in integer **paise**.
- Soft deletion (`deleted_at`) so removing an event hides it from public discovery while preserving every historical booking.
- Strict JWT + server-side role-based access control (`USER` vs `ADMIN`).

---

## Features

### Student / User Features
- **Authentication:** Secure registration (`USER` role enforced server-side) and JWT login with session restoration (`GET /api/auth/me`).
- **Figma-Aligned Homepage & 3D Concave Carousel:** Dark obsidian/neon-lime visual system (`#0D0714` / `#DFFF35`), `"DON'T JUST HEAR ABOUT IT."` hero, and an interactive inward-curving 3D circular carousel with pause, keyboard, touch, and reduced-motion support.
- **Event Discovery & Combined Search:** Live upcoming events from SQLite with combinable filters for name, category, venue, date range, and price range.
- **Split-Screen Event Details:** Cinematic layout with venue, local-timezone schedule, ticket price, and live seat count.
- **Accessible Booking Modal:** Quantity stepper (`1` to `seatsAvailable`), dynamic total calculation, double-submit protection, and real-time seat refresh.
- **My Bookings & Safe Cancellation:** View confirmed and cancelled passes with booking-time prices and cancel eligible upcoming confirmed bookings with confirmation dialog.

### Admin Features
- **Protected Admin Console (`/admin/events`):** Searchable, filterable event table spanning upcoming and past events.
- **Create & Edit Events:** Validated modals converting local date/time inputs to UTC ISO timestamps and enforcing unique event codes.
- **Add Seats:** Dedicated atomic seat-addition modal (`POST /api/events/:id/add-seats`) that never overwrites concurrent bookings.
- **Soft Delete Events:** Confirmation dialog that hides events from discovery while retaining booking records.

---

## Technology Stack

- **Frontend:** React.js (`18`), Vite (`6`), Tailwind CSS (`3`), React Router DOM (`7`), Axios, React Context API, Lucide React, Vitest + React Testing Library.
- **Backend:** Node.js (`22`), JavaScript (CommonJS), Express.js (`4`), `better-sqlite3`, `jsonwebtoken`, `bcrypt`, `zod`, `helmet`, `cors`, `express-rate-limit`, `dotenv`, Jest + Supertest.
- **Database:** Persistent file-based SQLite with `PRAGMA foreign_keys = ON`, WAL journaling, and versioned SQL migrations.

---

## System Architecture

```text
React + Vite SPA (Tailwind CSS, Context API, Axios, Route Guards)
        │  REST JSON + Authorization: Bearer <JWT>
        ▼
Express.js API
  ├── Helmet, CORS, Auth Rate Limiter, JSON Error Handler
  ├── Zod Request Validation (body / query / params)
  ├── Authenticate (JWT) & Authorize (RBAC) Middleware
  ├── Controllers  (HTTP request/response translation)
  ├── Services     (Business invariants, Clock injection, Transactions)
  └── Repositories (Parameterized SQLite queries via better-sqlite3)
        │
        ▼
Persistent SQLite Database (WAL mode, Foreign Keys ON)
```

---

## Database Schema

1. **`users`**: `id` (PK), `name`, `email` (`UNIQUE`), `password_hash`, `role` (`'USER' | 'ADMIN'`), `created_at`, `updated_at`.
2. **`events`**: `id` (PK), `event_code` (`UNIQUE`), `name`, `description`, `venue`, `category`, `event_datetime` (UTC ISO), `ticket_price` (integer paise, `>= 0`), `seats_available` (integer `>= 0`), `image_url`, `deleted_at` (nullable UTC ISO), `created_at`, `updated_at`.
3. **`bookings`**: `id` (PK), `user_id` (FK -> `users.id` `ON DELETE RESTRICT`), `event_id` (FK -> `events.id` `ON DELETE RESTRICT`), `tickets` (`> 0`), `unit_price_at_booking` (paise), `total_price` (paise), `status` (`'confirmed' | 'cancelled'`), `booked_at`, `cancelled_at`.

Indexes: `idx_events_datetime`, `idx_events_category`, `idx_events_venue`, `idx_bookings_user_id`, `idx_bookings_event_id` (plus unique indexes created automatically by `UNIQUE` on `users.email` and `events.event_code`).

---

## API Endpoint Documentation

All errors return a uniform envelope:
```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable description",
    "details": []
  }
}
```

| Method & Path | Auth / Role | Purpose |
| :--- | :--- | :--- |
| `GET /api/health` | Public | Service health check |
| `POST /api/auth/register` | Public | Register a new `USER` account |
| `POST /api/auth/login` | Public | Authenticate and return expiring JWT + user |
| `GET /api/auth/me` | Authenticated | Return current user profile from JWT |
| `GET /api/events` | Authenticated | List upcoming, non-deleted events |
| `GET /api/events/search` | Authenticated | Search/filter upcoming events (`name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`) |
| `GET /api/events/:id` | Authenticated | Fetch single non-deleted event details |
| `GET /api/admin/events` | `ADMIN` | List all events (upcoming + past; optional `?includeDeleted=true`) |
| `POST /api/events` | `ADMIN` | Create a new event |
| `PUT /api/events/:id` | `ADMIN` | Update event metadata (retains live `seatsAvailable`) |
| `DELETE /api/events/:id` | `ADMIN` | Soft-delete an event while keeping booking history |
| `POST /api/events/:id/book` | Authenticated | Book tickets (`{ "tickets": 2 }`) inside an atomic transaction |
| `POST /api/events/:id/add-seats` | `ADMIN` | Atomically add seats (`{ "seats": 50 }`) |
| `GET /api/bookings/me` | Authenticated | View logged-in user's confirmed and cancelled bookings |
| `POST /api/bookings/:id/cancel` | Booking Owner | Cancel confirmed upcoming booking and restore seats atomically |

*Currency representation:* Monetary values are exchanged in **rupees** in JSON (e.g. `499.5`) and stored internally in SQLite as integer **paise** (`49950`) to eliminate floating-point rounding drift.

---

## Business Rules

- **Unique Event Code:** Enforced at both service layer and SQLite `UNIQUE` constraint during create and update (allowing an event to keep its own code on update).
- **Ticket Validation:** Must be a whole integer `>= 1` and `<= seats_available`. Invalid inputs leave inventory untouched.
- **No Past-Event Booking or Cancellation:** Rejected at `now >= event_datetime` (exact start time inclusive) using server-side UTC comparison and an injectable `Clock` for deterministic tests.
- **Concurrency Protection:** Bookings and cancellations run inside SQLite `BEGIN IMMEDIATE` transactions using conditional `UPDATE` statements (`changes === 1`) so concurrent requests cannot oversell seats or double-restore tickets.
- **Price Snapshot:** `unit_price_at_booking` and `total_price` remain locked even if an admin updates `ticket_price` later.

---

## Local Setup & Execution

### 1. Environment Configuration


### 2. Install Dependencies
```bash
cd backend && npm install
cd ../frontend && npm install
```

### 3. Database Migration & Seeding
```bash
cd backend
npm run migrate       # Applies 001_initial_schema.sql
npm run seed:admin    # Creates ADMIN account from backend/.env
npm run seed:events   # Optional: seeds 6 upcoming campus events
```

### 4. Run Backend & Frontend
```bash
# Terminal 1 (Backend on http://localhost:5000)
cd backend
npm run dev

# Terminal 2 (Frontend on http://localhost:5173)
cd frontend
npm run dev
```

## Demo Admin Credentials

To explore the administrative features of the application, log in using the following demo admin credentials after configuring and seeding the local database:

| Field | Credentials |
|---|---|
| Email | `admin@example.com` |
| Password | `YourDemoPassword` |
| Role | Admin |

The admin account provides access to the following functionalities:

- Create new events.
- Update existing event details.
- Delete events.
- Add seats to existing events.
- Manage event information and ticket availability.

**Note:** These credentials are intended solely for local testing and assessment purposes and should not be used in a production environment.

---

## Testing & Coverage

```bash
# Backend unit + Supertest integration + concurrency tests
cd backend
npm run test:coverage

# Frontend Vitest + React Testing Library tests
cd frontend
npm run test:coverage
```

### Actual Executed Test Results
- **Backend (`Jest`):** `8` suites passed, **`51/51` tests passed** — `93.27%` statements, `70.73%` branches, `97.43%` functions, `93.42%` lines.
- **Frontend (`Vitest`):** `5` test files passed, **`21/21` tests passed** — `81.6%` statements, `73.54%` branches, `54.32%` functions, `81.6%` lines.
- Full test breakdown and compliance matrix are in [docs/test-report.md](docs/test-report.md) and [docs/compliance-checklist.md](docs/compliance-checklist.md).

---

## Screenshots of the Running Application

| Homepage Hero & 3D Carousel (Desktop) | Event Discovery & Filters |
| :---: | :---: |
| ![Homepage Hero](screenshots/01-homepage-hero.png) | ![Event Discovery](screenshots/02-discovery-events.png) |

| Split-Screen Event Details | Accessible Booking Modal |
| :---: | :---: |
| ![Event Details](screenshots/03-event-details.png) | ![Booking Modal](screenshots/04-booking-modal.png) |

| My Bookings & Cancellation | Admin Event Management Console |
| :---: | :---: |
| ![My Bookings](screenshots/05-my-bookings.png) | ![Admin Dashboard](screenshots/06-admin-dashboard.png) |

| Mobile Responsive View (`390×844`) | Zero FOMO & Footer Section |
| :---: | :---: |
| ![Mobile Homepage](screenshots/07-mobile-homepage.png) | ![Zero FOMO and Footer](screenshots/08-how-it-works-and-footer.png) |

---

## Design & Architectural Decisions

- **Soft Deletion (`deleted_at`):** Chosen over `ON DELETE CASCADE` so deleting an event never erases user booking receipts or financial audit trails.
- **Dedicated `add-seats` for Inventory Growth:** `PUT /api/events/:id` updates event metadata without overwriting `seats_available`, preventing an admin editing an event description from clobbering concurrent student bookings.
- **Injectable `Clock`:** Isolates time-sensitive boundary logic (`now >= eventDateTime`) so exact-start-time tests run deterministically in milliseconds.

## Known Limitations & Future Enhancements

- **Limitations:** Single-node SQLite database (no multi-instance horizontal locking), no email/SMS ticket confirmation delivery, and no payment gateway integration (intentionally out of assessment scope).
- **Future Enhancements:** QR-code e-ticket check-in scanning, PostgreSQL adapter for multi-instance deployment, waitlist notifications for sold-out drops, and Playwright browser E2E suite in CI.

---

## My AI Usage

### AI Tools Used
- **Antigravity (Google Deepmind AI Coding Assistant):** Used for architecture planning, incremental Red–Green–Refactor test scaffolding, backend Express/SQLite module implementation, frontend React/Tailwind component generation, debugging test/UI issues, and documentation formatting.
- **Figma MCP Integration:** Used to inspect the `Campus Event Marketplace` Figma design (`node 10:3`) for colors, typography, layout structure, and visual alignment.

### How AI Was Used Across the Workflow
- **Planning & Architecture:** Evaluated database constraints, concurrency-safe SQLite transactions (`BEGIN IMMEDIATE`), soft-delete trade-offs, and API contracts before implementation.
- **TDD & Backend Implementation:** Generated failing unit/integration tests (`[RED]`) before implementing authentication, event search, atomic booking/rollback, add-seats, and cancellation endpoints (`[GREEN]`), followed by schema/helper refactoring.
- **Frontend UI & Verification:** Built React + Tailwind components matching the Figma hero and 3D concave carousel, fixed focus-management and carousel pause-state bugs caught by Vitest/RTL, and verified live pages via headless browser screenshots.

### Manual Review, Modifications & Personal Reflection

> - *What I reviewed, tested, or modified manually:* 
performed unit testing , checked wheather each component worked fine or not , used POSTMAN for post request and used browser for get request testing and analyzed the code if it consist of all the required features and as the coding agent gave me code in type script , so i asked agent to convert it in java script. also in website desgin i added crousal and users were able to see event once when user logged in but changed that to when user is not logged in , can see events but for booking , user has to logg in and in admin section all the filters were not present so added them and cancellled events were not shown in separate section so added that and only current events were showing so added past event in the database too , remove my ticket section from admin, before when creating event , we can only specify event's image but added option to upload image as well , chnaged the footer section as it was not according to figma design and also the changes in the platform were not immediate , it took refresh to update the changes in ui, so fixed that
performed unit testing , checked whether each component worked fine or not , used POSTMAN for post request and used browser for get request testing and analyzed the code if it consist of all the required features and as the coding agent gave me code in TypeScript , so I asked agent to convert it in JavaScript. also in website design I added carousel and users were able to see event once when user logged in but changed that to when user is not logged in , can see events but for booking , user has to log in and in admin section all the filters were not present so added them and cancelled events were not shown in separate section so added that and only current events were showing so added past event in the database too , remove my ticket section from admin, before when creating event , we can only specify event's image but added option to upload image as well , changed the footer section as it was not according to Figma design and also the changes in the platform were not immediate , it took refresh to update the changes in UI, so fixed that
> - *Limitations or mistakes encountered while using AI:* 
so, even after specifying the techstack that the code should be in node.js and react.js still antigravity gave me code in typescript , so through prompt i fixed that , and i provided Figma design link still the UI's some part wasn't exactly like that Ex footer section 
so, even after specifying the tech stack that the code should be in Node.js and React.js still Antigravity gave me code in TypeScript , so through prompt I fixed that , and I provided Figma design link still the UI's some part wasn't exactly like that Ex footer section 
> - *Reflection on responsible AI-assisted development:* 
AI significantly accelerated my development process by helping me with requirement analysis, architectural planning, boilerplate generation, test case identification, and debugging. It allowed me to spend more time focusing on business logic and important technical decisions rather than repetitive development tasks.

However, I realized that AI-generated code should not be accepted blindly. In the context of TDD, it is important to ensure that tests are written before implementation, fail for the expected reasons, and pass only when the required functionality is correctly implemented. AI should support this discipline rather than encourage shortcuts.

I also believe that using AI does not reduce my responsibility for the code. As a developer, I should understand the implementation, verify its correctness, question architectural decisions, and be able to explain and maintain the code independently.

My biggest takeaway is that AI should be used as a development assistant rather than a replacement for independent thinking, problem-solving, and engineering judgment. Responsible AI-assisted development is about balancing development speed with code quality, reliability, and ownership.
