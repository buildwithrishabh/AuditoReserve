# DevOps & Infrastructure

> Evidence-based documentation generated from repository files in **AuditoReserve**. Every statement is verified against `.github/workflows/*`, `backend/Dockerfile`, `backend/.dockerignore`, `backend/docker-compose.yml`, `backend/monitoring/*`, `backend/src/*`, `frontend/public/_headers`, `package.json`, `backend/package.json`, and `frontend/package.json`. Items that exist only in external hosting consoles are marked **UNVERIFIED**.

## Overview

AuditoReserve is a monorepo campus auditorium reservation platform composed of:

- **Frontend (`frontend/`)**: Static single-page application built with React `^18.3.1`, Vite `^6.0.7`, and Tailwind CSS `^4.0.0`. Security headers and caching rules are defined in [frontend/public/_headers](frontend/public/_headers).
- **Backend API (`backend/src/server.js`)**: Express `^4.21.0` and Socket.IO `^4.8.3` HTTP/WebSocket server listening on port `5000`.
- **Background Worker (`backend/src/worker.js`)**: Standalone BullMQ `^5.78.0` process running `emailWorker`, `bookingExpiryWorker`, and `pdfWorker`, exposing an HTTP health/readiness server on `PORT || 10000`.
- **Data stores**: MongoDB (Mongoose `^9.6.2`) and Redis (`ioredis` `^5.10.1`).
- **Local observability stack (`backend/docker-compose.yml`)**: Prometheus (`:9090`) and auto-provisioned Grafana (`:3001`).

Documentation gate status: **APPROVED WITH WARNINGS** (no CRITICAL or HIGH defects identified in the inspected repository scope; open MEDIUM and LOW gaps are listed under [Known gaps and limitations](#known-gaps-and-limitations)).

---

## Architecture and service topology

```mermaid
flowchart LR
    Dev["Push / PR to main"] --> CI["GitHub Actions: CI (.github/workflows/ci.yml)"]
    CI --> FE["frontend: lint, test, build, npm audit"]
    CI --> BE["backend: lint, Jest (mongo:7 + redis:7)"]
    BE --> DK["docker-build: backend/Dockerfile"]
    FE & DK --> CD["GitHub Actions: CD (.github/workflows/cd.yml)"]
    CD -->|"POST deploy hook"| API["Render API (:5000)"]
    CD -->|"POST deploy hook"| WRK["Render Worker (:10000)"]
    CD -->|"GET health poll"| API
    API -->|"5xx errors"| Sentry["Sentry (@sentry/node)"]
    WRK -->|"failed jobs"| Sentry
    API -->|"/metrics (Bearer)"| Prom["Prometheus (:9090)"]
    Prom --> Graf["Grafana (:3001)"]
```

| Service | Entrypoint / Image | Port | Role |
| --- | --- | --- | --- |
| `api` | `node src/server.js` (`backend/Dockerfile`) | `5000` | REST API, Socket.IO server, and `/metrics` endpoint |
| `worker` | `npm run start:worker` (`node src/worker.js`) | `10000` | BullMQ job processing and HTTP `/ready` probe |
| `prometheus` | `prom/prometheus:v3.17.0` | `9090` | Scrapes `api:5000/metrics` every `15s` |
| `grafana` | `grafana/grafana:13.4.1` | `3001` (host) -> `3000` | Auto-provisioned dashboard (`AuditoReserve — API & Operations`) |

---

## Technology and infrastructure components

| Component | Repository path | Declared version / config | Purpose |
| --- | --- | --- | --- |
| CI/CD | `.github/workflows/ci.yml`, `cd.yml` | GitHub Actions, Node `24` | Automated testing, Docker build check, Render deploy hooks |
| Container runtime | `backend/Dockerfile` | `node:24-alpine` | Single-stage non-root runtime for API and worker |
| Local orchestration | `backend/docker-compose.yml` | Compose v2 | Runs `api`, `worker`, `prometheus`, and `grafana` |
| Backend linting & tests | `backend/package.json` | ESLint `^10.17.0`, Jest `^30.5.2`, Supertest `^7.3.1` | Static checks and integration/unit tests |
| Frontend linting & tests | `frontend/package.json` | ESLint `^9.39.5` (`--max-warnings 0`), Vitest `^2.1.8` | Static checks, component tests, and bundle build |
| Logging | `backend/src/config/logger.js` | Winston `^3.19.0`, Morgan `^1.10.1` | Structured JSON logs in production, HTTP access logs |
| Error tracking | `backend/src/config/sentry.js`, `frontend/src/main.jsx` | `@sentry/node` `^11.29.0`, `@sentry/react` `^11.29.0` | Exception capture with header scrubbing |
| Metrics | `backend/src/config/metrics.js` | `prom-client` `^15.1.3` | Custom HTTP, booking, payment, cache, lock, and Socket.IO metrics |
| Dashboards | `backend/monitoring/grafana/` | Provisioned YAML + JSON | Automated Prometheus datasource and 7-panel dashboard |
| IaC (Terraform / K8s) | Not present | N/A | Not needed at current project scale |

---

## Docker and local environment setup

### Local development (without Docker)

Root scripts from [package.json](package.json):

```bash
# Terminal 1 — Backend API (:5000)
npm run dev:backend

# Terminal 2 — Background Worker (:10000)
npm run dev:worker

# Terminal 3 — Frontend (:5173)
npm run dev:frontend
```

### Lint, test, and build commands

```bash
# Frontend
cd frontend
npm run lint
npm test
npm run build

# Backend
cd backend
npm run lint
npm test
```

### Local Docker Compose stack (API + Worker + Prometheus + Grafana)

1. Configure `backend/.env` from `backend/.env.example`, including `METRICS_TOKEN`.
2. Create `backend/monitoring/metrics_token` containing the exact same single-line token value (file is gitignored).
3. Build and start services:

```bash
cd backend
docker compose up -d --build
docker compose ps
```

### Image details (`backend/Dockerfile`)

- Base image: `node:24-alpine`
- Runtime environment: `NODE_ENV=production`
- Installs `curl` via `apk add --no-cache curl`
- Installs production dependencies only via `npm ci --omit=dev`
- Creates `/app/logs` and transfers ownership of `/app` to `node:node`
- Executes as non-root `USER node`
- Exposes port `5000`; default command `CMD ["npm", "start"]`

### Compose volumes and mounts

- `prometheus`: mounts `./monitoring/prometheus.yml` and `./monitoring/metrics_token` read-only (`:ro`), plus named volume `prometheus_data:/prometheus`. Waits for `api` `service_healthy`.
- `grafana`: mounts `./monitoring/grafana/provisioning` at `/etc/grafana/provisioning:ro`, `./monitoring/grafana/dashboards` at `/var/lib/grafana/dashboards:ro`, plus named volume `grafana_data:/var/lib/grafana`. Reads credentials from `GRAFANA_ADMIN_USER` / `GRAFANA_ADMIN_PASSWORD` (defaults to `admin`/`admin` for local dev). Waits for `prometheus` `service_healthy`.
- All four Compose services define `healthcheck:` blocks, `mem_limit: 512m`, and `cpus: 1.0`.
- `backend/.dockerignore` excludes `node_modules`, `logs`, `.env*`, `.git`, `README.md`, `tests`, `coverage`, `monitoring`, and `eslint.config.js`.

Note: dashboards are mounted outside `/etc/grafana/provisioning:ro` to avoid read-only filesystem mountpoint errors.

---

## Environment variables

Only variable names, scope, and purpose are listed. Never commit `.env` files, DSNs, or token files.

### Backend (`backend/.env`, template in `backend/.env.example`)

| Name | Required | Purpose |
| --- | --- | --- |
| `PORT` | Optional | HTTP port (`5000` for API, `10000` default for worker probe) |
| `NODE_ENV` | Optional | Runtime mode (`development`, `production`, `test`) |
| `LOG_LEVEL` | Optional | Overrides Winston level (defaults to `http` in production, `debug` otherwise) |
| `FRONTEND_URL` | Yes | Allowed CORS and Socket.IO origins |
| `UNIVERSITY_DOMAIN` | Yes | Allowed registration email domain |
| `MONGODB_URI` | Yes | MongoDB connection URI |
| `REDIS_URL` | Yes (or host vars) | Redis connection URI (alternative: `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD`) |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | Yes | Signing secrets for access and refresh JWTs |
| `BREVO_API_KEY`, `FROM_EMAIL`, `FROM_NAME` | Conditional | Brevo transactional email API configuration |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | Conditional | SMTP fallback email configuration |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Yes | Media upload and PDF receipt storage |
| `RAZORPAY_KEY_ID`, `RAZORPAY_SECRET_KEY` | Yes | Payment order creation and signature verification |
| `SENTRY_DSN` | Optional | Enables `@sentry/node` when set and `NODE_ENV !== "test"` |
| `METRICS_TOKEN` | Optional | Bearer token protecting `GET /metrics` (`503` when unset) |
| `GRAFANA_ADMIN_USER` / `GRAFANA_ADMIN_PASSWORD` | Optional | Local Grafana credentials for `docker-compose.yml` (defaults to `admin`/`admin`) |

### Frontend (`frontend/.env`, template in `frontend/.env.example`)

| Name | Required | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | Optional | Backend API base URL |
| `VITE_SOCKET_URL` | Optional | Socket.IO server origin |
| `VITE_UNIVERSITY_DOMAIN` | Optional | UI registration email domain hint |
| `VITE_SENTRY_DSN` | Optional | Enables `@sentry/react` in production builds |

### GitHub Actions secrets (`.github/workflows/cd.yml`)

| Name | Purpose | Console status |
| --- | --- | --- |
| `RENDER_DEPLOY_HOOK_URL` | Triggers Render API service deployment | **UNVERIFIED** |
| `RENDER_WORKER_DEPLOY_HOOK_URL` | Triggers Render worker service deployment | **UNVERIFIED** |
| `BACKEND_HEALTH_URL` | Target URL for post-deploy smoke check | **UNVERIFIED** |

---

## CI pipeline

Defined in [.github/workflows/ci.yml](.github/workflows/ci.yml).

- **Triggers**: `push` and `pull_request` targeting `main`
- **Permissions**: `contents: read`
- **Concurrency**: `cancel-in-progress: ${{ github.event_name == 'pull_request' }}`
- **Timeout**: `10` minutes per job

| Job | Dependencies / Services | Steps |
| --- | --- | --- |
| `frontend` (`Frontend (Test & Build)`) | Node `24`, npm cache on `frontend/package-lock.json` | `npm ci` -> `npm run lint --if-present` -> `npm test` (Vitest) -> `npm run build` -> `npm audit --omit=dev --audit-level=high` |
| `backend` (`Backend (Tests)`) | Node `24`, `mongo:7` (`:27017`), `redis:7` (`:6379`) with health checks | `npm ci` -> `npm run lint --if-present` -> `npm test` (Jest) |
| `docker-build` (`Backend Docker Build`) | `needs: backend`, Docker Buildx | Builds `./backend/Dockerfile` (`context: ./backend`, `push: false`, GitHub Actions layer cache) |

Note: `backend` currently sets `NODE_ENV: test` and uses inline CI-only dummy JWT secrets (`ci-test-access-secret`, `ci-test-refresh-secret`) against ephemeral service containers.

---

## CD and deployment workflow

Defined in [.github/workflows/cd.yml](.github/workflows/cd.yml).

- **Trigger**: `workflow_run` of `CI` (`types: [completed]`, `branches: [main]`)
- **Permissions**: `contents: read`
- **Execution guard**: `github.event.workflow_run.conclusion == 'success' && github.event.workflow_run.event == 'push'` (pull requests never deploy)

Sequence:
1. `POST` to `RENDER_DEPLOY_HOOK_URL` (fails if secret is empty).
2. `POST` to `RENDER_WORKER_DEPLOY_HOOK_URL` (fails if secret is empty).
3. Smoke check `BACKEND_HEALTH_URL` up to `12` attempts with `10s` sleep between retries and `--max-time 5` per request (skips silently with exit `0` if `BACKEND_HEALTH_URL` is unset).

External hosting state (**UNVERIFIED**):
- Whether Render Auto-Deploy is disabled to prevent duplicate deployments.
- Production frontend hosting configuration (static headers in `frontend/public/_headers` match Cloudflare Pages / Netlify conventions).

---

## Monitoring, logging and alerting

### Logging

- Logger implementation: [backend/src/config/logger.js](backend/src/config/logger.js).
- Default level is `http` in production (captures `error`, `warn`, `info`, `http`) and `debug` in development.
- Production format: structured JSON with ISO timestamps and stack traces.
- Development format: colorized console lines including `[requestId]` when present.
- `logger.stream` forwards Morgan HTTP access logs at `http` level.
- Output destination: console stdout only. Platform log retention and shipping are **UNVERIFIED**.

### Error tracking (Sentry)

- Backend initialization: [backend/src/config/sentry.js](backend/src/config/sentry.js) (`initSentry(serviceName)`).
  - Disabled automatically when `SENTRY_DSN` is unset or `NODE_ENV === "test"`.
  - Tags scope with `{ service: "api" }` or `{ service: "worker" }`.
  - `tracesSampleRate`: `0.1` in production, `1.0` otherwise.
  - `beforeSend` deletes `event.request.headers.authorization` and `event.request.headers.cookie`.
- Frontend: `@sentry/react` wired in `frontend/src/main.jsx` (production builds only).
- Live hosting DSN values are **UNVERIFIED**.

### Metrics and dashboards

- Registry and definitions: [backend/src/config/metrics.js](backend/src/config/metrics.js) using `prom-client`.
- Default Node.js metrics prefixed with `auditoreserve_`.
- Custom metrics:
  - `http_request_duration_seconds` (histogram: `method`, `route`, `status_code`)
  - `bookings_total` (counter: `action`)
  - `payments_total` (counter: `status`)
  - `cache_requests_total` (counter: `key_prefix`, `result`)
  - `redis_lock_failures_total` (counter: `lock_prefix`)
  - `socketio_connected_clients` (gauge)
- Prometheus scrape config: [backend/monitoring/prometheus.yml](backend/monitoring/prometheus.yml) scrapes `api:5000/metrics` every `15s` using Bearer auth from `/etc/prometheus/metrics_token`.
- Grafana provisioning:
  - Datasource: [backend/monitoring/grafana/provisioning/datasources/prometheus.yml](backend/monitoring/grafana/provisioning/datasources/prometheus.yml) (`uid: prometheus`, `url: http://prometheus:9090`, `access: proxy`, `editable: false`).
  - Dashboard provider: [backend/monitoring/grafana/provisioning/dashboards/dashboard.yml](backend/monitoring/grafana/provisioning/dashboards/dashboard.yml) (`path: /var/lib/grafana/dashboards`, `updateIntervalSeconds: 30`, `allowUiUpdates: false`).
  - Dashboard JSON: [backend/monitoring/grafana/dashboards/auditoreserve.json](backend/monitoring/grafana/dashboards/auditoreserve.json) (`uid: auditoreserve-overview`, 7 panels: p95 API latency, 5xx error rate %, Redis cache hit ratio %, active Socket.IO clients, Redis lock failures 15m, booking funnel 24h, payment events 24h).

### Alerting

- Alertmanager rules, Grafana alert rules, and external uptime monitors are **not found** in the repository.

---

## Health checks and operational verification

| Endpoint | Purpose | Expected response |
| --- | --- | --- |
| `GET http://127.0.0.1:5000/api/health` | API liveness check | `200 OK` |
| `GET http://127.0.0.1:5000/api/ready` | API readiness (MongoDB + Redis) | `200` ready / `503` degraded |
| `GET http://127.0.0.1:10000/` | Worker liveness check | `200 OK` (`Worker is active and running`) |
| `GET http://127.0.0.1:10000/ready` | Worker readiness (`mongoose.connection.readyState === 1` and Redis `PING`) | `200` ready / `503` degraded |
| `GET http://127.0.0.1:5000/metrics` | Prometheus metrics (`Authorization: Bearer <METRICS_TOKEN>`) | `200` text / `401` invalid token / `503` token unset |
| `http://127.0.0.1:9090/targets` | Prometheus target status | `auditoreserve-api` state `UP` |
| `http://127.0.0.1:3001` | Grafana UI (`admin` / `admin` in local Compose) | Dashboard `AuditoReserve — API & Operations` |

Verification commands:

```bash
# Check Prometheus target via API/browser
curl -i http://127.0.0.1:5000/api/ready

# Verify protected metrics endpoint
curl -i -H "Authorization: Bearer <your-metrics-token>" http://127.0.0.1:5000/metrics
```

---

## Security practices

Observed controls in the repository:

- Zero tracked `.env`, `metrics_token`, `.pem`, or `.key` files (`git ls-files` check passed).
- GitHub Actions workflows enforce `permissions: read` (`contents: read`).
- Backend container runs as non-root `USER node`.
- Sentry `beforeSend` strips `authorization` and `cookie` headers.
- Frontend [\_headers](frontend/public/_headers) sets `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, immutable caching for `/assets/*`, and a CSP with `script-src 'self' https://checkout.razorpay.com`.
- Production secrets are referenced through GitHub Actions secrets and runtime `.env` / platform environment stores.

This is a repository-level review only, not a full penetration test or compliance audit.

---

## Troubleshooting

| Symptom | Cause / Resolution |
| --- | --- |
| Grafana fails to start with `read-only file system` on dashboard mount | Ensure `./monitoring/grafana/dashboards` is mounted at `/var/lib/grafana/dashboards:ro` (outside `/etc/grafana/provisioning:ro`). |
| Grafana returns `401` (`too many consecutive incorrect login attempts`) | Brute-force lockout triggered by repeated failed logins. Wait for lockout expiry or reset the auto-provisioned volume: `docker compose stop grafana && docker compose rm -f grafana && docker volume rm backend_grafana_data && docker compose up -d grafana`. |
| Grafana hangs on `http://localhost:3001` on Windows | Open `http://127.0.0.1:3001` instead of `localhost` to avoid IPv6 timeout. |
| Prometheus target `auditoreserve-api` shows `401` | `backend/monitoring/metrics_token` does not match `METRICS_TOKEN` in `backend/.env`. |
| `GET /metrics` returns `503` | `METRICS_TOKEN` is missing or empty in `backend/.env`. |
| Container cannot reach MongoDB/Redis on `127.0.0.1` | Inside Docker, `127.0.0.1` points to the container itself. Use cloud URIs or `host.docker.internal` for host services. |

---

## Rollback, backup and recovery

- **Automated rollback**: Not implemented in `.github/workflows/cd.yml`. **Recommended improvement**: roll back manually via Render deployment history or `git revert`, and document a tested rollback checklist.
- **Database backups and restore**: No automated MongoDB or Redis backup/restore scripts exist in the repository (**UNVERIFIED** on managed database providers). **Recommended improvement**: enable automated scheduled backups and periodically test restores.
- **Worker shutdown**: [backend/src/worker.js](backend/src/worker.js) handles `SIGTERM` and `SIGINT` by closing the health server, all three BullMQ workers, `queueConnection`, and Mongoose before exiting `0`.

---

## Known gaps and limitations

The following items are **not** fixed in the current repository and are listed as **Recommended improvements**:

- **MEDIUM — Missing backend security scan in CI**: `frontend` runs `npm audit --omit=dev --audit-level=high`, while `backend` and `docker-build` in `.github/workflows/ci.yml` do not run dependency or container image scans (e.g., Trivy).
- **LOW — Mutable GitHub Actions tags**: `.github/workflows/ci.yml` references `@v5`, `@v3`, and `@v6` rather than full commit SHAs.
- **UNVERIFIED — External platform state**: Render secrets, Render auto-deploy toggle, live Sentry DSNs, platform log retention, and managed database backups could not be verified from the repository.
