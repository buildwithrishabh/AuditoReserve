<div align="center">

# AuditoReserve — DevOps & Observability

**Evidence-based DevOps audit, CI/CD reference, Docker stack, and observability runbook.**

![Node.js](https://img.shields.io/badge/Node.js-24-339933?logo=node.js&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/CI%2FCD-GitHub%20Actions-2088FF?logo=github-actions&logoColor=white)
![Docker Compose](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)
![Prometheus](https://img.shields.io/badge/Metrics-Prometheus-E6522C?logo=prometheus&logoColor=white)
![Grafana](https://img.shields.io/badge/Dashboards-Grafana-F46800?logo=grafana&logoColor=white)
![Sentry](https://img.shields.io/badge/Errors-Sentry-362D59?logo=sentry&logoColor=white)

</div>

> [!NOTE]
> Every claim in this document is derived strictly from repository files (`.github/workflows/*`, `backend/Dockerfile`, `backend/docker-compose.yml`, `backend/monitoring/*`, `backend/src/*`, `frontend/public/_headers`, and package manifests). External cloud-console settings that cannot be inspected from Git are marked **`Not verified`**.

---

## Table of Contents

- [Audit Scorecard](#audit-scorecard)
- [1. Architecture & CI/CD Flow](#1-architecture--cicd-flow)
- [2. Tooling Stack](#2-tooling-stack)
- [3. Quick Start & Local Commands](#3-quick-start--local-commands)
- [4. Environment Variables](#4-environment-variables)
- [5. CI/CD Pipelines](#5-cicd-pipelines)
- [6. Deployment & Rollback](#6-deployment--rollback)
- [7. Containers & Infrastructure](#7-containers--infrastructure)
- [8. Logging & Correlation IDs](#8-logging--correlation-ids)
- [9. Monitoring & Dashboards](#9-monitoring--dashboards)
- [10. Error Tracking (Sentry)](#10-error-tracking-sentry)
- [11. Security, Backups & Reliability](#11-security-backups--reliability)
- [12. Troubleshooting](#12-troubleshooting)
- [13. Actionable Roadmap](#13-actionable-roadmap)

---

## Audit Scorecard

| Area | Status | Summary |
| :--- | :---: | :--- |
| **CI/CD** | ✅ Working | GitHub Actions runs frontend lint/test/build/audit, backend lint/Jest (`mongo:7` + `redis:7`), Docker build check, and triggers Render API + Worker deploy hooks on push to `main`. |
| **Containers & Infrastructure** | ⚠️ Has issues | Non-root `node:24-alpine` Dockerfile and working Compose stack; uses floating `:latest` tags for Prometheus/Grafana, hardcoded local Grafana `admin`/`admin`, no Compose `healthcheck:` / resource limits, and `.dockerignore` does not exclude `tests/` or `monitoring/`. |
| **Configuration & Secrets** | ✅ Working | No tracked `.env` or `metrics_token` files (`git ls-files` clean). `.env.example` templates exist for both apps. Live Render / Cloudflare Pages secret values are `Not verified`. |
| **Logging** | ✅ Working | Winston JSON logs in production (`http` level captures Morgan requests), `X-Request-Id` correlation middleware, and `requestId` included in error logs and final error responses. Log shipping/retention is `Not verified`. |
| **Monitoring & Alerting** | ✅ Working | `/api/health`, `/api/ready`, worker `:10000/ready`, protected `/metrics` (Bearer token + `timingSafeEqual`), Prometheus (`:9090`), and auto-provisioned Grafana (`:3001`, 7 panels). External uptime monitors / alert rules are `Not verified`. |
| **Observability & Telemetry** | ✅ Working | `@sentry/node` initialized before Express in `server.js`, in `worker.js`, and in all 3 BullMQ workers; `@sentry/react` wired in `main.jsx` (prod only) and `RouteErrorBoundary.jsx`. OpenTelemetry is `➖ Not needed` at current project size. |
| **Reliability & Security** | ⚠️ Has issues | Graceful `SIGTERM`/`SIGINT` shutdown, Redis sliding-window rate limiting, CSRF/CORS guards, and idempotent payments are wired. Gaps: no backend `npm audit` or image scan in CI, no automated rollback, and no backup/restore scripts in the repo. |

---

## 1. Architecture & CI/CD Flow

AuditoReserve is a monorepo campus auditorium booking platform:

- **Frontend (`frontend/`)** — React `18.3.1` + Vite `6.4.6` + Tailwind CSS v4 SPA (static assets with `_headers` / `_redirects`, e.g. Cloudflare Pages).
- **Backend API (`backend/src/server.js`)** — Express `4.21.0` + Socket.IO `4.8.3` HTTP/WebSocket server on port `5000`.
- **Background Worker (`backend/src/worker.js`)** — Standalone BullMQ `6.9.1` worker (`email-queue`, `booking-expiry`, `pdf-generation-queue`) with health/readiness probe on `PORT || 10000`.
- **Data & Coordination** — MongoDB (Mongoose `9.6.2`) + Redis (`ioredis` `5.10.1`).
- **Local Observability Stack** — Prometheus (`:9090`) scraping `api:5000/metrics` every `15s` + auto-provisioned Grafana (`:3001`, 7 panels).

```mermaid
flowchart LR
    Dev["git push main"] --> CI["GitHub Actions · CI"]
    CI --> FE["Frontend: lint · test · build · audit"]
    CI --> BE["Backend: lint · Jest (mongo:7 + redis:7)"]
    BE --> DK["Docker build check"]
    FE & DK --> CD["GitHub Actions · CD"]
    CD -->|"POST deploy hook"| API["Render · API (:5000)"]
    CD -->|"POST deploy hook"| WRK["Render · Worker (:10000)"]
    CD -->|"GET health smoke check"| API
    API -->|"5xx / worker errors"| Sentry["Sentry (Node + React)"]
    WRK -->|"failed jobs"| Sentry
    API -->|"/metrics (Bearer)"| Prom["Prometheus (:9090)"]
    Prom --> Graf["Grafana (:3001)"]
```

---

## 2. Tooling Stack

| Tool | Location | Why it's used |
| :--- | :--- | :--- |
| **GitHub Actions** | `.github/workflows/ci.yml`, `cd.yml` | Automated linting, tests, Docker build checks, and gated Render deploys. |
| **Docker & Compose** | `backend/Dockerfile`, `backend/docker-compose.yml` | Reproducible `node:24-alpine` runtime and local Prometheus + Grafana stack. |
| **ESLint** | `frontend/eslint.config.js`, `backend/eslint.config.js` | Static analysis (`--max-warnings 0` on frontend). |
| **Vitest / Jest + Supertest** | `frontend/src/test/`, `backend/tests/` | Unit, integration, concurrency, and regression test coverage. |
| **Winston + Morgan** | `backend/src/config/logger.js`, `backend/src/app.js` | Structured JSON logs in production and HTTP access logs with `requestId`. |
| **Sentry** | `backend/src/config/sentry.js`, `frontend/src/main.jsx` | Captures API `5xx`, BullMQ worker failures, and React render errors. |
| **prom-client + Prometheus** | `backend/src/config/metrics.js`, `backend/monitoring/prometheus.yml` | Exposes HTTP latency, booking/payment counters, cache hits/misses, lock failures, and Socket.IO clients. |
| **Grafana** | `backend/monitoring/grafana/` | Auto-provisioned **`AuditoReserve — API & Operations`** dashboard. |

---

## 3. Quick Start & Local Commands

### Development (without Docker)

```bash
# Terminal 1 — API (:5000)
npm run dev:backend

# Terminal 2 — BullMQ Worker (:10000)
npm run dev:worker

# Terminal 3 — Frontend (:5173)
npm run dev:frontend
```

### Observability Stack (Docker Compose)

1. Set `METRICS_TOKEN=<random-secret>` in `backend/.env`.
2. Create `backend/monitoring/metrics_token` with the exact same single line (gitignored).
3. Start the stack:

```bash
cd backend
docker compose up -d --build
docker compose ps
```

| Service | Local URL | Notes |
| :--- | :--- | :--- |
| **API readiness** | `http://127.0.0.1:5000/api/ready` | Checks MongoDB + Redis (`200` ready / `503` degraded) |
| **Prometheus** | `http://127.0.0.1:9090/targets` | Verify `auditoreserve-api` is **`UP`** |
| **Grafana** | `http://127.0.0.1:3001` | Login: `admin` / `admin` (local dev only) |

> [!TIP]
> On Windows, prefer `http://127.0.0.1:3001` over `http://localhost:3001` if your browser hangs on IPv6 resolution.

### Lint, Test & Build

```bash
# Frontend
cd frontend && npm run lint && npm test && npm run build

# Backend
cd backend && npm run lint && npm test
```

---

## 4. Environment Variables

> [!WARNING]
> Only variable **names and purposes** are documented below. Never commit `.env` files, DSNs, or `backend/monitoring/metrics_token`.

<details>
<summary><b>Backend (<code>backend/.env</code> — template in <code>backend/.env.example</code>)</b></summary>

| Variable | Purpose |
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

</details>

<details>
<summary><b>Frontend (<code>frontend/.env</code> — template in <code>frontend/.env.example</code>)</b></summary>

| Variable | Purpose |
| :--- | :--- |
| `VITE_API_URL` | Backend API base URL (defaults to `/api`). |
| `VITE_SOCKET_URL` | Socket.IO server origin (defaults to `window.location.origin`). |
| `VITE_UNIVERSITY_DOMAIN` | Registration email domain display hint. |
| `VITE_SENTRY_DSN` | Optional Sentry DSN (active in `import.meta.env.PROD` only). |

</details>

<details>
<summary><b>GitHub Actions Secrets (referenced in <code>.github/workflows/cd.yml</code>)</b></summary>

| Secret | Purpose | Console Status |
| :--- | :--- | :---: |
| `RENDER_DEPLOY_HOOK_URL` | Render API deploy hook | `Not verified` |
| `RENDER_WORKER_DEPLOY_HOOK_URL` | Render Worker deploy hook | `Not verified` |
| `BACKEND_HEALTH_URL` | Post-deploy health smoke-check URL | `Not verified` |

</details>

---

## 5. CI/CD Pipelines

### CI — `.github/workflows/ci.yml`

- **Triggers:** `push` and `pull_request` to `main`
- **Permissions:** `contents: read` (least privilege)
- **Concurrency:** Cancels superseded PR runs on new pushes

| Job | Runtime / Services | Steps |
| :--- | :--- | :--- |
| `frontend` | `node:24` | `npm ci` → `lint` → `test` (Vitest) → `build` → `npm audit --omit=dev --audit-level=high` |
| `backend` | `node:24` + `mongo:7` + `redis:7` | `npm ci` → `lint` → `test` (Jest) |
| `docker-build` | Buildx (`needs: backend`) | Builds `backend/Dockerfile` (`push: false`, `type=gha` cache) |

### CD — `.github/workflows/cd.yml`

- **Trigger:** `workflow_run` of `CI` (`types: [completed]`, `branches: [main]`)
- **Guard:** `conclusion == 'success' && event == 'push'` (PRs never deploy)
- **Steps:** `POST` API deploy hook → `POST` Worker deploy hook → up to 12 health checks (`10s` apart) against `BACKEND_HEALTH_URL`.

---

## 6. Deployment & Rollback

- **Backend API & Worker:** Two separate Render services triggered via deploy hooks (keep Render Auto-Deploy **Off** to avoid double deploys — `Not verified` in console).
- **Frontend:** Static SPA hosting configured via:
  - `frontend/public/_headers` — HSTS, CSP, `X-Frame-Options: DENY`, immutable `/assets/*` cache
  - `frontend/public/_redirects` — SPA fallback (`/* /index.html 200`)
- **Rollback:** Manual via Render / static host deploy history or `git revert` (not yet automated in `cd.yml`).

---

## 7. Containers & Infrastructure

- **`backend/Dockerfile`** — Single-stage `node:24-alpine`, installs `curl`, `npm ci --omit=dev`, creates `logs/` owned by `node`, runs as non-root `USER node`, exposes `5000`, `CMD ["npm", "start"]`.
- **`backend/docker-compose.yml`**:
  - `api` (`5000:5000`, `env_file: .env`)
  - `worker` (`command: ["npm", "run", "start:worker"]`, `env_file: .env`)
  - `prometheus` (`9090:9090`, read-only `prometheus.yml` + `metrics_token`, persistent `prometheus_data` volume)
  - `grafana` (`3001:3000`, read-only `provisioning` at `/etc/grafana/provisioning:ro`, read-only `dashboards` at `/var/lib/grafana/dashboards:ro`, persistent `grafana_data` volume)
- **Kubernetes / Terraform / IaC:** Not present (`Not needed` at current project scale).

---

## 8. Logging & Correlation IDs

- **Stack:** Winston (`backend/src/config/logger.js`) + Morgan (`backend/src/app.js`) + `requestIdMiddleware.js`.
- **Behavior:**
  - Every request gets `req.id` (from incoming `x-request-id` if ≤128 chars, else `crypto.randomUUID()`), echoed in `X-Request-Id`.
  - Default production level is **`http`** so Morgan HTTP logs are never silently dropped.
  - Production emits structured JSON; development emits colorized lines with `[requestId]`.
  - `errorMiddleware.js` logs `requestId`, `method`, `url`, `message`, `stack` and returns `requestId` in final error JSON.
- **Verify:** `curl -i http://127.0.0.1:5000/api/health` → confirm `X-Request-Id` header matches the console log entry.
- **Retention / log shipping:** Stdout only; hosting platform retention is `Not verified`.

---

## 9. Monitoring & Dashboards

| Endpoint | Purpose | Expected |
| :--- | :--- | :--- |
| `GET /api/health` | API liveness probe | `200 OK` |
| `GET /api/ready` | API readiness (MongoDB + Redis `PING`) | `200` ready / `503` degraded |
| `GET http://localhost:10000/` | Worker liveness probe | `200 OK` |
| `GET http://localhost:10000/ready` | Worker readiness (MongoDB + Redis `PING`) | `200` ready / `503` degraded |
| `GET /metrics` | Prometheus scrape endpoint (`Bearer <METRICS_TOKEN>`, `timingSafeEqual`) | `200` text / `401` invalid / `503` unset |

**Custom Metrics (`backend/src/config/metrics.js`):**
`http_request_duration_seconds`, `bookings_total`, `payments_total`, `cache_requests_total`, `redis_lock_failures_total`, `socketio_connected_clients`, plus default `auditoreserve_*` Node.js runtime metrics.

**Auto-Provisioned Grafana Dashboard (`auditoreserve-overview`):**
Defined in `backend/monitoring/grafana/dashboards/auditoreserve.json` — 7 panels covering **p95 API latency**, **5xx error rate (%)**, **Redis cache hit ratio (%)**, **active Socket.IO clients**, **Redis lock failures (15m)**, **booking funnel (24h)**, and **payment events (24h)**.

> [!NOTE]
> External alerting rules (Alertmanager / UptimeRobot / PagerDuty) are not defined in the repository (`Not verified`).

---

## 10. Error Tracking (Sentry)

- **Backend (`backend/src/config/sentry.js`):** `initSentry("api")` executes before `require("./app")` in `server.js`; `initSentry("worker")` executes at the top of `worker.js`. Strips `authorization` and `cookie` headers in `beforeSend`. `tracesSampleRate`: `0.1` (prod) / `1.0` (dev).
- **Capture points:** `errorMiddleware.js` (`statusCode >= 500` only) and all 3 BullMQ workers (`emailWorker.js`, `bookingExpiryWorker.js`, `pdfWorker.js`) inside `on("failed", ...)`.
- **Frontend (`frontend/src/main.jsx`, `RouteErrorBoundary.jsx`):** Active only when `VITE_SENTRY_DSN` is set and `import.meta.env.PROD` is true. Strips `Authorization` / `Cookie` headers and captures non-chunk React render errors.
- **Verification:** Both backend and frontend DSNs were verified with test exceptions during setup. Live Render / Cloudflare Pages DSN values are `Not verified`.

---

## 11. Security, Backups & Reliability

- **Verified controls:** Zero tracked secrets; non-root Docker user; CSRF middleware (`Origin`/`Referer` + `X-Requested-With`); strict CORS allow-list; Helmet; Zod validation; Redis sliding-window rate limiting (fails open on Redis errors); payment idempotency keys; `crypto.timingSafeEqual` for Razorpay HMAC signatures and `/metrics` token; graceful shutdown in `server.js` (10s timeout) and `worker.js`.
- **Frontend headers (`frontend/public/_headers`):** HSTS, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, and CSP (no `unsafe-inline` / `unsafe-eval` in `script-src`).
- **Backups & restore:** No automated MongoDB/Redis backup scripts in the repo (`Not verified` on managed providers).

---

## 12. Troubleshooting

| Symptom | Cause / Fix |
| :--- | :--- |
| Grafana fails to start with `read-only file system` on dashboard mount | Fixed in `7e4c035`: mount dashboards at `/var/lib/grafana/dashboards:ro` (outside `/etc/grafana/provisioning:ro`). |
| Grafana returns `401` with `too many consecutive incorrect login attempts` | Brute-force lockout from repeated wrong passwords. Wait for lockout expiry or reset the auto-provisioned volume (`docker compose stop grafana && docker compose rm -f grafana && docker volume rm backend_grafana_data && docker compose up -d grafana`). |
| Grafana hangs on `http://localhost:3001` on Windows | Use `http://127.0.0.1:3001` to avoid IPv6 localhost timeout. |
| Prometheus target `auditoreserve-api` shows `401` | `backend/monitoring/metrics_token` does not match `METRICS_TOKEN` in `backend/.env`. |
| `GET /metrics` returns `503` | `METRICS_TOKEN` is missing/empty in `backend/.env`. |
| Inside Docker, Mongo/Redis connection refused | `backend/.env` uses `127.0.0.1` — use cloud URIs or `host.docker.internal` for host services. |
| Jest fails with `Missing required sub-document 'driver'` | Fixed via `runtimeAdapters: { os: require("os") }` in `backend/tests/setup.js`. |

---

## 13. Actionable Roadmap

### Medium Priority
- [ ] Pin `prom/prometheus` and `grafana/grafana` tags in `backend/docker-compose.yml` instead of `:latest`.
- [ ] Move `GF_SECURITY_ADMIN_PASSWORD` to `.env` before deploying Grafana outside local dev.
- [ ] Add `healthcheck:` and `mem_limit` / `cpus` limits in `backend/docker-compose.yml`.
- [ ] Expand `backend/.dockerignore` to exclude `tests/`, `coverage/`, `monitoring/`, and `eslint.config.js`.
- [ ] Re-add `npm audit --omit=dev --audit-level=high` (or Trivy container scan) to the `backend` / `docker-build` CI jobs.
- [ ] Wire `bullmqJobsGauge` to expose queue backlog depth in Grafana.

### Low Priority
- [ ] Pin GitHub Actions to full commit SHAs.
- [ ] Tighten `connect-src` in `frontend/public/_headers` to exact production API/WS/Razorpay/Sentry origins.
- [ ] Add a staging environment and automated MongoDB backup procedure.
- [ ] Split Jest unit vs. integration configs and clean up the 8 unused-var ESLint warnings in `backend/`.

---

<div align="center">

See also: [README.md](./README.md) · [ARCHITECTURE.md](./ARCHITECTURE.md)

</div>
