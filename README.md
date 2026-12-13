# Box Office — Event Ticket Booking System

A full-stack **Event Ticket Booking System** built with **FastAPI**, **SQLAlchemy**, **React**, and **Tailwind CSS**. Users can register, authenticate with JWTs, browse and filter upcoming events, book tickets with atomic seat locking, and manage or cancel bookings. Administrators manage events and add seat inventory through a dedicated Admin Console.

---

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Core Features & Business Rules](#core-features--business-rules)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [API Endpoints](#api-endpoints)
- [Local Setup & Running](#local-setup--running)
- [Testing & Test Report](#testing--test-report)
- [Screenshots](#screenshots)
- [My AI Usage](#my-ai-usage)

---

## Architecture Overview

```mermaid
flowchart LR
    UI["React SPA (Vite + Tailwind)"] -->|"Axios + Bearer JWT"| API["FastAPI REST API"]
    API -->|"Auth & RBAC (PyJWT + bcrypt)"| Routers["Routers: auth, events, bookings"]
    Routers -->|"Atomic SQLAlchemy Updates"| DB[("SQLite (events.db) / PostgreSQL")]
```

1. **Client (`React 18 + Vite`)**: Single-page application with `react-router-dom` protected routes, Axios request/response interceptors for Bearer token injection and `401` session expiration handling, and native `<dialog>` modals.
2. **API (`FastAPI + Pydantic v2`)**: Strict input validation (`StrictInt`, `AwareDatetime`, `Decimal` pricing), custom `400` validation formatting, and role-based access control (`user` vs `admin`).
3. **Persistence (`SQLAlchemy 2.0`)**: Defaults to an on-disk SQLite database (`events.db`) with `PRAGMA foreign_keys=ON` enabled per connection, and supports PostgreSQL via `DATABASE_URL` (`postgresql+psycopg://`).

---

## Core Features & Business Rules

| Rule / Capability | Implementation Details |
| :--- | :--- |
| **User Authentication & RBAC** | `POST /api/auth/register` and `POST /api/auth/login` with `bcrypt` password hashing and HS256 JWT tokens (`sub`, `exp`). Case-insensitive email uniqueness (`409` on duplicate). Admin self-registration is disabled by default (`403`). |
| **Seeded Admin Account** | On startup, `seed_admin()` ensures the configured admin account exists (`admin@example.com` / `Admin@123` by default). |
| **Unique Event Codes** | Normalized to uppercase in schemas (`to_upper=True`) with a database unique index (`409` on duplicate during create or update). |
| **Upcoming Events & Search** | `GET /api/events` and `GET /api/events/search` only return upcoming events (`date_time > utcnow()`). Supports filtering by `name`, `venue`, `category`, `start_date`, `end_date`, `min_price`, and `max_price`. |
| **Atomic Booking & Concurrency Safety** | `POST /api/events/{id}/book` validates whole-number quantities (`>= 1`) and performs a single conditional `UPDATE` (`date_time > now` and `seats_available >= tickets`) so concurrent requests cannot oversell seats. |
| **Price Snapshot & Ledger** | Every booking records `user_id`, `event_id`, `tickets`, `total_price` (`ticket_price * tickets` at booking time), `booked_at` (UTC), and `status` (`confirmed` / `cancelled`). |
| **Safe Cancellations** | Only the booking owner (`403` otherwise) can cancel before the event starts (`400` if started). Uses an atomic `confirmed -> cancelled` transition so a booking cannot be cancelled twice and seats are restored exactly once. |
| **Referential Integrity** | Events with existing booking records are protected by `ondelete="RESTRICT"` (`409` on delete attempt). |
| **Exact Monetary Storage** | Custom SQLAlchemy `Money` `TypeDecorator` stores prices as integer cents in the database to prevent floating-point rounding drift across SQLite and PostgreSQL. |
| **Frontend UX & Safeguards** | Real-time search & category tabs, disabled booking controls for sold-out or started events, quantity stepper capped at available seats, instant booking confirmation summary, cancellation controls, and an Admin dashboard with event metrics and seat-addition modal. |

---

## Tech Stack

- **Backend**: Python, FastAPI, SQLAlchemy 2.0, Pydantic v2, PyJWT, Passlib (`bcrypt`), `psycopg[binary]`, Uvicorn
- **Testing**: `pytest`, `httpx` (`fastapi.testclient.TestClient`)
- **Frontend**: React 18, Vite 6, React Router 6, Tailwind CSS 3, Axios, Lucide React

---

## Project Structure

```text
.
├── event-ticketing-backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app, lifespan table creation, admin seeding, CORS
│   │   ├── config.py            # Environment configuration with safe local defaults
│   │   ├── database.py          # SQLAlchemy engine, SQLite FK pragma, session dependency
│   │   ├── models.py            # User, Event, Booking ORM models + UTCDateTime & Money types
│   │   ├── schemas.py           # Pydantic request/response schemas & strict validators
│   │   ├── auth.py              # JWT creation/verification, bcrypt context, RBAC guards
│   │   └── routers/
│   │       ├── auth.py          # /api/auth/register, /api/auth/login
│   │       ├── events.py        # /api/events CRUD, search, add-seats
│   │       └── bookings.py      # /api/events/:id/book, /api/bookings/me, cancel
│   ├── tests/
│   │   ├── conftest.py          # Isolated temp SQLite test fixtures
│   │   ├── test_auth.py         # Registration, login, RBAC, JWT validation tests
│   │   ├── test_events.py       # Event CRUD, uniqueness, upcoming & search filter tests
│   │   └── test_bookings.py     # Booking rules, concurrency, add-seats, cancellation tests
│   ├── events.db                # Default local SQLite database (auto-created if absent)
│   ├── pytest.ini
│   ├── requirements.txt
│   └── test-report.txt          # Exported pytest results (33/33 passed)
├── box-office-frontend/
│   └── ticket-app/
│       ├── index.html
│       ├── package.json
│       ├── tailwind.config.js
│       ├── vite.config.js
│       ├── .env.example
│       └── src/
│           ├── api/client.js    # Axios instance, auth header & 401 expiry handling
│           ├── context/         # AuthContext (session state & cross-tab sync)
│           ├── components/      # Brand, DateTile, EmptyState, EventCard, Modal, BookingModal, AdminEventModal, Navbar, PageHeader, ProtectedRoute, Toast
│           ├── pages/           # LoginPage, RegisterPage, EventsPage, MyBookingsPage, AdminPage
│           └── utils/           # Currency & UTC-to-local date formatting helpers, useNow hook
├── screenshots/                 # Application screenshots rendered below
├── prompts/                     # Unedited AI chat session exports
└── README.md
```

---

## API Endpoints

### Auth (`/api/auth`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new user (`role` defaults to `"user"`) |
| `POST` | `/api/auth/login` | Public | Authenticate and receive a JWT `access_token` + `user` |

### Events (`/api/events` — Bearer JWT required)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/events` | Authenticated | List all upcoming events ordered by `date_time` |
| `GET` | `/api/events/search` | Authenticated | Filter upcoming events (`name`, `venue`, `category`, `start_date`, `end_date`, `min_price`, `max_price`) |
| `POST` | `/api/events` | Admin | Create a new event (`201`) |
| `PUT` | `/api/events/{event_id}` | Admin | Partially update event details |
| `DELETE` | `/api/events/{event_id}` | Admin | Delete an event (`204`; returns `409` if bookings exist) |
| `POST` | `/api/events/{event_id}/add-seats` | Admin | Atomically add seats to an event |

### Bookings (`/api` — Bearer JWT required)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/events/{event_id}/book` | Authenticated | Book `{"tickets": n}` seats for an upcoming event (`201`) |
| `GET` | `/api/bookings/me` | Authenticated | List logged-in user's bookings (newest first) |
| `POST` | `/api/bookings/{booking_id}/cancel` | Owner | Cancel a confirmed booking before start time and restore seats |

---

## Local Setup & Running

### Prerequisites

- **Python 3.11+** (tested with Python 3.14)
- **Node.js 18+** and **npm**

### 1. Start the Backend API

```bash
cd event-ticketing-backend

# Create and activate a virtual environment
python3 -m venv .venv
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Start the FastAPI server (defaults to SQLite at ./events.db)
uvicorn app.main:app --reload --port 8000
```

- API base URL: `http://localhost:8000`
- Interactive OpenAPI docs: `http://localhost:8000/docs`
- Default seeded Admin credentials:
  - **Email**: `admin@example.com`
  - **Password**: `Admin@123`

#### Optional Backend Environment Variables

No `.env` file is required for local runs. To customize behavior or connect PostgreSQL, export environment variables before starting `uvicorn`:

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `DATABASE_URL` | `sqlite:///./events.db` | Database URL (`postgresql://...` auto-maps to `postgresql+psycopg://...`) |
| `JWT_SECRET` | Random 64-char hex per start | Set a fixed secret to keep user sessions valid across restarts |
| `TOKEN_MINUTES` | `60` | JWT expiration window in minutes |
| `ADMIN_EMAIL` | `admin@example.com` | Seeded admin email |
| `ADMIN_PASSWORD` | `Admin@123` | Seeded admin password |
| `ALLOW_ADMIN_REGISTRATION` | `false` | Allow registering `role: "admin"` via `/api/auth/register` |

### 2. Start the Frontend Application

```bash
cd box-office-frontend/ticket-app

# Optional: configure API URL and display currency
cp .env.example .env

# Install dependencies
npm install

# Start the Vite dev server
npm run dev
```

- Frontend URL: `http://localhost:5173`
- Frontend `.env` options (`.env.example`):
  - `VITE_API_URL=http://localhost:8000`
  - `VITE_CURRENCY=INR`

---

## Testing & Test Report

The backend suite uses an isolated temporary SQLite database per test run (`tests/conftest.py`) and covers authentication, authorization, event uniqueness, search filtering, input validation, concurrent booking race-condition protection, price snapshotting, and cancellation rules.

Run the backend test suite:

```bash
cd event-ticketing-backend
.venv/bin/pytest -v
```

Latest verified test output (saved in [`event-ticketing-backend/test-report.txt`](event-ticketing-backend/test-report.txt)):

- **Total**: 33 tests
- **Passed**: 33
- **Failed**: 0
- **Duration**: 36.69s

<details>
<summary>View full pytest test report (33/33 passed)</summary>

```text
tests/test_auth.py::test_register_and_login PASSED                       [  3%]
tests/test_auth.py::test_duplicate_email_is_case_insensitive PASSED      [  6%]
tests/test_auth.py::test_admin_self_registration_blocked PASSED          [  9%]
tests/test_auth.py::test_invalid_password PASSED                         [ 12%]
tests/test_auth.py::test_missing_or_invalid_jwt[headers0] PASSED         [ 15%]
tests/test_auth.py::test_missing_or_invalid_jwt[headers1] PASSED         [ 18%]
tests/test_bookings.py::test_booking_snapshots_price PASSED              [ 21%]
tests/test_bookings.py::test_invalid_ticket_count_leaves_seats[0] PASSED [ 24%]
tests/test_bookings.py::test_invalid_ticket_count_leaves_seats[-1] PASSED [ 27%]
tests/test_bookings.py::test_invalid_ticket_count_leaves_seats[1.5] PASSED [ 30%]
tests/test_bookings.py::test_invalid_ticket_count_leaves_seats[2.0] PASSED [ 33%]
tests/test_bookings.py::test_invalid_ticket_count_leaves_seats[2] PASSED [ 36%]
tests/test_bookings.py::test_invalid_ticket_count_leaves_seats[True] PASSED [ 39%]
tests/test_bookings.py::test_invalid_ticket_count_leaves_seats[11] PASSED [ 42%]
tests/test_bookings.py::test_invalid_ticket_count_leaves_seats[1000000000000000000000000000000] PASSED [ 45%]
tests/test_bookings.py::test_past_and_missing_events PASSED              [ 48%]
tests/test_bookings.py::test_concurrent_bookings_never_oversell PASSED   [ 51%]
tests/test_bookings.py::test_add_seats PASSED                            [ 54%]
tests/test_bookings.py::test_owner_cancels_once PASSED                   [ 57%]
tests/test_bookings.py::test_non_owner_cannot_cancel PASSED              [ 60%]
tests/test_bookings.py::test_cannot_cancel_started_event PASSED          [ 63%]
tests/test_bookings.py::test_event_with_bookings_cannot_be_deleted PASSED [ 66%]
tests/test_events.py::test_admin_update_and_delete PASSED                [ 69%]
tests/test_events.py::test_non_admin_forbidden PASSED                    [ 72%]
tests/test_events.py::test_duplicate_code_on_create_and_update PASSED    [ 75%]
tests/test_events.py::test_list_and_search_show_upcoming_only PASSED     [ 78%]
tests/test_events.py::test_search_filters[params0] PASSED                [ 81%]
tests/test_events.py::test_search_filters[params1] PASSED                [ 84%]
tests/test_events.py::test_search_filters[params2] PASSED                [ 87%]
tests/test_events.py::test_search_filters[params3] PASSED                [ 90%]
tests/test_events.py::test_search_filters[params4] PASSED                [ 93%]
tests/test_events.py::test_search_rejects_bad_ranges[params0] PASSED     [ 96%]
tests/test_events.py::test_search_rejects_bad_ranges[params1] PASSED     [100%]
======================== 33 passed, 1 warning in 36.69s ========================
```

</details>

---

## Screenshots

### Login & Member Access
![Login Screen](screenshots/login.png)

### Upcoming Events & Category Filters
![Upcoming Events Dashboard](screenshots/events.png)

### Book Tickets Modal
![Book Tickets Modal](screenshots/booking-modal.png)

### My Bookings & Cancellation
![My Bookings](screenshots/my-bookings.png)

### Admin Console
![Admin Console](screenshots/admin-console.png)

---

## My AI Usage

### AI Tools Used
- **Google Antigravity / Gemini**: Used as an engineering assistant across backend verification, frontend UI iteration, debugging, and documentation.

### How I Used AI
- **Backend Auditing & Verification**: Verified SQLAlchemy models, atomic `UPDATE` concurrency guards, edge-case validation (`StrictInt`, `AwareDatetime`, `Money` integer cents), and ran the full `pytest` suite against assessment requirements.
- **Database & Configuration Review**: Inspected `app/config.py` and `app/database.py` to confirm file-backed SQLite persistence (`events.db`), PostgreSQL compatibility, and CORS alignment between FastAPI and Vite.
- **Frontend UI & Error Diagnostics**: Explored UI variants, reviewed React components, Tailwind theme tokens, native `<dialog>` accessibility, and Vite production builds.
- **Documentation**: Structured this `README.md` with clear setup steps, architecture diagrams, API references, live screenshots, and test reporting.

### Reflection on AI Impact
- **Velocity with Guardrails**: AI accelerated verification of edge cases (such as overselling under concurrent requests, stale price snapshots on updates, and CORS/port alignment) and helped iterate on frontend polish quickly.
- **Critical Human Oversight**: Relying blindly on generated output can introduce subtle mismatches—such as IDE diagnostics or missed non-code deliverables—so every API rule, database query, and test assertion was verified directly against running code and `pytest` output.
- **Workflow Takeaway**: Treating AI as a pair programmer—writing automated tests to enforce invariants first and inspecting every diff—kept the codebase small, readable, and predictable.
