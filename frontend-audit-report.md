# Frontend Audit: AuditoReserve (`auditoreserve-frontend`)

## Summary

AuditoReserve has a **strong security foundation** and a **clean, well-documented frontend–backend connection**: zero XSS sinks, zero production dependency vulnerabilities (`npm audit --omit=dev`), strict CORS + CSRF protection on the Express/Socket.IO backend, externalized `theme-init.js` with a script-strict CSP in `public/_headers`, route-level `React.lazy()` code splitting, and single-flight JWT refresh. The main opportunities sit at the **bundle/performance layer** and a few **runtime/connection seams**—most notably `framer-motion` (56.95 kB gzip) and `socket.io-client` (13.19 kB gzip) are both module-preloaded for anonymous visitors on `/`, `SOCKET_URL` falls back to hardcoded `http://localhost:5000`, and `authController` echoes the `httpOnly` access token back in JSON bodies.

| Area | Rating | Top issue |
|---|---|---|
| Performance | **Needs work** | `framer-motion` (56.95 kB gz) and `socket.io-client` (13.19 kB gz) load eagerly on `/` for logged-out users (`dist/index.html:21-25`) |
| Frontend–backend connection | **Good** | `SOCKET_URL` falls back to hardcoded `http://localhost:5000` (`src/utils/constants.js:68-69`); `refresh` JWT errors return 500 instead of 401 (`backend/src/middlewares/errorMiddleware.js`) |
| Security | **Good** | `httpOnly` access token is echoed in JSON by `/auth/login`, `/auth/refresh`, and `/auth/me` (`backend/src/controllers/authController.js:154,221,508`) and `connect-src` allows any `https:`/`wss:` origin (`public/_headers:7`) |

---

## Stack and scope

- **Frontend**: React `18.3.1`, Vite `6.4.6` (CSR SPA), React Router `7.1.1`, Tailwind CSS `4.0.0` (`@tailwindcss/vite`), Axios `1.7.9`, `date-fns` `4.1.0`, `framer-motion` `15.0.3`, `lucide-react` `0.469.0`, `socket.io-client` `4.8.1`, Vitest `2.1.8`.
- **Backend (in monorepo, inspected for connection & security verification)**: Express `4.21.0`, MongoDB/Mongoose `9.6.2`, Redis/`ioredis`, BullMQ, Socket.IO `4.8.3` with Redis adapter, Razorpay, Cloudinary, Helmet, Zod, JWT (`jsonwebtoken`).
- **Hosting hints**: Static SPA with `public/_headers` (Cloudflare Pages / Netlify format) and `public/_redirects` (`/* /index.html 200`).
- **Measured**:
  - `npm run build` in `frontend/` (exact chunk raw & gzip sizes from Vite).
  - `npm audit --omit=dev --json` in `frontend/` (**0 vulnerabilities** across 48 prod dependencies).
  - `git ls-files frontend/.env backend/.env` (neither `.env` file is tracked in git).
  - Static grep scan across `frontend/src/**/*.{js,jsx}`.
- **Not measured**: Lighthouse / live Core Web Vitals (LCP/INP/CLS/TTFB), live response headers, and runtime network waterfalls were not measured because no live server URL or headless Chrome run was executed.

---

## Top 5 fixes (ranked by impact / effort)

1. **Lazy-load `socket.io-client` only when authenticated** — *High perf impact / Low effort.* Removes **42.17 kB raw (13.19 kB gzip)** from the initial `/` load for every anonymous visitor (`src/context/NotificationContext.jsx:10`, `dist/index.html:25`).
2. **Trim or defer `framer-motion` from the eager `/` shell** — *High perf impact / Medium effort.* Cuts up to **~57 kB gzip** (~32% of initial JS) by switching to `LazyMotion` with `domAnimation` or replacing the simple hero fade/nav pill transitions with CSS transitions (`src/App.jsx:3`, `src/components/layout/PublicLayout.jsx:3`, `src/pages/public/HomePage.jsx:3`).
3. **Remove the hardcoded `http://localhost:5000` fallback for `SOCKET_URL`** — *High reliability impact / Low effort.* Default to `window.location.origin` (or `undefined` so Socket.IO uses the current origin) to match `API_BASE_URL` defaulting to `/api` (`src/utils/constants.js:68-69`).
4. **Stop returning `accessToken` in JSON responses if same-origin cookies are used (or document cross-origin trade-off)** — *Medium security impact / Low–Medium effort.* `httpOnly` loses XSS-read protection when `/auth/me`, `/auth/login`, and `/auth/refresh` echo the cookie value in JSON (`backend/src/controllers/authController.js:154,221,508`).
5. **Tighten CSP `connect-src` and add `JsonWebTokenError`/`TokenExpiredError` handling** — *Medium security & reliability impact / Low effort.* Restrict `connect-src` to exact API/WS/Razorpay origins (`public/_headers:7`) and return `401` instead of `500` on expired/invalid refresh tokens (`backend/src/middlewares/errorMiddleware.js`).

---

## 1. Optimization findings

### Measured production bundle (`vite build`)

| Asset | Raw | Gzip | Loaded on initial `/`? |
|---|---:|---:|---|
| `dist/assets/react-vendor-CNZb-AWW.js` | 182.52 kB | 60.16 kB | Yes (`modulepreload`) |
| `dist/assets/motion-BhQHbZnG.js` | 161.22 kB | 56.95 kB | Yes (`modulepreload`) |
| `dist/assets/index-BmNKwo8w.js` | 88.47 kB | 22.79 kB | Yes (entry) |
| `dist/assets/utils-mTMjVKRY.js` | 60.08 kB | 22.57 kB | Yes (`modulepreload`) |
| `dist/assets/socket-DeBCsyB3.js` | 42.17 kB | 13.19 kB | Yes (`modulepreload`) |
| `dist/assets/index-dpQ1pUpL.css` | 68.02 kB | 12.01 kB | Yes (stylesheet) |
| **Total initial JS** | **534.46 kB** | **175.66 kB** | Above ~170 kB gz aim |
| **Total initial JS + CSS** | **602.48 kB** | **187.67 kB** | |

All routes other than `HomePage` are properly code-split via `React.lazy()` (e.g. `AuditoriumDetailPage` 8.18 kB gz, `AuditoriumFormPage` 4.68 kB gz, `AdminBookingsPage` 3.76 kB gz, `MyBookingsPage` 3.73 kB gz).

### Findings

- **High** | **`framer-motion` (56.95 kB gz) is eagerly loaded on `/`** | `dist/index.html:23`, `src/App.jsx:3`, `src/components/layout/PublicLayout.jsx:3`, `src/pages/public/HomePage.jsx:3` | Accounts for ~32% of all initial JS downloaded and parsed before `/` becomes interactive, despite being used only for small mount fades and `layoutId` pills. | Replace the `HomePage` and `PublicLayout` mount fades/pills with CSS transitions, or use `LazyMotion` with `domAnimation` and load it only inside interactive routes (`WorkspaceLayout`, `AvailabilityCalendar`).
- **High** | **`socket.io-client` (13.19 kB gz) is eagerly loaded for anonymous visitors** | `dist/index.html:25`, `src/context/NotificationContext.jsx:10` | `NotificationProvider` wraps the entire `<App />` and statically imports `io` from `socket.io-client`, forcing every logged-out visitor on `/` to download and parse WebSocket client code they cannot use. | Dynamically `import('socket.io-client')` inside the `useEffect` in `NotificationContext.jsx` only when `isAuthenticated && user?.id` is truthy.
- **Medium** | **Render-blocking Google Fonts stylesheet & missing image dimensions** | `index.html:16-19`, `src/components/ui/VenueImage.jsx:30-37` | External `<link rel="stylesheet">` for `Plus Jakarta Sans` loads 5 weights (400–800) with `preconnect` (good), though self-hosting or trimming unused weights avoids an extra DNS/TLS handshake on slow networks. `VenueImage` uses CSS `aspect-[16/10]` (prevents CLS reliably), so images will not shift layout. | Consider trimming to only weights actually used or self-hosting via `@fontsource/plus-jakarta-sans`.
- **Medium** | **Unnecessary re-renders from `NotificationContext` value identity** | `src/context/NotificationContext.jsx:78-88,136-162` | `deleteNotification` depends on `[notifications]`, so every incoming notification or mark-as-read recreates `deleteNotification` and the memoized context `value`, re-rendering every consumer (`WorkspaceLayout`, header bell, `NotificationsPage`). | Look up the target item inside a `notificationsRef` or via a functional state update instead of closing over `notifications`.
- **Low** | **Redundant `<MotionConfig>` wrapper on `HomePage`** | `src/pages/public/HomePage.jsx:158` vs `src/App.jsx:48` | `App.jsx` already wraps the entire app in `<MotionConfig reducedMotion="user">`. | Remove the inner `<MotionConfig>` in `HomePage.jsx`.
- **Low** | **No client-side cache for `auditoriumApi.getAll()`** | `src/pages/public/HomePage.jsx:102`, `src/components/venues/VenueDiscoveryPanel.jsx:51` | Navigating from `/` to `/auditoriums` immediately refetches the exact same auditorium list. | Cache in a lightweight context/module promise with short TTL (or TanStack Query if the app grows).
- **Low** | **React 18 `fetchpriority` attribute casing** | `src/components/ui/VenueImage.jsx:34` | `fetchpriority={priority ? 'high' : 'auto'}` uses lowercase HTML casing on React `18.3.1`, which can emit a console warning in dev mode depending on React DOM patch version. | Verify in browser dev tools; React 18 typically expects `fetchpriority` omitted or passed via ref / React 19 `fetchPriority`.
- **Not measured** | **Runtime Core Web Vitals (LCP, INP, CLS, TTFB)** | — | Requires a running app + Lighthouse/CrUX. | Run `npx lighthouse http://localhost:5173` against a production build (`npm run build && npm run preview`).

---

## 2. Connection map

### Transport & client

- **REST API**: Shared Axios instance in `src/api/client.js:23-31` (`withCredentials: true`, `timeout: 15000`, headers `Content-Type: application/json` and `X-Requested-With: XMLHttpRequest`).
- **Real-time**: Socket.IO (`socket.io-client`) in `src/context/NotificationContext.jsx:105-110` (`withCredentials: true`, `transports: ['websocket', 'polling']`, `reconnectionAttempts: 5`). Listens for `notification` events; server joins room `user:${userId}` (`backend/src/config/socket.js:68-73`).
- **Third-party script**: Razorpay Checkout (`https://checkout.razorpay.com/v1/checkout.js`) lazy-loaded on demand via `src/utils/loadRazorpay.js`.
- **Proxying & CORS**:
  - Dev: Vite proxies `/api` and `/socket.io` (with `ws: true`) to `http://localhost:5000` (`vite.config.js:20-31`).
  - Prod: Direct cross-origin calls if `VITE_API_URL`/`VITE_SOCKET_URL` point to another origin, governed by strict allow-list `backend/src/config/cors.js` (`FRONTEND_URL` comma-separated + localhost defaults, `credentials: true`).
- **Contract safety**: Hand-written JavaScript (no TypeScript, no OpenAPI/schema codegen). Backend validates inputs with Zod (`backend/src/validators/*`).

### Request path diagram

```mermaid
flowchart LR
  U[Browser SPA] -->|"HTTPS static assets"| H["Static Host (_headers / _redirects)"]
  U -->|"HTTPS /api/* (cookie + Bearer + X-Requested-With)"| API["Express API (/api/*)"]
  U -->|"WSS /socket.io (cookie + auth.token)"| WS["Socket.IO Server (Redis Adapter)"]
  U -->|"HTTPS Checkout"| RZP["Razorpay Checkout"]
  API -->|"CSRF + CORS + Rate Limit + JWT"| CTRL["Controllers + Zod"]
  CTRL --> DB[(MongoDB)]
  CTRL --> REDIS[(Redis Cache / Locks / Queues)]
  REDIS --> WS
  API --> CLD["Cloudinary (Images)"]
```

### Auth & refresh sequence diagram

```mermaid
sequenceDiagram
  participant B as Browser (React + Axios)
  participant A as Express API (/api/auth/*)
  B->>A: GET /api/auth/me (cookie)
  A-->>B: 200 { accessToken, user }
  Note over B: Stores accessToken in memory + user in AuthContext
  B->>A: POST /api/auth/login { email, password }
  A-->>B: Set-Cookie accessToken (15m) & refreshToken (7d) + JSON { accessToken, user }
  B->>A: Protected API call (cookie + Authorization: Bearer)
  A-->>B: 401 (expired accessToken)
  Note over B: Single-flight refreshPromise
  B->>A: POST /api/auth/refresh (cookie + X-Requested-With)
  A-->>B: Rotate cookies + 200 { accessToken, user }
  B->>A: Retry original request (new Bearer token)
  A-->>B: 200 data
  Note over B: On refresh failure -> clearSession() -> Redirect /login
```

### Endpoint inventory

All paths are relative to `API_BASE_URL` (`VITE_API_URL` or `/api`). All calls go through `src/api/client.js` except the interceptor's refresh call (uses raw `axios.post` to avoid recursion).

| Method | Path | Called from (`src/api/endpoints.js`) | Auth | Caching / notes |
|---|---|---|---|---|
| POST | `/auth/register` | `authApi.register` | none | Rate-limited (5 / 15m) |
| POST | `/auth/login` | `authApi.login` | none | Rate-limited (10 / 15m); sets `httpOnly` cookies |
| POST | `/auth/logout` | `authApi.logout` | cookie (optional) | Clears cookies & revokes DB `refreshToken` |
| POST | `/auth/refresh` | `authApi.refresh` / interceptor | refresh cookie | Single-flight in `client.js`; rotates tokens |
| GET | `/auth/me` | `authApi.getMe` | `protect` | Hydrates session on app load |
| GET | `/auth/verify-email` | `authApi.verifyEmail` | none | `?token=` param |
| POST | `/auth/resend-verification` | `authApi.resendVerification` | none | Rate-limited (5 / 15m) |
| POST | `/auth/forget-password` | `authApi.forgetPassword` | none | Rate-limited (5 / 15m) |
| POST | `/auth/reset-password/:token` | `authApi.resetPassword` | none | Encodes `:token` with `encodeURIComponent` |
| GET | `/auditoriums/viewAllAuditoriums` | `auditoriumApi.getAll` | none | No client cache; rate-limited (60 / 1m) |
| GET | `/auditoriums/viewAuditorium/:id` | `auditoriumApi.getById` | none | No client cache |
| POST | `/auditoriums/createAuditorium` | `auditoriumApi.create` | `admin`, verified | `multipart/form-data` (max 5 images) |
| PUT | `/auditoriums/updateAuditorium/:id` | `auditoriumApi.update` | `admin`, verified | `multipart/form-data` |
| DELETE | `/auditoriums/deleteAuditorium/:id` | `auditoriumApi.remove` | `admin`, verified | Deletes venue |
| GET | `/bookings/calendar` | `bookingApi.getCalendar` | none | `?auditoriumId&month` |
| POST | `/bookings/createBooking` | `bookingApi.create` | `student`, verified | Rate-limited (5 / 1m) |
| GET | `/bookings/my-bookings` | `bookingApi.getMyBookings` | `student`, verified | Paginated |
| PUT | `/bookings/cancel/:id` | `bookingApi.cancel` | `student`, verified | Rate-limited (10 / 1m) |
| GET | `/bookings/all` | `bookingApi.getAll` | `admin`, verified | Paginated |
| PUT | `/bookings/status/:id` | `bookingApi.updateStatus` | `admin`, verified | `{ status }` |
| POST | `/payments/create-order/:bookingId` | `paymentApi.createOrder` | `student`, verified | Sends `idempotency-key` header |
| POST | `/payments/verify` | `paymentApi.verify` | `student`, verified | Sends required `idempotency-key` header |
| GET | `/payments/:bookingId/receipt` | `paymentApi.getReceipt` | `protect`, verified | `?format=json` |
| GET | `/payments/:bookingId/receipt/download` | `paymentApi.downloadReceiptPdf` | `protect`, verified | `responseType: 'blob'` |
| GET | `/notifications` | `notificationApi.getAll` | `protect` | Paginated |
| GET | `/notifications/unread-count` | `notificationApi.getUnreadCount` | `protect` | Badge count |
| PATCH | `/notifications/read-all` | `notificationApi.markAllAsRead` | `protect` | Marks all read |
| PATCH | `/notifications/:id` | `notificationApi.markAsRead` | `protect` | Marks single read |
| DELETE | `/notifications/:id` | `notificationApi.remove` | `protect` | Removes notification |

### Connection findings

- **High** | **Hardcoded `http://localhost:5000` fallback for `SOCKET_URL`** | `src/utils/constants.js:68-69` | If `VITE_SOCKET_URL` is omitted in production (e.g. when using a same-origin proxy), every user's browser attempts to open a Socket.IO connection to `http://localhost:5000`, breaking live notifications. | Default to `window.location.origin` (or `undefined` when in browser).
- **Medium** | **Idempotency key regenerated on every `createOrder` / `verify` call** | `src/api/endpoints.js:52-72`, `src/pages/student/PaymentPage.jsx:47,94` | `PaymentPage` calls `paymentApi.createOrder(bookingId)` on mount without passing a stable key. A double-mount (React StrictMode) or manual retry creates a new key, reducing client-side idempotency protection. | Persist the key per attempt in a `useRef` or `sessionStorage` until the order succeeds or changes.
- **Medium** | **Socket auth token not updated after access token refresh** | `src/context/NotificationContext.jsx:104-110` | The socket reads `getAccessToken()` once when `user.id` changes. If a cookie is blocked cross-origin and the access token refreshes after 15m, reconnect attempts reuse the stale token. | Pass a function `auth: (cb) => cb({ token: getAccessToken() })` (supported by Socket.IO v4).
- **Medium** | **Backend error handler returns `500` on expired/invalid refresh JWT** | `backend/src/controllers/authController.js:184`, `backend/src/middlewares/errorMiddleware.js` | `jwt.verify` throws `TokenExpiredError` / `JsonWebTokenError`, which is not handled in `errorMiddleware.js`, returning 500 instead of 401 and logging noise. | Add explicit `401` handling for `JsonWebTokenError` and `TokenExpiredError` in `errorMiddleware.js`.
- **Low** | **Inconsistent `encodeURIComponent` on path params** | `src/api/endpoints.js:21,29,34,45,48,55,74,76,84,86` | `resetPassword` encodes `:token`, while `:id` and `:bookingId` are interpolated directly. | Wrap path IDs with `encodeURIComponent(...)` consistently.

---

## 3. Security findings

### What already looks strong

- **No XSS sinks found**: Zero occurrences of `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, `new Function`, or `window.open` across `frontend/src`.
- **No tokens in `localStorage`/`sessionStorage`**: Storage is used only for theme preference (`ThemeContext.jsx`) and chunk-reload cooldown (`RouteErrorBoundary.jsx`).
- **No exposed secrets**: `frontend/.env` defines only `VITE_API_URL`, `VITE_SOCKET_URL`, `VITE_UNIVERSITY_DOMAIN`, and neither `.env` file is tracked in git.
- **Zero dependency vulnerabilities**: `npm audit --omit=dev` reports **0** vulnerabilities (48 prod deps).
- **CSRF + strict CORS verified on backend**: `backend/src/middlewares/csrfMiddleware.js` validates `Origin`/`Referer` against an exact allow-list and requires `X-Requested-With` or `Authorization` on cookie-authenticated mutations.
- **Security headers configured**: `public/_headers` sets HSTS (`max-age=31536000; includeSubDomains`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and a CSP with no `unsafe-inline`/`unsafe-eval` in `script-src` (thanks to external `/theme-init.js`).
- **Server-side authorization enforced**: All admin/student routes use `protect`, `isverified`, and `authorizeRole(...)` on the backend.

### Findings

- **Medium** | **`httpOnly` access token echoed in JSON response bodies** | `backend/src/controllers/authController.js:154,221,508`, `src/api/client.js:5-11` | Returning `accessToken` inside JSON from `/auth/login`, `/auth/refresh`, and `/auth/me` lets JavaScript read the JWT directly—so if an XSS vulnerability is ever introduced, the attacker can call `/api/auth/me` and exfiltrate the token despite the `httpOnly` cookie flag. | If production is same-origin (or supports cookies), rely purely on `httpOnly` cookies and stop returning `accessToken` in JSON. If cross-origin third-party cookies require Bearer fallback, document that trade-off and keep access TTL short (already `15m`).
- **Medium** | **Overly broad CSP `connect-src`** | `frontend/public/_headers:7` | `connect-src 'self' https: wss:;` permits JavaScript to send data or open WebSockets to **any** HTTPS/WSS domain on the internet, weakening CSP's exfiltration protection. | Replace `https: wss:` with your explicit API HTTPS origin, WS/WSS origin, and `https://api.razorpay.com`.
- **Low** | **Open-redirect hygiene check on `location.state.from`** | `src/pages/auth/LoginPage.jsx:29,52-53` | Checks `!from.startsWith('/login') && !from.startsWith('/register')`, without verifying `from.startsWith('/') && !from.startsWith('//')`. Risk is low because `location.state` is not URL-query controlled, but defensive checking is cheap. | Guard with `from.startsWith('/') && !from.startsWith('//')`.
- **Low** | **Razorpay script loaded without Subresource Integrity (SRI)** | `src/utils/loadRazorpay.js:19` | `https://checkout.razorpay.com/v1/checkout.js` is injected without an `integrity` hash. This is standard/unavoidable for Razorpay's rolling checkout script, which updates without versioned URLs. | Accepted trade-off; keep `script-src` pinned to exact origin `https://checkout.razorpay.com`.
- **Low** | **Account enumeration via `404 User not found` (backend)** | `backend/src/controllers/authController.js:358-362,455-460` | `/auth/forget-password` and `/auth/resend-verification` return `404` when an email doesn't exist, letting callers probe registered university emails. | Return a generic `200` message regardless of whether the account exists.

---

## Quick wins vs larger work

- **Quick wins (< 1 hour)**:
  - Fix `SOCKET_URL` fallback in `src/utils/constants.js:68-69`.
  - Dynamically import `socket.io-client` inside `NotificationContext.jsx` when authenticated (-13.19 kB gzip on `/`).
  - Use a dynamic callback for Socket.IO `auth` (`auth: (cb) => cb({ token: getAccessToken() })`).
  - Tighten `connect-src` in `frontend/public/_headers`.
  - Add `JsonWebTokenError` / `TokenExpiredError` -> `401` in `backend/src/middlewares/errorMiddleware.js`.
  - Add `encodeURIComponent` around `:id` / `:bookingId` in `src/api/endpoints.js`.
  - Remove duplicate `<MotionConfig>` in `HomePage.jsx` and stabilize `deleteNotification` in `NotificationContext.jsx`.
- **Larger work**:
  - Migrate `HomePage` / `PublicLayout` off eager `framer-motion` (or use `LazyMotion`) to shave up to ~57 kB gzip from the initial `/` load.
  - Decide on pure `httpOnly` cookie auth vs dual cookie+Bearer if cross-origin third-party cookies are still needed in production.
  - Run Lighthouse against a deployed or `vite preview` build to measure real LCP/INP/CLS/TTFB.

## Suggested next steps

If you'd like, I can apply the **quick wins** right now (lazy-loading `socket.io-client`, fixing `SOCKET_URL` fallback, stabilizing `NotificationContext`, tightening `connect-src`, fixing JWT `401` handling on the backend, and removing the redundant `MotionConfig`).
