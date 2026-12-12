# StagePass — Event Ticket Booking System

A full-stack, concurrency-safe **Event Ticket Booking System** built with **React, TypeScript, Vite, Tailwind CSS, Express.js, Prisma ORM, and PostgreSQL** following strict **Red-Green-Refactor Test-Driven Development (TDD)**.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Features & Business Rules](#features--business-rules)
- [Technology Stack](#technology-stack)
- [Project Architecture](#project-architecture)
- [Prerequisites](#prerequisites)
- [Installation & Setup](#installation--setup)
- [Running the Application](#running-the-application)
- [Demo Accounts & Authentication](#demo-accounts--authentication)
- [API Endpoint Documentation](#api-endpoint-documentation)
- [Testing & Coverage Report](#testing--coverage-report)
- [Screenshots](#screenshots)
- [Deployment Instructions](#deployment-instructions)
- [Submission Checklist](#submission-checklist)
- [My AI Usage](#my-ai-usage)

---

## Project Overview

StagePass allows attendees to discover upcoming live events, search and filter across categories, dates, and ticket prices, reserve tickets with real-time PostgreSQL row-level locking, view booking history with locked-in snapshot pricing, and cancel eligible bookings before an event begins. Administrators have a dedicated role-protected console to create, update, and delete events and dynamically add seat inventory.

---

## Features & Business Rules

### Implemented User & Admin Features
- **Authentication & RBAC**: JWT-based authentication, `bcryptjs` password hashing, and `USER` / `ADMIN` role-based access control.
- **Upcoming Events & Search**: Chronological listing of upcoming events plus filtering by keyword (`name`, `venue`, `eventCode`), category, date range, and price range.
- **Transactional Ticket Booking**: Interactive ticket quantity selector on both Event Cards and Event Details pages with real-time price calculation and confirmation feedback.
- **Booking History & Cancellation**: View all confirmed and cancelled bookings with locked-in prices and cancel eligible bookings before event start.
- **Admin Event Console**: KPI summary cards, event management table (with optional past-events toggle), Create Event form, Edit Event form, Delete confirmation modal, and Add Seats modal.

### Enforced Domain Business Rules
1. **Unique Event Codes**: Enforced at both service validation and PostgreSQL unique index levels; duplicates return HTTP `409 Conflict`.
2. **Whole-Number Ticket Counts**: Ticket quantities must be integers `>= 1` (rejects `0`, negatives, decimals, and non-numeric values with `400`).
3. **Seat Availability Guard**: Bookings requesting more tickets than `availableSeats` fail with `409 Conflict` and never decrement available seats.
4. **No Past-Event Bookings**: Events whose `dateTime <= now` cannot be booked (`400 Bad Request`).
5. **Immutable Booking Records & Snapshot Pricing**: Every confirmed booking persists `userId`, `eventId`, `tickets`, `unitPrice`, `totalPrice` (`unitPrice * tickets` at booking time), `bookedAt`, and `status`. Later price changes to the event never alter existing bookings.
6. **Owner-Only Pre-Event Cancellation**: Only the user who created the booking can cancel it (`403 Forbidden` for others, including admins), and only before the event starts (`400 Bad Request` once started).
7. **Seat Restoration & No Double Cancellation**: Cancelling marks the booking `CANCELLED` (`cancelledAt` timestamp) and restores `tickets` back to `event.availableSeats`. Attempting to cancel an already cancelled booking returns `409 Conflict`.
8. **Race-Condition Prevention**: Both booking and cancellation execute inside `prisma.$transaction` using PostgreSQL `SELECT ... FOR UPDATE` row-level locks, plus PostgreSQL `CHECK` constraints (`available_seats >= 0`, `tickets >= 1`).

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, React Router v6, Axios, Lucide React |
| **Backend** | Node.js, TypeScript, Express.js, Zod, JWT (`jsonwebtoken`), `bcryptjs`, Helmet, CORS |
| **Database** | PostgreSQL 15, Prisma ORM (`@prisma/client`) |
| **Testing** | Vitest, Supertest (API integration & concurrency), React Testing Library, jsdom, `@vitest/coverage-v8` |
| **Tooling** | ESLint, Prettier, Git |

---

## Project Architecture

```text
event-ticket-booking/
├── backend/
│   ├── prisma/
│   │   ├── migrations/        # Prisma schema & PostgreSQL CHECK constraint migrations
│   │   ├── schema.prisma      # User, Event, Booking models
│   │   └── seed.ts            # Env-configurable admin & sample event seeder
│   ├── src/
│   │   ├── config/            # Environment configuration (dev & test DB routing)
│   │   ├── lib/               # Singleton Prisma client
│   │   ├── middleware/        # JWT authenticate, requireRole, centralized errorHandler
│   │   ├── modules/
│   │   │   ├── auth/          # Register, login, profile
│   │   │   ├── events/        # CRUD, upcoming list, search, add-seats
│   │   │   └── bookings/      # Transactional book, my bookings, transactional cancel
│   │   ├── types/             # Express Request augmentation
│   │   ├── utils/             # Typed AppError classes & route param helpers
│   │   ├── app.ts             # Express application factory
│   │   └── server.ts          # HTTP server entrypoint
│   └── tests/                 # Supertest integration & concurrency tests
├── frontend/
│   └── src/
│       ├── api/               # Axios client & modular API wrappers
│       ├── components/        # Navbar, ProtectedRoute, EventCard, EventForm, Modals
│       ├── context/           # AuthContext, ToastContext
│       ├── pages/             # Home, Login, Register, Events, Details, Bookings, Admin
│       ├── test/              # React Testing Library suites
│       ├── types/             # Shared TypeScript interfaces
│       └── utils/             # Currency, date formatting, error extraction
├── prompts/                   # Unedited AI conversation exports for submission
├── screenshots/               # Verified application screenshots
├── package.json               # Root monorepo scripts
└── README.md
```

---

## Prerequisites

- **Node.js** `>= 20` (developed on `v22.21.1`)
- **npm** `>= 10`
- **PostgreSQL** `>= 14` (tested with PostgreSQL 15 on `localhost:5432`)
- **Git**

---

## Installation & Setup

### 1. Clone and Install Dependencies

```bash
git clone <your-repo-url>
cd event-ticket-booking-system
npm run install:all
```

### 2. PostgreSQL Setup

Create two empty PostgreSQL databases (one for development, one for isolated automated tests):

```sql
CREATE DATABASE event_booking;
CREATE DATABASE event_booking_test;
```

### 3. Environment Variables

Copy the example environment files and fill in your local PostgreSQL credentials and a strong JWT secret:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Key `backend/.env` variables:
- `PORT=5000`
- `CORS_ORIGIN=http://localhost:5173`
- `DATABASE_URL="postgresql://<user>:<password>@localhost:5432/event_booking?schema=public"`
- `TEST_DATABASE_URL="postgresql://<user>:<password>@localhost:5432/event_booking_test?schema=public"`
- `JWT_SECRET="<strong-random-secret>"`
- `JWT_EXPIRES_IN="1d"`
- `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (used by `prisma/seed.ts`)

> Note: If your PostgreSQL password contains special characters (`@`, `#`, `/`, `%`, etc.), URL-encode them in the connection string. Never commit `.env` files to Git.

### 4. Run Database Migrations & Seed

From `backend/`:

```bash
cd backend
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed
```

To also apply migrations to the test database (`event_booking_test`):

```bash
node -e "require('dotenv').config(); const { execSync } = require('child_process'); execSync('npx prisma migrate deploy', { stdio: 'inherit', env: { ...process.env, DATABASE_URL: process.env.TEST_DATABASE_URL } });"
```

---

## Running the Application

From the repository root in two terminals:

```bash
# Terminal 1: Backend API (http://localhost:5000)
npm run dev:backend

# Terminal 2: Frontend Vite SPA (http://localhost:5173)
npm run dev:frontend
```

---

## Demo Accounts & Authentication

- **Regular User Account**: Register directly through the UI at `/register` or via `POST /api/auth/register`. Registration always assigns the `USER` role.
- **Admin Account**: Created automatically by `npm run prisma:seed --prefix backend` using the `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` values configured in `backend/.env` (default local template in `backend/.env.example`: `admin@eventhub.local` / `AdminPassword123!`). Change these credentials for any non-local environment.

---

## API Endpoint Documentation

All `/api/events` and `/api/bookings` endpoints require `Authorization: Bearer <JWT>`.

### Auth
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new `USER` account and return JWT + user |
| `POST` | `/api/auth/login` | Public | Authenticate credentials and return JWT + user |
| `GET` | `/api/auth/me` | Protected | Return current authenticated user profile |

### Events
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/events` | Protected | List upcoming events (`includePast=true` supported for `ADMIN`) |
| `GET` | `/api/events/search` | Protected | Filter by `q`, `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` |
| `GET` | `/api/events/:id` | Protected | Fetch single event details |
| `POST` | `/api/events` | Admin | Create a new event (`eventCode` must be unique) |
| `PUT` | `/api/events/:id` | Admin | Update event details |
| `DELETE` | `/api/events/:id` | Admin | Delete an event |
| `POST` | `/api/events/:id/add-seats` | Admin | Add seats to an event (`{ "seats": 50 }`) |

### Bookings
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/events/:id/book` | Protected | Book tickets (`{ "tickets": 2 }`) inside a locked transaction |
| `GET` | `/api/bookings/me` | Protected | List logged-in user's bookings with event details |
| `POST` | `/api/bookings/:id/cancel` | Booking Owner | Cancel a confirmed booking before event start and restore seats |

---

## Testing & Coverage Report

Run all backend and frontend tests:

```bash
npm test
```

Run with coverage reports:

```bash
npm run test:coverage --prefix backend
npm run test:coverage --prefix frontend
```

Run linting and TypeScript/Vite production builds:

```bash
npm run lint
npm run build:backend
npm run build:frontend
```

### Latest Verified Test Results
- **Backend (`vitest` + `supertest` against PostgreSQL `event_booking_test`)**:
  - **3 test files, 31/31 tests passing** (`auth.test.ts`: 10, `events.test.ts`: 11, `bookings.test.ts`: 10 — including `Promise.all` concurrent overbooking prevention).
  - **Coverage**: **89.25%** statements / **95.65%** functions (`auth`: 96.63%, `bookings`: 95.26%, `events`: 90.18%).
- **Frontend (`vitest` + React Testing Library + `jsdom`)**:
  - **4 test files, 11/11 tests passing** (`authFlow.test.tsx`, `eventsAndBooking.test.tsx`, `bookingsAndAdmin.test.tsx`, `pagesAndAdminForms.test.tsx`).
  - **Coverage**: **74.17%** statements overall (`components`: 82.50%, `pages`: 81.27%, `context`: 86.55%).

---

## Screenshots

### 1. Landing Page
![Landing Page](./screenshots/01-landing-page.png)

### 2. Upcoming Events Dashboard & Filters
![Events Dashboard](./screenshots/02-events-dashboard.png)

### 3. Event Details & Booking Confirmation
![Event Details and Booking](./screenshots/03-event-details-booking.png)

### 4. My Bookings & Cancellation Status
![My Bookings](./screenshots/04-my-bookings.png)

### 5. Admin Event Console
![Admin Dashboard](./screenshots/05-admin-dashboard.png)

---

## Deployment Instructions

1. Provision a managed PostgreSQL database (e.g., Supabase, Neon, RDS, or Render Postgres) and set `DATABASE_URL`, `JWT_SECRET`, and `CORS_ORIGIN` on the backend host.
2. Build and start the backend:
   ```bash
   cd backend
   npm ci
   npx prisma generate
   npx prisma migrate deploy
   npm run build
   npm start
   ```
3. Set `VITE_API_BASE_URL=https://<your-backend-domain>/api` and build the frontend static bundle:
   ```bash
   cd frontend
   npm ci
   npm run build
   ```
   Deploy `frontend/dist` to Vercel, Netlify, or Cloudflare Pages with SPA fallback routing (`/* -> /index.html`).

---

## Submission Checklist

- **Unedited AI Conversation Exports**: Before creating the final submission link or Git bundle, export the complete, unedited Antigravity conversation history into `prompts/`.
- **Git Bundle (optional private submission)**:
  ```bash
  git bundle create <your-full-name>.bundle --all
  git bundle verify <your-full-name>.bundle
  ```

---

## My AI Usage

### AI Tools Used
- **Google Antigravity** (agentic coding workspace powered by **Gemini**) was used as an interactive engineering partner throughout this assessment.

### How I Used AI
- **Architecture & Database Design**: Reviewed the PDF requirements with AI to design a clean monorepo separating Express/Prisma backend modules (`auth`, `events`, `bookings`) from the React SPA, including PostgreSQL `CHECK` constraints and `SELECT ... FOR UPDATE` row-level locking for concurrency safety.
- **Test-Driven Development (TDD)**: Followed a strict Red-Green-Refactor cadence where AI helped scaffold Supertest integration tests (`auth.test.ts`, `events.test.ts`, `bookings.test.ts`) and verify failing states before writing service and controller implementations.
- **Frontend UI & Component Testing**: Collaborated with AI to build reusable Tailwind CSS components (`EventCard`, `BookTicketsModal`, `EventForm`, `ConfirmModal`), route guards, and React Testing Library test suites.
- **Verification & Troubleshooting**: Used AI to catch TypeScript strict-mode issues (`req.params` typing in Express v5 types, `vite-env.d.ts`), validate ESLint/Vite builds, and verify end-to-end flows in a live browser.

### What I Reviewed, Configured, and Verified Myself
- Installed and managed local PostgreSQL 15 databases (`event_booking` and `event_booking_test`) via pgAdmin and configured private environment credentials in `backend/.env`.
- Reviewed the database schema, transactional locking SQL (`FOR UPDATE`), snapshot pricing logic, JWT/bcrypt security boundaries, and Git Red-Green-Refactor commit history.
- Verified test outputs, build results, and live application behavior across registration, booking, cancellation, seat restoration, and admin operations.

### Reflection on Workflow Impact
Using an AI engineering partner accelerated boilerplate setup and UI styling while keeping focus on domain invariants, concurrency correctness, and test coverage. Enforcing test-first commits (`RED` before `GREEN`) ensured every AI-generated endpoint and component remained grounded in verifiable requirements rather than assumptions.
