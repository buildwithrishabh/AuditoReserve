# AuditoReserve — System Architecture

> Evidence-based architectural documentation derived directly from the repository source code, manifests, Dockerfiles, tests, and GitHub Actions workflows. For setup, scripts, and endpoint summaries, see [README.md](./README.md).

---

## Table of Contents

1. [Purpose and Scope](#1-purpose-and-scope)
2. [System Context](#2-system-context)
3. [High-Level Architecture](#3-high-level-architecture)
4. [Component Responsibilities](#4-component-responsibilities)
5. [Request Lifecycle](#5-request-lifecycle)
6. [Data Flow](#6-data-flow)
7. [Authentication and Authorization Flow](#7-authentication-and-authorization-flow)
8. [Background Processing](#8-background-processing)
9. [Data Model](#9-data-model)
10. [External Integrations](#10-external-integrations)
11. [Configuration and Environments](#11-configuration-and-environments)
12. [Deployment and Infrastructure](#12-deployment-and-infrastructure)
13. [Cross-Cutting Concerns](#13-cross-cutting-concerns)
14. [Testing Strategy](#14-testing-strategy)
15. [Key Architectural Decisions](#15-key-architectural-decisions)
16. [Known Limitations and Technical Debt](#16-known-limitations-and-technical-debt)

---

## 1. Purpose and Scope

This document describes how AuditoReserve is structured, how requests and background jobs move through the system, how data is modeled and locked, and how the application is tested and deployed. Every diagram, entity, route, queue, and middleware referenced here maps directly to files inside this repository.

---

## 2. System Context

Students browse halls, check availability, submit booking requests, pay via Razorpay, and receive PDF receipts. Administrators manage auditorium inventory and approve or decline requests. External services handle payment processing, media/PDF storage, and transactional email.

```mermaid
flowchart TB
    Student["Student User"]
    Admin["Administrator User"]
    System["AuditoReserve Platform (React SPA + Express API + BullMQ Worker)"]
    Razorpay["Razorpay Payment Gateway"]
    Cloudinary["Cloudinary Media & PDF CDN"]
    Email["Brevo HTTP API / SMTP"]

    Student -->|"Browse, request, pay, download receipt (HTTPS / WSS)"| System
    Admin -->|"Manage venues & review bookings (HTTPS / WSS)"| System
    System -->|"Create orders & verify signatures (HTTPS)"| Razorpay
    System -->|"Upload venue images & stream PDF receipts (HTTPS)"| Cloudinary
    System -->|"Send verification, reset, and status emails (HTTPS / SMTP)"| Email
```

---

## 3. High-Level Architecture

AuditoReserve uses a **layered monorepo with a decoupled two-process backend**:

1. **Client SPA (`frontend/`)** — React 18 + Vite 6 single-page app using Axios (`withCredentials: true`), Tailwind CSS v4 tokens, route-level `React.lazy()` code splitting, and on-demand Socket.IO connections.
2. **Stateless API & Real-Time Gateway (`backend/src/server.js`)** — Express 4 REST API + Socket.IO 4 server sharing a single HTTP server (`http.createServer(app)`). Uses `@socket.io/redis-adapter` (Pub/Sub) so notifications route to the correct client across instances.
3. **Background Worker (`backend/src/worker.js`)** — Standalone Node.js process consuming three BullMQ queues plus a lightweight HTTP health probe on `PORT || 10000` (for Render health checks).
4. **Shared Data & Coordination Tier** — MongoDB (persistent domain data via Mongoose) and Redis (cache-aside, distributed locks, sliding-window rate limiting, idempotency records, BullMQ queues, and Socket.IO Pub/Sub).

```mermaid
flowchart TB
    subgraph Client ["Frontend (frontend/)"]
        SPA["React 18 SPA"]
        WSClient["Socket.IO Client (lazy import on auth)"]
    end

    subgraph API ["API Process (backend/src/server.js)"]
        MW["Helmet / CORS / JSON / CookieParser / CSRF / Morgan"]
        Routes["Express Routers (/api/*)"]
        Ctrl["Controllers + Zod Validators"]
        IO["Socket.IO Server (Redis Adapter)"]
    end

    subgraph Redis ["Redis 7"]
        Cache["Catalog Cache (auditoriums:*)"]
        Locks["Distributed Locks (SET NX PX + Lua)"]
        RL["Sliding-Window Rate Limiters (Lua)"]
        Idem["Idempotency Keys (idem:*)"]
        Queues["BullMQ Queues"]
        PubSub["Pub/Sub Channels"]
    end

    subgraph Worker ["Worker Process (backend/src/worker.js)"]
        EmailW["emailWorker"]
        ExpiryW["bookingExpiryWorker"]
        PdfW["pdfWorker (concurrency: 2)"]
        Probe["HTTP Health Probe (:10000)"]
    end

    Mongo[("MongoDB")]

    SPA -->|"HTTPS"| MW --> Routes --> Ctrl
    WSClient <-->|"WSS"| IO
    IO <--> PubSub
    Ctrl <--> Cache
    Ctrl <--> Locks
    Ctrl <--> RL
    Ctrl <--> Idem
    Ctrl --> Queues
    Ctrl <--> Mongo
    Queues --> EmailW & ExpiryW & PdfW
    ExpiryW <--> Locks
    ExpiryW <--> Mongo
    PdfW <--> Mongo
```

---

## 4. Component Responsibilities

| Component | Key Files | Responsibility |
| :--- | :--- | :--- |
| **API Bootstrap** | `backend/src/app.js`, `backend/src/server.js` | Wires Helmet, strict CORS, JSON parsing (capturing `req.rawBody`), cookies, CSRF guard, Morgan, routes, error handlers, Socket.IO, and graceful shutdown (`SIGTERM`/`SIGINT`). |
| **Worker Bootstrap** | `backend/src/worker.js` | Connects MongoDB, starts all 3 BullMQ workers, exposes a `200 OK` HTTP probe on `PORT || 10000`, and drains workers/connections on shutdown. |
| **Security & Middleware** | `backend/src/middlewares/` | `authMiddleware.js` (`protect`, `authorizeRole`, `isverified`), `csrfMiddleware.js`, `rateLimiter.js` (Lua sliding window), `idempotencyMiddleware.js`, `uploadMiddleware.js`, `validateMiddleware.js` (Zod), `errorMiddleware.js`. |
| **Controllers** | `backend/src/controllers/` | `authController.js`, `auditoriumController.js`, `bookingController.js`, `paymentController.js`, `notificationController.js`. |
| **Services** | `backend/src/service/` | `email.js` (Brevo HTTP API / Nodemailer SMTP), `notificationService.js` (persists `Notification` + emits real-time Socket.IO event). |
| **Coordination Utils** | `backend/src/utils/` | `lock.js` (atomic `SET NX PX` + Lua owner-checked release), `cache.js` (`getOrSetCache`, `del`, `delPattern`), `jwt.js`, `receiptGenerator.js` (PDFKit), `cloudinaryHelper.js`, `EmailOptions.js`. |
| **Frontend API Layer** | `frontend/src/api/client.js`, `endpoints.js` | Shared Axios instance (`timeout: 15000`, `withCredentials: true`, `X-Requested-With`), in-memory access token mirror, single-flight 401 refresh interceptor, `encodeURIComponent` on path IDs. |
| **Frontend State** | `frontend/src/context/` | `AuthContext.jsx`, `NotificationContext.jsx` (dynamic `socket.io-client` import + `auth` callback), `ThemeContext.jsx`, `ToastContext.jsx`. |
| **Frontend UI** | `frontend/src/pages/`, `frontend/src/components/` | Route-split public, auth, student, admin, and shared views; `FeaturedAuditoriumsSlider.jsx`, `AvailabilityCalendar.jsx`, `ReceiptModal.jsx`, `RouteErrorBoundary.jsx`. |

---

## 5. Request Lifecycle

Every HTTP request enters `backend/src/app.js`, passes through global security middleware, enters the route-specific chain (rate limiter, JWT auth, role/verified guards, idempotency, upload, Zod validation), executes the controller, and returns structured JSON or delegates to `errorHandler`.

```mermaid
sequenceDiagram
    participant C as Browser (Axios)
    participant A as Express App
    participant M as Middlewares
    participant R as Redis
    participant D as MongoDB

    C->>A: HTTP Request (/api/*) + Cookies + X-Requested-With
    A->>M: Helmet -> CORS -> JSON -> CookieParser -> CSRF
    M->>R: Sliding-window Lua rate limit check
    M->>M: protect() verifies JWT + authorizes role
    M->>R: Idempotency check (payment routes)
    M->>M: Zod validate(schema)
    M->>D: Controller queries/transactions
    D-->>M: Result
    M-->>C: JSON Response (or errorHandler 400/401/403/404/409/500)
```

---

## 6. Data Flow

Reads for auditorium listings/details follow a **cache-aside pattern** (`auditoriums:all` and `auditorium:<id>` with 300s TTL in Redis). Mutations invalidate those keys via `del()`. Notifications write to MongoDB and emit immediately through Socket.IO Redis Pub/Sub.

```mermaid
flowchart LR
    Request["Client Request"] --> ReadOrWrite{"Read or Mutation?"}
    ReadOrWrite -->|"GET auditoriums"| CacheCheck{"Redis Hit?"}
    CacheCheck -->|"Yes"| Return["Return Cached JSON"]
    CacheCheck -->|"No"| MongoRead["MongoDB Query"] --> SetCache["Redis SET EX 300"] --> Return
    ReadOrWrite -->|"POST/PUT/DELETE auditorium"| LockWrite["MongoDB Write"] --> Invalidate["Redis DEL auditoriums:*"]
    ReadOrWrite -->|"Payment Verified"| PdfJob["Enqueue pdf-generation-queue"] --> PdfStream["PDFKit -> Cloudinary Stream"] --> SaveUrl["Save receiptPdfUrl on Payment"]
```

---

## 7. Authentication and Authorization Flow

Authentication uses **dual-compatible JWTs**: short-lived `accessToken` (`15m`) and rotating `refreshToken` (`7d`). Both are issued as `httpOnly` cookies (`secure: true, sameSite: "none"` in production; `sameSite: "lax"` in development). The frontend also mirrors `accessToken` in memory (never `localStorage`) for `Authorization: Bearer` headers and Socket.IO handshakes.

```mermaid
sequenceDiagram
    participant B as Browser (AuthContext + Axios)
    participant A as Express API (/api/auth)
    participant D as MongoDB (User)

    B->>A: POST /api/auth/login { email, password }
    A->>D: Verify bcrypt hash, isVerified, store SHA-256(refreshToken)
    A-->>B: Set-Cookie accessToken (15m) & refreshToken (7d) + JSON { accessToken, user }
    B->>A: API Request (cookie + Bearer)
    A-->>B: 401 (expired accessToken)
    Note over B: Single-flight refreshPromise prevents stampedes
    B->>A: POST /api/auth/refresh (refreshToken cookie + X-Requested-With)
    A->>D: Compare SHA-256(refreshToken), rotate stored hash
    A-->>B: Set-Cookie rotated tokens + JSON { accessToken, user }
    B->>A: Retry original request
    A-->>B: 200 OK
```

- **Authorization guards:** `protect` verifies the JWT and attaches `req.user` (without `password`); `isverified` enforces email verification (`403`); `authorizeRole("admin" | "student")` enforces RBAC (`403`).
- **CSRF defense (`backend/src/middlewares/csrfMiddleware.js`):** On mutating requests carrying auth cookies, validates `Origin`/`Referer` against `backend/src/config/cors.js` and requires `X-Requested-With` or `Authorization`.
- **Socket.IO auth (`backend/src/config/socket.js`):** Reads `cookies.accessToken`, then `handshake.auth.token`, then `Authorization`, verifies `JWT_ACCESS_SECRET`, and joins room `user:${socket.userId}`.
- **Error mapping (`backend/src/middlewares/errorMiddleware.js`):** Handles `ZodError` (`400`), `CastError` (`400`), `ValidationError` (`400`), `E11000` (`409`), `JsonWebTokenError` / `TokenExpiredError` (`401`), and Multer limits (`400`).

---

## 8. Background Processing

All asynchronous and delayed workloads run in `backend/src/worker.js` using BullMQ queues configured over `backend/src/config/queueConnection.js`.

| Queue Name | Worker File | Concurrency | Retries / Backoff | Job Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `email-queue` | `src/worker/emailWorker.js` | default (`1`) | 5 attempts, exponential `10000ms` | Dispatches verification, password reset, booking update, and payment request emails via `src/service/email.js`. |
| `booking-expiry` | `src/worker/bookingExpiryWorker.js` | default (`1`) | 3 attempts, exponential `5000ms` | Acquires `lock:booking:<id>` (15s TTL), cancels unreviewed `pending` or unpaid `approved` bookings, marks `Payment` as `expired`, notifies & emails user. |
| `pdf-generation-queue` | `src/worker/pdfWorker.js` | `2` | 3 attempts, exponential `5000ms` | Renders PDFKit invoice directly into a Cloudinary upload stream (`receipt_${payment.receipt}`) and saves `receiptPdfUrl` on `Payment`. |

```mermaid
flowchart LR
    API["API Controllers"] -->|"email-queue"| EQ["emailWorker (5 retries)"] --> SMTP["Brevo / SMTP"]
    API -->|"booking-expiry (delayed)"| BX["bookingExpiryWorker (3 retries)"]
    BX --> Lock["Redis Lock: lock:booking:id"]
    Lock --> UpdateDB["Cancel Booking / Expire Payment"]
    UpdateDB --> Notify["Notification + email-queue"]
    API -->|"pdf-generation-queue"| PW["pdfWorker (concurrency: 2, 3 retries)"] --> Stream["PDFKit -> Cloudinary"] --> Save["Payment.receiptPdfUrl"]
```

---

## 9. Data Model

Derived directly from `backend/src/models/*.js`:

```mermaid
erDiagram
    USER ||--o{ BOOKING : submits
    AUDITORIUM ||--o{ BOOKING : hosts
    USER ||--o{ PAYMENT : pays
    BOOKING ||--o| PAYMENT : has
    USER ||--o{ NOTIFICATION : receives
    BOOKING ||--o{ NOTIFICATION : references
    PAYMENT ||--o{ NOTIFICATION : references

    USER {
        ObjectId _id PK
        string name
        string email UK
        string password
        string role "student | admin"
        string refreshToken
        boolean isVerified
        string verificationToken
        date verificationTokenExpires
        string resetPasswordToken
        date resetPasswordExpires
        date createdAt
    }

    AUDITORIUM {
        ObjectId _id PK
        string name
        number capacity
        string[] amenities
        string[] images
        number basePrice
        string description "max 500 chars"
        date createdAt
        date updatedAt
    }

    BOOKING {
        ObjectId _id PK
        ObjectId user FK
        ObjectId auditorium FK
        date bookingDate
        string startTime
        string endTime
        string purpose
        string status "pending | approved | confirmed | cancelled"
        number totalPrice "min 0"
        ObjectId paymentId FK
        date approvedAt
        date paymentDeadline
        date createdAt
        date updatedAt
    }

    PAYMENT {
        ObjectId _id PK
        ObjectId user FK
        ObjectId booking FK
        number amount
        string currency "default INR"
        string gateway "default razorpay"
        string gatewayOrderId UK
        string gatewayPaymentId UK
        string gatewaySignature
        string status "created | paid | failed | expired | refunded"
        string receipt UK
        date expiresAt
        date paidAt
        string failureReason
        string receiptPdfUrl
        date createdAt
        date updatedAt
    }

    NOTIFICATION {
        ObjectId _id PK
        ObjectId recipient FK
        string type "BOOKING_* | PAYMENT_* | SYSTEM"
        string title
        string message
        boolean isRead
        ObjectId data_bookingId FK
        ObjectId data_paymentId FK
        date createdAt
    }
```

### Notable Indexes
- **User:** unique `email`; sparse indexes on `refreshToken`, `verificationToken`, `resetPasswordToken`.
- **Booking:** compound `{ auditorium: 1, status: 1, bookingDate: 1, startTime: 1, endTime: 1 }`, `{ user: 1, createdAt: -1 }`, `{ createdAt: -1 }`, `{ status: 1, paymentDeadline: 1 }`.
- **Payment:** unique `gatewayOrderId`, unique sparse `gatewayPaymentId`, unique `receipt`; indexes on `{ booking: 1 }`, `{ user: 1, createdAt: -1 }`, `{ status: 1, expiresAt: 1 }`.
- **Notification:** `{ recipient: 1, createdAt: -1 }`, `{ recipient: 1, isRead: 1 }`.

---

## 10. External Integrations

| Service | Purpose | Client / Config Files | Failure Handling |
| :--- | :--- | :--- | :--- |
| **Razorpay** | Order creation & payment verification | `backend/src/config/razorPay.js`, `frontend/src/utils/loadRazorpay.js` | Mandatory `idempotency-key` on verify; `crypto.timingSafeEqual` signature check; script load failure resets cached promise. |
| **Cloudinary** | Venue image storage & PDF receipt CDN | `backend/src/config/cloudinary.js`, `backend/src/utils/cloudinaryHelper.js`, `uploadMiddleware.js` | Cleanup on venue replacement/delete; PDF uploads stream directly from PDFKit with BullMQ retry (`3` attempts). |
| **Brevo / SMTP** | Transactional emails | `backend/src/service/email.js`, `backend/src/worker/emailWorker.js` | Dispatched asynchronously via `email-queue` with `5` exponential retries (`10000ms` base delay). |

---

## 11. Configuration and Environments

- **Backend:** Loaded via `dotenv.config()` in `backend/src/app.js`, `server.js`, and `worker.js`. Redis initializes from `REDIS_URL` or falls back to `REDIS_HOST`/`REDIS_PORT`/`REDIS_PASSWORD` (`backend/src/config/redis.js`). Cookies switch `secure` and `sameSite` (`none` vs `lax`) based on `NODE_ENV === "production"`.
- **Frontend:** Build-time Vite variables (`VITE_API_URL`, `VITE_SOCKET_URL`, `VITE_UNIVERSITY_DOMAIN`) read in `frontend/src/utils/constants.js`. `API_BASE_URL` defaults to `/api` (matching Vite's dev proxy), and `SOCKET_URL` defaults to `window.location.origin`.

---

## 12. Deployment and Infrastructure

```mermaid
flowchart TB
    GH["GitHub (main)"] --> CI["GitHub Actions: CI (.github/workflows/ci.yml)"]
    CI -->|"frontend: lint, test, build, audit"| FE_OK["Pass"]
    CI -->|"backend: lint, jest + mongo:7 + redis:7"| BE_OK["Pass"]
    BE_OK -->|"docker-build: backend/Dockerfile"| DK_OK["Pass"]
    FE_OK & DK_OK --> CD["GitHub Actions: CD (.github/workflows/cd.yml)"]
    CD -->|"POST RENDER_DEPLOY_HOOK_URL"| RAPI["Render: API (node:24-alpine)"]
    CD -->|"POST RENDER_WORKER_DEPLOY_HOOK_URL"| RWRK["Render: Worker (npm run start:worker)"]
    CD -->|"GET BACKEND_HEALTH_URL (12 x 10s)"| RAPI
```

- **Docker image (`backend/Dockerfile`):** `node:24-alpine`, installs `curl`, runs `npm ci --omit=dev`, creates `logs/`, drops privileges to `USER node`, exposes port `5000`, defaults to `CMD ["npm", "start"]`.
- **Docker Compose (`backend/docker-compose.yml`):** Defines `api` (`5000:5000`), `worker` (`npm run start:worker`), `prometheus` (`prom/prometheus:v3.17.0`, `:9090`), and `grafana` (`grafana/grafana:13.4.1`, `:3001`), each with `healthcheck:`, `mem_limit: 512m`, `cpus: 1.0`, and `condition: service_healthy` dependencies. Dashboards are mounted outside `/etc/grafana/provisioning:ro` at `/var/lib/grafana/dashboards:ro`.
- **Docker build hygiene (`backend/.dockerignore`):** Excludes `node_modules`, `logs`, `.env*`, `.git`, `README.md`, `tests`, `coverage`, `monitoring`, and `eslint.config.js` so local secrets such as `monitoring/metrics_token` are never copied into image layers.
- **Frontend static hosting:** Includes `frontend/public/_headers` (HSTS, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, CSP with restricted `connect-src`, immutable `/assets/*` caching) and `frontend/public/_redirects` (SPA fallback to `/index.html`).

---

## 13. Cross-Cutting Concerns

- **Logging & Correlation IDs:** `requestIdMiddleware.js` assigns `req.id` (echoed in `X-Request-Id`). Winston (`backend/src/config/logger.js`) defaults to level `http` in production so Morgan HTTP access logs are emitted as structured JSON.
- **Error Tracking (Sentry):** `@sentry/node` (`backend/src/config/sentry.js`) initializes before Express in `server.js`, at startup in `worker.js`, and captures failed jobs in all 3 BullMQ workers plus `5xx` errors in `errorMiddleware.js`. `@sentry/react` initializes in `frontend/src/main.jsx` (production only). Both strip `authorization`/`cookie` headers.
- **Metrics & Dashboards:** `prom-client` (`backend/src/config/metrics.js`) exposes `GET /metrics` (protected by Bearer `METRICS_TOKEN` via `crypto.timingSafeEqual`) with `http_request_duration_seconds`, `bookings_total`, `payments_total`, `cache_requests_total`, `redis_lock_failures_total`, `socketio_connected_clients`, and default `auditoreserve_*` Node metrics. Prometheus scrapes every `15s`; Grafana auto-provisions the 7-panel `AuditoReserve — API & Operations` dashboard. See [DevOps.md](./DevOps.md) for the full operational runbook.
- **Readiness Probes:** `GET /api/ready` and Worker `GET :10000/ready` verify MongoDB (`readyState === 1`) and Redis (`PING`).
- **Rate limiting:** Atomic Redis sliding-window Lua script (`backend/src/middlewares/rateLimiter.js`), failing open if Redis throws so outages do not completely block traffic.
- **Validation:** Zod schemas (`backend/src/validators/`) enforced via `validateMiddleware.js`.
- **Distributed locking:** Single-instance Redis `SET key uuid NX PX ttl` + atomic owner-verified Lua `DEL` (`backend/src/utils/lock.js`).
- **Frontend resilience:** `RouteErrorBoundary.jsx` handles stale lazy-route chunks post-deploy with a cooldown-guarded auto-reload.
- **Frontend bundle optimization:** `vite.config.js` splits `react-vendor` (including `react/jsx-runtime`), `utils`, `socket`, and `motion`; `socket.io-client` is dynamically imported only after login, keeping initial `/` JS around `105 kB` gzip.

---

## 14. Testing Strategy

| Suite | Tooling | Scope | Location |
| :--- | :--- | :--- | :--- |
| **Backend Unit** | Jest `^30.5.2` | Middlewares (`auth`, `corsAndCsrf`, `error`, `idempotency`, `rateLimiter`, `validate`), utils (`cache`, `cloudinaryHelper`, `emailOptions`, `jwt`, `lock`, `receiptGenerator`), validators, Socket.IO config, workers. | `backend/tests/unit/` |
| **Backend Integration** | Jest + Supertest + MongoDB + `ioredis-mock` | End-to-end API flows for auth, auditoriums, bookings, payments, notifications, and concurrency/security. | `backend/tests/integration/` |
| **Frontend Component & Regression** | Vitest `^2.1.8` + Testing Library | `formatters`, `CustomDropdown`, `VenueDiscoveryPanel`, `RegisterPage`, `ProfilePage`, `VenueImage`, API client defaults, path encoding, `LoginPage` open-redirect guard, `HomePage` hero. | `frontend/src/test/` |

- **Current suite counts:** 25 backend Jest suites (227 tests) + 6 frontend Vitest files (28 tests) = **255 tests**.
- **Jest + MongoDB driver note:** `backend/tests/setup.js` passes `runtimeAdapters: { os: require("os") }` to `mongoose.connect()` to work around Jest's CommonJS dynamic-import restriction in MongoDB driver `v7.6+`.

---

## 15. Key Architectural Decisions

- **Separate API and Worker processes** — *Evidence:* `backend/src/server.js`, `backend/src/worker.js`, `backend/docker-compose.yml`. *Consequence:* PDF generation, email delivery, and expiry checks do not block HTTP/WebSocket traffic, at the cost of running and deploying two services.
- **Redis Pub/Sub adapter for Socket.IO** — *Evidence:* `backend/src/config/socket.js` (`@socket.io/redis-adapter`). *Consequence:* Real-time notifications work across multiple API instances, adding a Redis dependency for WebSocket startup.
- **Direct PDF streaming to Cloudinary** — *Evidence:* `backend/src/worker/pdfWorker.js`, `backend/src/utils/cloudinaryHelper.js`. *Consequence:* Avoids local disk usage on ephemeral containers while relying on Cloudinary availability and BullMQ retries.
- **Dual cookie + in-memory Bearer auth** — *Evidence:* `backend/src/controllers/authController.js`, `backend/src/middlewares/authMiddleware.js`, `frontend/src/api/client.js`. *Consequence:* Supports cross-origin deployments where third-party cookies may be restricted, while keeping tokens out of `localStorage`; however, echoing `accessToken` in JSON weakens pure `httpOnly` XSS isolation.
- **Dynamic `socket.io-client` loading & isolated Vite chunks** — *Evidence:* `frontend/src/context/NotificationContext.jsx`, `frontend/vite.config.js`. *Consequence:* Anonymous landing-page visitors do not download WebSocket or `framer-motion` bundles.

---

## 16. Known Limitations and Technical Debt

- **Single-instance Redis locking:** `backend/src/utils/lock.js` operates against one Redis client (`redisClient`), not a multi-node Redlock quorum.
- **Backend unit tests coupled to MongoDB setup:** `backend/tests/setup.js` connects to MongoDB in `beforeAll` even for pure unit tests like `errorMiddleware.test.js`.
- **No backend security scan in CI:** `frontend` runs `npm audit --omit=dev --audit-level=high`, whereas `backend` and `docker-build` in `.github/workflows/ci.yml` do not yet run dependency or container image scans.
- **No Razorpay webhook route:** Confirmation depends on the client calling `POST /api/payments/verify` after checkout.
- **Account enumeration on password reset / resend verification:** `backend/src/controllers/authController.js` returns `404` when an email is not found.
- **Minor backend ESLint warnings:** 8 unused-variable warnings remain in `backend/` (0 errors); `frontend/` passes with `--max-warnings 0`.
