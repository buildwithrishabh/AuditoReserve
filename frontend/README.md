# AuditoReserve Frontend

Fresh React + Vite + Tailwind CSS v4 frontend for the AuditoReserve Campus Auditorium Reservation System.

## Stack
- **React 18** + **Vite 6** (JavaScript)
- **React Router 7**
- **Tailwind CSS v4** (custom CSS design tokens, intentional light & dark themes)
- **Axios** (cookie-credentials + in-memory token mirror + single-flight `/auth/refresh`)
- **Socket.IO Client** (real-time notifications in authenticated workspaces)
- **Lucide React** (single consistent icon family)
- **Vitest** + **Testing Library**

## Setup
```bash
cd frontend
npm install
cp .env.example .env
```

### Environment Variables
| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_URL` | `/api` | Backend API base URL (Vite dev server proxies `/api` to `http://localhost:5000`) |
| `VITE_SOCKET_URL` | `http://localhost:5000` | Socket.IO server origin for real-time notifications |
| `VITE_UNIVERSITY_DOMAIN` | `tmu.ac.in` | Optional registration helper hint for allowed university email domain |

## Scripts
```bash
npm run dev      # Start Vite dev server on http://localhost:5173
npm run build    # Production bundle in frontend/dist
npm run preview  # Preview production build locally
npm run test     # Run Vitest unit tests
```

## Role-Specific Flows
- **Public**: Landing page (`/`), auditorium discovery (`/auditoriums`), venue detail + live calendar (`/auditoriums/:id`), public availability calendar (`/availability`), booking rules (`/how-it-works`).
- **Auth**: Sign in (`/login`), registration (`/register`), email verification (`/verify-email?token=...`), forgot password (`/forgot-password`), reset password (`/reset-password?token=...` and `/reset-password/:token`).
- **Student**: Overview dashboard (`/student/dashboard`), venues (`/student/auditoriums`), booking history & receipt modal (`/student/my-bookings`), Razorpay payment checkout (`/student/payment/:bookingId`), real-time notifications (`/student/notifications`), account summary (`/student/profile`).
- **Admin**: Operations overview (`/admin/dashboard`), booking review queue (`/admin/bookings`), venue inventory (`/admin/auditoriums`), add/edit auditorium with live preview & image upload (`/admin/auditoriums/new`, `/admin/auditoriums/:id/edit`), notifications (`/admin/notifications`), account (`/admin/profile`).
