# AuditoReserve

> Full-stack campus auditorium reservation and facility management platform with distributed Redis locking, real-time Socket.IO notifications, BullMQ background workers, and Razorpay checkout.

[![License: ISC](https://img.shields.io/badge/License-ISC-blue.svg)](https://opensource.org/licenses/ISC)
[![CI](https://img.shields.io/badge/CI-GitHub_Actions-2088FF.svg?logo=githubactions&logoColor=white)](./.github/workflows/ci.yml)
[![Node.js](https://img.shields.io/badge/Node.js-24-339933.svg?logo=node.js&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-18.3-61DAFB.svg?logo=react&logoColor=black)](https://react.dev/)
[![Express](https://img.shields.io/badge/Express-4.21-000000.svg?logo=express)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose_9.6-47A248.svg?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Redis](https://img.shields.io/badge/Redis-ioredis_5.10-DC382D.svg?logo=redis&logoColor=white)](https://redis.io/)
[![Tests](https://img.shields.io/badge/Tests-255_Passing-brightgreen.svg)](#testing)

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Tech Stack](#tech-stack)
- [Architecture Overview](#architecture-overview)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation & Environment Setup](#installation--environment-setup)
- [Running the Project](#running-the-project)
- [API Reference](#api-reference)
- [Testing & Linting](#testing--linting)
- [Deployment & CI/CD](#deployment--cicd)
- [Future Improvements](#future-improvements)
- [License & Author](#license--author)

---

## Overview

University auditoriums and seminar halls often deal with overlapping requests, manual email approvals, uncollected payments, and slow paper receipts.

**AuditoReserve** replaces that workflow with a structured, automated booking lifecycle:

1. **Discover** venues with capacity, hourly pricing, amenities, photo galleries, and live monthly calendars.
2. **Request** a date and time slot under Redis distributed locking so overlapping bookings cannot slip through.
3. **Review** requests in the Admin console; approving creates a Razorpay order, sets a 12-hour payment hold, and auto-declines conflicting pending requests.
4. **Pay & Verify** via Razorpay Checkout with `crypto.timingSafeEqual` HMAC-SHA256 verification and Redis-backed idempotency keys.
5. **Confirm & Track** with real-time Socket.IO notifications, transactional emails, and streaming PDF receipts stored on Cloudinary.

---

## Key Features

### Student Experience
- **Cinematic Discovery & Slider:** Homepage hero with integrated auditorium search dock, Cloudinary-optimized venue imagery, and an auto/manual floating-arrow carousel (`FeaturedAuditoriumsSlider.jsx`) when more than 3 halls exist.
- **Availability Calendar:** Month-by-month slot inspection via `/api/bookings/calendar`.
- **Conflict-Guarded Booking Requests:** Maximum 3 active pending requests per student, server-side overlap prevention, and 24-hour unreviewed expiry.
- **Razorpay Checkout:** In-app payment flow with 12-hour hold countdown timer and idempotent order/verification requests.
- **Verified PDF Receipts:** In-app receipt preview (`ReceiptModal.jsx`) and direct PDF download stream (`/api/payments/:bookingId/receipt/download`).
- **Live Notifications & Theme:** Real-time Socket.IO updates (lazy-loaded only after login), unread badge counter, and light/dark mode persisted via `theme-init.js`.

### Administrator Operations
- **Venue Management (CRUD):** Create, edit, and delete auditoriums with up to 5 Cloudinary image uploads (and automatic cleanup on replacement/deletion).
- **Approval Queue:** Paginated, filterable booking oversight with atomic approval/rejection and automatic conflict cancellation.
- **Automated Expiry:** Standalone BullMQ worker releases expired pending requests and unpaid 12-hour holds without manual intervention.

### Platform Engineering
- **Decoupled Worker Process:** Isolates BullMQ jobs (`email-queue`, `booking-expiry`, `pdf-generation-queue`) from the HTTP/Socket.IO API server.
- **Security Controls:** `httpOnly` JWT access/refresh cookies with rotation, CSRF protection (`Origin`/`Referer` allow-list + `X-Requested-With` header), strict CORS allow-list, Helmet headers, CSP in `frontend/public/_headers`, Zod request validation, and Redis sliding-window rate limiting.
- **Zero-Disk PDF Pipeline:** PDFKit streams invoice bytes straight into Cloudinary without writing temporary files to disk.
- **Observability & Probes:** `X-Request-Id` correlation middleware, Winston JSON logs (`http` level in production), `/api/ready` and worker `:10000/ready` readiness checks, Sentry error tracking (API, worker, and frontend), Bearer-protected `/metrics`, Prometheus (`:9090`), and auto-provisioned Grafana (`:3001`, 7 panels).
- **UI & Theme Polish:** Interactive auto-stepping `HowItWorksTimeline.jsx`, `RevealOnScroll.jsx` choreography, hero parallax, floating-arrow `FeaturedAuditoriumsSlider.jsx`, and obsidian-zinc dark mode persisted via `theme-init.js`.
- **Optimized Frontend Bundle:** Route-level `React.lazy()` code splitting, Rollup `manualChunks`, and lazy-loaded `socket.io-client` and `framer-motion` (excluded from initial `/` load).

---

## Tech Stack

| Layer | Technologies (from manifests) |
| :--- | :--- |
| **Frontend** | React `^18.3.1`, Vite `^6.0.7`, React Router DOM `^7.1.1`, Tailwind CSS `^4.0.0` (`@tailwindcss/vite`), Axios `^1.7.9`, `date-fns` `^4.1.0`, `framer-motion` `^15.0.3`, `lucide-react` `^0.469.0`, `socket.io-client` `^4.8.1`, `@sentry/react` `^11.29.0` |
| **Backend API** | Node.js `24`, Express `^4.21.0`, Socket.IO `^4.8.3` + `@socket.io/redis-adapter` `^8.3.0`, Zod `^4.6.7`, Helmet `^8.1.0`, `cors` `^2.8.6`, `cookie-parser` `^1.4.7`, `bcryptjs` `^3.0.3`, `jsonwebtoken` `^9.0.3`, Winston `^3.19.0`, Morgan `^1.10.1` |
| **Database & Cache** | MongoDB (Mongoose `^9.6.2`), Redis (`ioredis` `^5.10.1`) |
| **Background Jobs** | BullMQ `^5.78.0` (`email-queue`, `booking-expiry`, `pdf-generation-queue`), PDFKit `^0.20.2` |
| **External Services** | Razorpay `^2.9.6`, Cloudinary `^1.41.3` + Multer `^2.1.1` / `multer-storage-cloudinary` `^4.0.0`, Nodemailer `^8.0.7` / Brevo HTTP API |
| **Observability** | `prom-client` `^15.1.3`, Prometheus (`v3.17.0`), Grafana (`13.4.1`, auto-provisioned 7-panel dashboard), Sentry (`@sentry/node` & `@sentry/react` `^11.29.0`) |
| **Testing & Quality** | Vitest `^2.1.8` + Testing Library (`frontend`), Jest `^30.5.2` + Supertest `^7.3.1` + `ioredis-mock` `^8.13.1` (`backend`), ESLint `^9.39.5` (`frontend`) / ESLint `^10.17.0` (`backend`) |
| **CI/CD & Containers** | GitHub Actions (`.github/workflows/ci.yml`, `cd.yml`), Docker (`node:24-alpine`), Docker Compose, Cloudflare Pages / Netlify (`_headers`, `_redirects`), Render (API + Worker) |

> **Note:** Check exact installed versions in `backend/package.json` and `frontend/package.json` (lockfiles committed in both).

---

## Architecture Overview

AuditoReserve runs as a **decoupled two-process backend** (HTTP/Socket.IO API + BullMQ Worker) paired with a **React SPA frontend**, connected through MongoDB and Redis.

```mermaid
flowchart LR
    Browser["React 18 SPA (Vite)"] -->|"HTTPS /api/*"| API["Express API (server.js :5000)"]
    Browser <-->|"WSS /socket.io"| API
    API <--> MongoDB[("MongoDB")]
    API <--> Redis[("Redis (Cache / Locks / Queues / PubSub)")]
    API -->|"Enqueue jobs"| Redis
    Worker["BullMQ Worker (worker.js :10000)"] <--> Redis
    Worker <--> MongoDB
    Worker --> Email["Brevo / SMTP"]
    Worker --> Cloudinary["Cloudinary CDN"]
    API --> Razorpay["Razorpay"]
```

For full C4 context, sequence diagrams, ER schema, locking model, and deployment topology, see **[ARCHITECTURE.md](./ARCHITECTURE.md)**. For CI/CD, Docker Compose, monitoring, and operational runbooks, see **[DevOps.md](./DevOps.md)**.

---

## Project Structure

```text
Auditorium Booking System/
├── .github/workflows/
│   ├── ci.yml                # Frontend test/build/audit, Backend Jest + Mongo/Redis, Docker build
│   └── cd.yml                # Triggers Render API + Worker deploy hooks after CI passes on main
├── ARCHITECTURE.md           # Full system architecture, diagrams, ER model, and ADRs
├── DevOps.md                 # DevOps audit, CI/CD, Docker stack, monitoring, and runbook
├── README.md                 # Project overview, setup, API summary, and usage
├── package.json              # Root convenience scripts (dev:*, build:*, test:*)
│
├── backend/
│   ├── src/
│   │   ├── config/           # DB, Redis, BullMQ connection, CORS, Socket.IO, Cloudinary, Razorpay, Logger
│   │   ├── controllers/      # auth, auditorium, booking, payment, notification controllers
│   │   ├── middlewares/      # protect/authorizeRole, csrfProtection, rateLimiter (Lua), idempotency, upload, validate, errorHandler
│   │   ├── models/           # User, Auditorium, Booking, Payment, Notification
│   │   ├── queue/            # emailQueue, bookingExpiryQueue, pdfQueue
│   │   ├── routes/           # authRoutes, auditoriumRoutes, bookingRoutes, paymentRoutes, notificationRoutes
│   │   ├── service/          # email.js (Brevo/SMTP), notificationService.js
│   │   ├── utils/            # cache.js, lock.js, jwt.js, receiptGenerator.js, cloudinaryHelper.js, EmailOptions.js
│   │   ├── validators/       # Zod validation schemas per module
│   │   ├── worker/           # emailWorker, bookingExpiryWorker, pdfWorker
│   │   ├── app.js            # Express middleware pipeline & route mounting
│   │   ├── server.js         # API HTTP + Socket.IO entry point with graceful shutdown
│   │   └── worker.js         # BullMQ worker entry point + health probe (:10000)
│   ├── tests/                # 25 Jest suites (227 tests): unit, integration, concurrency & security
│   ├── Dockerfile            # node:24-alpine non-root image
│   ├── docker-compose.yml    # Dual-service local stack (api + worker)
│   ├── eslint.config.js      # ESLint 10 flat config (CommonJS / Node / Jest)
│   └── .env.example          # Environment variable template
│
└── frontend/
    ├── public/               # favicon.svg, theme-init.js, _headers (CSP/HSTS), _redirects (SPA fallback)
    ├── src/
    │   ├── api/              # client.js (Axios + single-flight refresh), endpoints.js
    │   ├── components/       # layout/, bookings/, ui/, venues/ (incl. FeaturedAuditoriumsSlider, AvailabilityCalendar)
    │   ├── context/          # AuthContext, NotificationContext (lazy Socket.IO), ThemeContext, ToastContext
    │   ├── pages/            # public/, auth/, student/, admin/, shared/
    │   ├── test/             # 6 Vitest files (28 tests)
    │   ├── utils/            # constants.js, formatters.js, amenityIcons.js, loadRazorpay.js
    │   ├── App.jsx           # Route definitions & React.lazy() code splitting
    │   ├── index.css         # Tailwind v4 + CSS design tokens (light & dark themes)
    │   └── main.jsx          # React entry point
    ├── eslint.config.js      # ESLint 9 flat config (React + Hooks)
    ├── vite.config.js        # Dev proxy (/api, /socket.io), manualChunks, Vitest config
    └── .env.example          # Frontend environment template
```

---

## Prerequisites

- **Node.js** `24.x` (matches `.github/workflows/ci.yml` and `backend/Dockerfile`)
- **npm** `>= 9`
- **MongoDB** `7.x` (local instance or Atlas; replica set recommended for multi-document transactions)
- **Redis** `7.x` (local or hosted Redis URI)
- **Docker** (optional, for containerized API + Worker runs)

---

## Installation & Environment Setup

```bash
git clone https://github.com/buildwithrishabh/AuditoReserve.git
cd "Auditorium Booking System"

# Install backend & frontend dependencies
cd backend && npm ci
cd ../frontend && npm ci
cd ..
```

### Backend (`backend/.env`)

Copy `backend/.env.example` to `backend/.env` and fill in values:

| Variable | Required | Purpose | Example Placeholder |
| :--- | :--- | :--- | :--- |
| `PORT` | No | API server port (default `5000`; worker health probe defaults to `10000`) | `5000` |
| `NODE_ENV` | Yes | Runtime mode (`development`, `production`, `test`) | `development` |
| `FRONTEND_URL` | Yes | Comma-separated allowed CORS / Socket.IO origins | `http://localhost:5173` |
| `UNIVERSITY_DOMAIN` | No | Restricts student sign-ups to this email domain | `tmu.ac.in` |
| `MONGODB_URI` | Yes | MongoDB connection URI | `mongodb://127.0.0.1:27017/auditoreserve` |
| `REDIS_URL` | Yes* | Redis connection URI (*or set `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD`) | `redis://127.0.0.1:6379` |
| `JWT_ACCESS_SECRET` | Yes | Signs 15-minute access JWTs | `<random-secret>` |
| `JWT_REFRESH_SECRET` | Yes | Signs 7-day refresh JWTs | `<random-secret>` |
| `BREVO_API_KEY` | No | Brevo HTTP API key for transactional emails | `<brevo-api-key>` |
| `FROM_EMAIL` | No | Sender email address | `notifications@example.com` |
| `FROM_NAME` | No | Sender display name | `AuditoReserve` |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_SECURE` / `SMTP_USER` / `SMTP_PASS` | No | Optional SMTP fallback configuration | `smtp-relay.brevo.com` / `587` |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | Yes (media) | Venue image uploads & PDF receipt hosting | `<cloudinary-value>` |
| `RAZORPAY_KEY_ID` / `RAZORPAY_SECRET_KEY` | Yes (payments) | Razorpay order creation & HMAC-SHA256 verification | `rzp_test_...` |
| `SENTRY_DSN` | No | Optional Sentry DSN for API + Worker (disabled when empty) | `<sentry-dsn>` |
| `METRICS_TOKEN` | No | Bearer token protecting `GET /metrics` (`503` when empty) | `<random-secret>` |
| `GRAFANA_ADMIN_USER` / `GRAFANA_ADMIN_PASSWORD` | No | Local Grafana credentials for `docker-compose.yml` (defaults to `admin`/`admin`) | `admin` |

### Frontend (`frontend/.env`)

Copy `frontend/.env.example` to `frontend/.env`:

| Variable | Required | Purpose | Example Placeholder |
| :--- | :--- | :--- | :--- |
| `VITE_API_URL` | No | API base URL (defaults to `/api` for Vite dev proxy) | `http://localhost:5000/api` |
| `VITE_SOCKET_URL` | No | Socket.IO server origin (defaults to `window.location.origin`) | `http://localhost:5000` |
| `VITE_UNIVERSITY_DOMAIN` | No | Display hint on registration form | `tmu.ac.in` |
| `VITE_SENTRY_DSN` | No | Optional Sentry DSN (active in production builds only) | `<sentry-dsn>` |

---

## Running the Project

### Local Development (3 terminals from repo root)

```bash
# Terminal 1 — Express API + Socket.IO (:5000)
npm run dev:backend

# Terminal 2 — BullMQ Background Worker (health probe :10000)
npm run dev:worker

# Terminal 3 — Vite Frontend SPA (:5173, proxies /api and /socket.io)
npm run dev:frontend
```

### Frontend Production Build & Preview

```bash
npm run build:frontend
npm run preview:frontend
```

### Docker Compose (API + Worker + Prometheus + Grafana)

1. Set `METRICS_TOKEN=<random-secret>` in `backend/.env`.
2. Create `backend/monitoring/metrics_token` containing the exact same single-line token (gitignored).
3. Start the stack:

```bash
cd backend
docker compose up -d --build
docker compose ps
docker compose logs -f api worker
docker compose down
```

- API readiness: `http://127.0.0.1:5000/api/ready`
- Worker readiness: `http://127.0.0.1:10000/ready`
- Prometheus targets: `http://127.0.0.1:9090/targets`
- Grafana dashboards: `http://127.0.0.1:3001` (defaults to `admin` / `admin` locally)

---

## API Reference

All routes are mounted under `/api` in `backend/src/app.js`. Cookie-authenticated mutating requests require `X-Requested-With` (or `Authorization`) and a trusted `Origin`/`Referer` (`csrfMiddleware.js`).

| Method | Path | Description | Auth |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Server liveness check | Public |
| `GET` | `/api/ready` | Readiness check (MongoDB + Redis `PING`) | Public |
| `GET` | `/metrics` | Prometheus scrape endpoint (`prom-client`) | Bearer `METRICS_TOKEN` |
| `POST` | `/api/auth/register` | Register student account (domain check + verification email) | Public (rate-limited) |
| `GET` | `/api/auth/verify-email` | Verify account using `?token=` | Public |
| `POST` | `/api/auth/resend-verification` | Resend verification email | Public (rate-limited) |
| `POST` | `/api/auth/login` | Sign in, set `httpOnly` access/refresh cookies | Public (rate-limited) |
| `POST` | `/api/auth/refresh` | Rotate refresh & access tokens | Refresh cookie |
| `POST` | `/api/auth/logout` | Clear cookies & revoke refresh token in DB | Optional cookie |
| `POST` | `/api/auth/forget-password` | Queue password reset email (10m token) | Public (rate-limited) |
| `POST` | `/api/auth/reset-password/:token` | Reset password and clear refresh token | Public (rate-limited) |
| `GET` | `/api/auth/me` | Fetch current authenticated user | `protect` |
| `GET` | `/api/auditoriums/viewAllAuditoriums` | List all auditoriums (Redis cached 5m) | Public |
| `GET` | `/api/auditoriums/viewAuditorium/:id` | Get single auditorium (Redis cached 5m) | Public |
| `POST` | `/api/auditoriums/createAuditorium` | Create venue (`multipart/form-data`, max 5 images) | `admin` + verified |
| `PUT` | `/api/auditoriums/updateAuditorium/:id` | Update venue & replace Cloudinary images | `admin` + verified |
| `DELETE` | `/api/auditoriums/deleteAuditorium/:id` | Delete venue (blocked if active bookings exist) | `admin` + verified |
| `GET` | `/api/bookings/calendar` | Monthly availability slots (`?auditoriumId&month=YYYY-MM`) | Public |
| `POST` | `/api/bookings/createBooking` | Submit pending request (max 3 pending, lock-guarded) | `student` + verified |
| `GET` | `/api/bookings/my-bookings` | Paginated bookings for signed-in student | `student` + verified |
| `PUT` | `/api/bookings/cancel/:id` | Cancel own eligible booking | `student` + verified |
| `GET` | `/api/bookings/all` | Paginated list of all bookings | `admin` + verified |
| `PUT` | `/api/bookings/status/:id` | Approve (12h hold + order) or decline request | `admin` + verified |
| `POST` | `/api/payments/create-order/:bookingId` | Create/fetch Razorpay order (idempotent) | `student` + verified |
| `POST` | `/api/payments/verify` | Verify HMAC-SHA256 signature & confirm (`idempotency-key` required) | `student` + verified |
| `GET` | `/api/payments/:bookingId/receipt` | Receipt data (`?format=json`) | `protect` + verified |
| `GET` | `/api/payments/:bookingId/receipt/download` | Download PDF receipt | `protect` + verified |
| `GET` | `/api/notifications` | Paginated notification inbox | `protect` |
| `GET` | `/api/notifications/unread-count` | Unread notification counter | `protect` |
| `PATCH` | `/api/notifications/read-all` | Mark all notifications read | `protect` |
| `PATCH` | `/api/notifications/:id` | Mark one notification read | `protect` |
| `DELETE` | `/api/notifications/:id` | Delete notification | `protect` |

---

## Testing & Linting

```bash
# Backend — Jest (25 suites, 227 tests) + ESLint
cd backend
npm test
npm run test:coverage
npm run lint

# Frontend — Vitest (6 files, 28 tests) + ESLint
cd ../frontend
npm test
npm run lint
```

- **Backend tests** use `backend/tests/setupEnv.js` and `backend/tests/setup.js` (mocks Redis with `ioredis-mock`, queues, Razorpay, Cloudinary, and ESM `cookie`, and passes `runtimeAdapters: { os: require("os") }` for Mongoose 9 / MongoDB driver v7 compatibility under Jest).
- **Frontend tests** cover formatters/overlap math, `CustomDropdown`, `VenueDiscoveryPanel`, `RegisterPage`, `ProfilePage`, API security defaults, `VenueImage` loading priority, path encoding, `LoginPage` open-redirect guard, and `HomePage` hero regressions.

---

## Deployment & CI/CD

### GitHub Actions
- **CI ([`.github/workflows/ci.yml`](./.github/workflows/ci.yml))** runs on pushes and PRs to `main`:
  - `frontend`: Node 24 → `npm ci` → `npm run lint` → `npm test` → `npm run build` → `npm audit --omit=dev --audit-level=high`.
  - `backend`: Node 24 + `mongo:7` & `redis:7` service containers → `npm ci` → `npm run lint` → `npm test`.
  - `docker-build` (depends on `backend`): verifies `backend/Dockerfile` builds cleanly with Buildx layer caching (`push: false`).
- **CD ([`.github/workflows/cd.yml`](./.github/workflows/cd.yml))** runs only when `CI` succeeds on a `push` to `main`:
  - Triggers **Render API** deploy (`RENDER_DEPLOY_HOOK_URL`).
  - Triggers **Render Worker** deploy (`RENDER_WORKER_DEPLOY_HOOK_URL`).
  - Smoke-checks `BACKEND_HEALTH_URL` (up to 12 attempts × 10s).

### Hosting Layout
- **Frontend:** Static SPA host supporting `_headers` (HSTS, CSP, `X-Frame-Options: DENY`, immutable `/assets/*` cache) and `_redirects` (`/* /index.html 200`), e.g. Cloudflare Pages.
- **Backend API & Worker:** Two separate Dockerized services on Render (`npm start` for API on `PORT`, `npm run start:worker` for Worker on port `10000`).

---

## Future Improvements

Suggested based on gaps observed in the repository:
- **Split unit vs. integration Jest configs:** `backend/tests/setup.js` currently connects to MongoDB even for pure unit tests like `errorMiddleware.test.js`.
- **Add backend dependency/image security scan in CI:** `frontend` runs `npm audit --omit=dev --audit-level=high`, while `backend` and `docker-build` do not yet run vulnerability scans.
- **Avoid echoing `accessToken` in JSON** where same-origin cookies suffice (`backend/src/controllers/authController.js`).
- **Add Razorpay webhook endpoint** for payment confirmation if a user closes the browser before `/api/payments/verify` runs.

---

## License & Author

Licensed under the **ISC** license (as declared in root `package.json`).

**Rishabh Kumar** — [@buildwithrishabh](https://github.com/buildwithrishabh)
