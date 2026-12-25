# AuditoReserve — DevOps & Observability Documentation

> Evidence-based DevOps audit and operational guide derived strictly from the repository files (`.github/workflows/*`, `backend/Dockerfile`, `backend/docker-compose.yml`, `backend/monitoring/*`, `backend/src/*`, `frontend/public/_headers`, and package manifests). Anything that lives only in external cloud consoles is marked **`Not verified`**.

---

## Audit Scorecard

| Area | Status | Summary |
| :--- | :--- | :--- |
| **CI/CD** | `Working` | GitHub Actions runs frontend lint/test/build/audit, backend lint/Jest (with `mongo:7` + `redis:7`), Docker build check, and triggers Render API + Worker deploy hooks on push to `main`. |
| **Containers & Infrastructure** | `Has issues` | Non-root `node:24-alpine` Dockerfile and valid Compose stack, but uses floating `:latest` tags for Prometheus/Grafana, hardcoded local Grafana `admin`/`admin`, no Compose `healthcheck:` / resource limits, and `.dockerignore` does not exclude `tests/` or `monitoring/`. |
| **Configuration & Secrets** | `Working` | No tracked `.env` or `metrics_token` files (`git ls-files` clean). `.env.example` templates exist for both apps. Live Render / Cloudflare Pages secret values are `Not verified`. |
| **Logging** | `Working` | Winston JSON logs in production (`http` level captures Morgan requests), `X-Request-Id` correlation middleware, and `requestId` included in error logs and final error responses. Log shipping/retention is `Not verified`. |
| **Monitoring & Alerting** | `Working` | `/api/health`, `/api/ready`, worker `:10000/ready`, protected `/metrics` (Bearer token + `timingSafeEqual`), Prometheus (`:9090`), and auto-provisioned Grafana (`:3001`, 7 panels). External uptime monitors / alert rules are `Not verified`. |
| **Observability & Telemetry** | `Working` | `@sentry/node` initialized before Express in `server.js`, on `worker.js`, and in all 3 BullMQ workers; `@sentry/react` wired in `main.jsx` (prod only) and `RouteErrorBoundary.jsx`. OpenTelemetry is `Not needed` at current project size. |
| **Reliability & Security** | `Has issues` | Graceful `SIGTERM`/`SIGINT` shutdown, Redis sliding-window rate limiting, CSRF/CORS guards, and idempotent payments are wired. Gaps: no backend `npm audit` or image scan in CI, no automated rollback, and no backup/restore scripts in the repo. |

---

## 1. Project Overview & Architecture

AuditoReserve is a monorepo full-stack campus auditorium booking platform:
- **Frontend (`frontend/`)**: React `18.3.1` + Vite `6.4.6` SPA (Tailwind CSS v4, deployed as static assets with `_headers`/`_redirects`, e.g. Cloudflare Pages).
- **Backend API (`backend/src/server.js`)**: Express `4.21.0` + Socket.IO `4.8.3` HTTP/WebSocket server on port `5000`.
- **Background Worker (`backend/src/worker.js`)**: Standalone BullMQ `6.9.1` worker process (`email-queue`, `booking-expiry`, `pdf-generation-queue`) with an HTTP health/readiness probe on `PORT || 10000`.
- **Data & Coordination**: MongoDB (Mongoose `9.6.2`) + Redis (`ioredis` `5.10.1`).
- **Observability Stack (local / Docker Compose)**: Prometheus (`:9090`) scraping `api:5000/metrics` every 15s + Grafana (`:3001`) auto-provisioned with 7 panels.

```mermaid
flowchart LR
    Dev["git push main"] --> CI["GitHub Actions: CI (.github/workflows/ci.yml)"]
    CI --> FE["Frontend: lint, test, build, audit"]
    CI --> BE["Backend: lint, Jest + mongo:7 + redis:7"]
    BE --> DK["docker-build: backend/Dockerfile"]
    FE & DK --> CD["GitHub Actions: CD (.github/workflows/cd.yml)"]
    CD -->|"POST deploy hook"| API["Render: API (:5000)"]
    CD -->|"POST deploy hook"| WRK["Render: Worker (:10000)"]
    CD -->|"GET health smoke check"| API
    API -->|"5xx / worker errors"| Sentry["Sentry (Node + React)"]
    API -->|"/metrics (Bearer)"| Prom["Prometheus (:9090)"]
    Prom --> Graf["Grafana (:3001)"]
```

---

## 2. Tools Used and Why

| Tool | Where | Purpose |
| :--- | :--- | :--- |
| **GitHub Actions** | `.github/workflows/ci.yml`, `cd.yml` | Runs tests, builds, Docker verification, and triggers Render deploys after CI passes. |
| **Docker & Compose** | `backend/Dockerfile`, `backend/docker-compose.yml` | Containerizes API and Worker (`node:24-alpine`) and runs local Prometheus + Grafana. |
| **ESLint** | `frontend/eslint.config.js`, `backend/eslint.config.js` | Static linting (`--max-warnings 0` on frontend). |
| **Vitest / Jest + Supertest** | `frontend/src/test/`, `backend/tests/` | Automated unit, integration, concurrency, and regression tests. |
| **Winston + Morgan** | `backend/src/config/logger.js`, `backend/src/app.js` | Structured JSON logs in production and HTTP access logging with `requestId`. |
| **Sentry** | `backend/src/config/sentry.js`, `frontend/src/main.jsx` | Captures API `5xx`, BullMQ worker failures, and React error-boundary crashes. |
| **prom-client + Prometheus** | `backend/src/config/metrics.js`, `backend/monitoring/prometheus.yml` | Exposes HTTP latency, booking/payment counters, cache hit/miss, lock failures, and Socket.IO clients. |
| **Grafana** | `backend/monitoring/grafana/` | Auto-provisioned dashboard (`AuditoReserve — API & Operations`). |

---

## 3. Local Setup & Run Commands

### Development (without Docker)
```bash
# Terminal 1 — API (:5000)
npm run dev:backend

# Terminal 2 — BullMQ Worker (:10000)
npm run dev:worker

# Terminal 3 — Frontend (:5173)
npm run dev:frontend
```

### Docker Compose (API + Worker + Prometheus + Grafana)
1. Ensure `backend/.env` has `METRICS_TOKEN=<random-secret>`.
2. Create `backend/monitoring/metrics_token` containing the exact same single line (gitignored).
3. Run:
   ```bash
   cd backend
   docker compose up -d --build
   docker compose ps
   ```
4. Access:
   - API readiness: `http://localhost:5000/api/ready`
   - Prometheus targets: `http://localhost:9090/targets`
   - Grafana: `http://localhost:3001` (`admin` / `admin`)

### Lint, Test, Build
```bash
cd frontend && npm run lint && npm test && npm run build
cd ../backend && npm run lint && npm test
```

---

## 4. Environment Variables (Names & Purpose Only)

### Backend (`backend/.env`, template in `backend/.env.example`)
| Name | Purpose |
| :--- | :--- |
| `PORT` | HTTP server port (`5000` API / `10000` worker probe). |
| `NODE_ENV` | Runtime mode (`development`, `production`, `test`). |
| `FRONTEND_URL` | Allowed CORS / Socket.IO origins (comma-separated). |
| `UNIVERSITY_DOMAIN` | Allowed student registration email domain. |
| `MONGODB_URI` | MongoDB connection string. |
| `REDIS_URL` | Redis connection string (or `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD`). |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | Signing secrets for 15m access / 7d refresh JWTs. |
| `BREVO_API_KEY`, `FROM_EMAIL`, `FROM_NAME` | Brevo transactional email API config. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | SMTP fallback email config. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Image uploads and PDF receipt storage. |
| `RAZORPAY_KEY_ID`, `RAZORPAY_SECRET_KEY` | Razorpay order creation and HMAC-SHA256 verification. |
| `SENTRY_DSN` | Optional Sentry DSN for API + Worker (disabled when empty). |
| `METRICS_TOKEN` | Optional Bearer token protecting `GET /metrics` (`503` when empty). |

### Frontend (`frontend/.env`, template in `frontend/.env.example`)
| Name | Purpose |
| :--- | :--- |
| `VITE_API_URL` | Backend API base URL (defaults to `/api`). |
| `VITE_SOCKET_URL` | Socket.IO server origin (defaults to `window.location.origin`). |
| `VITE_UNIVERSITY_DOMAIN` | Registration email domain display hint. |
| `VITE_SENTRY_DSN` | Optional Sentry DSN (active in `import.meta.env.PROD` only). |

### GitHub Actions Secrets (referenced in `.github/workflows/cd.yml`)
- `RENDER_DEPLOY_HOOK_URL` — Render API deploy hook (`Not verified` in console).
- `RENDER_WORKER_DEPLOY_HOOK_URL` — Render Worker deploy hook (`Not verified` in console).
- `BACKEND_HEALTH_URL` — API health smoke-check URL (`Not verified` in console).

---

## 5. CI/CD Flow (Stage by Stage)

### CI (`.github/workflows/ci.yml`)
- **Triggers:** `push` and `pull_request` to `main`.
- **Permissions:** `contents: read` (least privilege).
- **Concurrency:** cancels in-progress PR runs on new pushes.
- **Job `frontend` (`node-version: 24`):** `npm ci` → `npm run lint --if-present` → `npm test` (Vitest) → `npm run build` → `npm audit --omit=dev --audit-level=high`.
- **Job `backend` (`node-version: 24` + `mongo:7` & `redis:7` services):** `npm ci` → `npm run lint --if-present` → `npm test` (Jest).
- **Job `docker-build` (`needs: backend`):** Buildx builds `backend/Dockerfile` (`push: false`, `type=gha` cache).

### CD (`.github/workflows/cd.yml`)
- **Trigger:** `workflow_run` of `CI` (`types: [completed]`, `branches: [main]`).
- **Guard:** `conclusion == 'success' && event == 'push'` (never deploys PRs).
- **Steps:** `POST` to `RENDER_DEPLOY_HOOK_URL` (API) → `POST` to `RENDER_WORKER_DEPLOY_HOOK_URL` (Worker) → up to 12 health checks (`10s` apart) against `BACKEND_HEALTH_URL`.

---

## 6. Deployment & Rollback

- **Backend API & Worker:** Deployed as two separate Render services via deploy hooks (Auto-Deploy on Render should remain **Off** to avoid double deploys — `Not verified` in console).
- **Frontend:** Static SPA hosting configured via `frontend/public/_headers` (HSTS, CSP, `X-Frame-Options: DENY`, immutable `/assets/*` cache) and `frontend/public/_redirects` (`/* /index.html 200`).
- **Rollback:** Not automated in `.github/workflows/cd.yml`; rollback is performed manually via Render / static host deploy history or `git revert`.

---

## 7. Containers & Infrastructure

- **`backend/Dockerfile`**: Single-stage `node:24-alpine`, installs `curl`, `npm ci --omit=dev`, creates `logs/` owned by `node`, runs as non-root `USER node`, exposes `5000`, `CMD ["npm", "start"]`.
- **`backend/docker-compose.yml`**:
  - `api` (`5000:5000`, `env_file: .env`)
  - `worker` (`command: ["npm", "run", "start:worker"]`, `env_file: .env`)
  - `prometheus` (`9090:9090`, mounts `prometheus.yml` & `metrics_token` read-only + `prometheus_data` volume)
  - `grafana` (`3001:3000`, mounts `provisioning` at `/etc/grafana/provisioning:ro`, `dashboards` at `/var/lib/grafana/dashboards:ro`, + `grafana_data` volume)
- **Kubernetes / Terraform / IaC:** Not present (`Not needed` at current project scale).

---

## 8. Logging

- **What:** Winston logger (`backend/src/config/logger.js`) + Morgan HTTP logger (`backend/src/app.js`) + correlation ID (`backend/src/middlewares/requestIdMiddleware.js`).
- **How:**
  - Every request gets `req.id` (from incoming `x-request-id` if ≤128 chars, else `crypto.randomUUID()`) echoed in response header `X-Request-Id`.
  - Default production level is **`http`** so Morgan HTTP logs are never dropped.
  - Production outputs structured JSON; development outputs colorized lines with `[requestId]`.
  - `errorMiddleware.js` logs `requestId`, `method`, `url`, `message`, `stack` and returns `requestId` in final error JSON.
- **Verify:** `curl -i http://localhost:5000/api/health` → check `X-Request-Id` header and matching console log line.
- **Log shipping / rotation:** Console stdout only; hosting platform retention is `Not verified`.

---

## 9. Monitoring & Alerting

- **Liveness:** `GET /api/health` (`app.js`) → `200 OK`; Worker `GET http://localhost:10000/` (`worker.js`) → `200 OK`.
- **Readiness:** `GET /api/ready` (`app.js`) and Worker `GET http://localhost:10000/ready` (`worker.js`) check `mongoose.connection.readyState === 1` and Redis `PING` (`200` when ready, `503` when degraded).
- **Metrics (`backend/src/config/metrics.js`, `metricsMiddleware.js`, `app.js`):**
  - Protected `GET /metrics` (requires `Authorization: Bearer <METRICS_TOKEN>`, `crypto.timingSafeEqual`).
  - Records `http_request_duration_seconds`, `bookings_total`, `payments_total`, `cache_requests_total`, `redis_lock_failures_total`, `socketio_connected_clients`, plus default `auditoreserve_*` Node metrics.
  - Wired into `cache.js`, `lock.js`, `socket.js`, `bookingController.js`, `paymentController.js`, and `bookingExpiryWorker.js`.
- **Dashboards:** Auto-provisioned Grafana dashboard `backend/monitoring/grafana/dashboards/auditoreserve.json` (7 panels: p95 latency, 5xx %, cache hit ratio, active sockets, lock failures, booking funnel, payment events).
- **Verify:**
  - `curl -H "Authorization: Bearer <token>" http://localhost:5000/metrics` → `200` text metrics.
  - `http://localhost:9090/targets` → `auditoreserve-api` = `UP`.
  - `http://localhost:3001` → **Dashboards → AuditoReserve — API & Operations**.
- **Alerting rules / UptimeRobot:** Not defined in repo (`Not verified`).

---

## 10. Observability & Telemetry

- **Backend Sentry (`backend/src/config/sentry.js`):** `initSentry("api")` runs before `require("./app")` in `server.js`; `initSentry("worker")` runs at top of `worker.js`. Strips `authorization` and `cookie` headers in `beforeSend`. `tracesSampleRate`: `0.1` in prod, `1.0` in dev.
- **Error capture points:** `errorMiddleware.js` (only `statusCode >= 500`) and all 3 BullMQ workers (`emailWorker.js`, `bookingExpiryWorker.js`, `pdfWorker.js`) inside `on("failed", ...)`.
- **Frontend Sentry (`frontend/src/main.jsx`, `RouteErrorBoundary.jsx`):** Active only when `VITE_SENTRY_DSN` is set and `import.meta.env.PROD` is true. Strips `Authorization`/`Cookie` headers; captures non-chunk React render errors.
- **Verify:** Check Sentry `Issues` tab (both DSNs were previously verified with test exceptions). Live Render/Cloudflare DSN values are `Not verified`.

---

## 11. Security, Backups & Reliability

- **Verified controls:** No tracked `.env` or `metrics_token` files; non-root Docker user; CSRF middleware (`Origin`/`Referer` + `X-Requested-With`); strict CORS allow-list; Helmet headers; Zod validation; Redis sliding-window rate limiting (fails open on Redis errors); idempotency keys on payment verify; `crypto.timingSafeEqual` on Razorpay signatures and `/metrics` token; graceful shutdown in `server.js` (10s timeout) and `worker.js`.
- **Frontend security headers:** `frontend/public/_headers` sets HSTS, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, and CSP (no `unsafe-inline` / `unsafe-eval` in `script-src`).
- **Backups & restore:** No automated MongoDB/Redis backup scripts in the repo (`Not verified` on managed providers).

---

## 12. Troubleshooting

| Symptom | Cause / Fix |
| :--- | :--- |
| Grafana fails to start with `read-only file system` on dashboard mount | Fixed in `7e4c035`: mount dashboards at `/var/lib/grafana/dashboards:ro` (outside `/etc/grafana/provisioning:ro`). |
| Prometheus target `auditoreserve-api` shows `401` | `backend/monitoring/metrics_token` does not match `METRICS_TOKEN` in `backend/.env`. |
| `GET /metrics` returns `503` | `METRICS_TOKEN` is missing/empty in `backend/.env`. |
| Inside Docker, Mongo/Redis connection refused | `backend/.env` uses `127.0.0.1` — use cloud URIs or `host.docker.internal` for host services. |
| Jest fails with `Missing required sub-document 'driver'` | Fixed via `runtimeAdapters: { os: require("os") }` in `backend/tests/setup.js`. |

---

## 13. Known Issues & Recommended Next Steps

- **Medium:** Pin `prom/prometheus` and `grafana/grafana` image versions in `backend/docker-compose.yml` instead of `:latest`.
- **Medium:** Move Grafana `GF_SECURITY_ADMIN_PASSWORD` to `.env` if ever deployed outside local dev.
- **Medium:** Add `healthcheck:` and `mem_limit` / `cpus` limits in `backend/docker-compose.yml`.
- **Medium:** Expand `backend/.dockerignore` to exclude `tests`, `coverage`, `monitoring`, and `eslint.config.js`.
- **Medium:** Re-add `npm audit --omit=dev --audit-level=high` (or Trivy container scan) to the `backend` / `docker-build` CI jobs.
- **Medium:** Wire `bullmqJobsGauge` if you want queue backlog depth visible inside Grafana.
- **Low:** Pin GitHub Actions to full commit SHAs; tighten `connect-src` in `frontend/public/_headers` to exact production API/WS/Razorpay/Sentry origins; add a staging environment; split Jest unit vs. integration configs; clean up the 8 unused-var ESLint warnings in `backend/`.
