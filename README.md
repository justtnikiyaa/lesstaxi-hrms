# LessTaxi HRMS - Mini HR & Attendance Management System

A full-stack HR & Attendance Management System built for **LessTaxi**, featuring role-based Admin and Employee portals, secure JWT + httpOnly cookie BFF authentication, forced first-login password reset, multi-session daily check-in/check-out tracking, automatic overtime (OT) and basic salary calculations, dashboard KPI cards and attendance charts, and monthly reporting with CSV, PDF, and multi-sheet Excel (`.xlsx`) exports.

---

## Demo Login Credentials (For Reviewers)

All accounts below are **test credentials only** and are seeded idempotently by running `npm run seed:demo` inside `/backend`:

| Role | Name | Email (Username) | Password | Purpose / What to Test |
| --- | --- | --- | --- | --- |
| **Super Admin** | Super Administrator | `superadmin@lesstaxi.com` | `SuperAdmin@1234` | Full Admin access **plus** exclusive **Admins** management (`/admin/admins`) to create, edit, deactivate, and reactivate HR Admin accounts |
| **Admin** | System Administrator | `admin@lesstaxi.com` | `Admin@1234` | View live dashboard KPI cards & 7-day attendance chart, manage employees (`/admin/dashboard`, add/edit hourly rate/view/deactivate), view Single & All-Employees monthly reports with charts & basic salary estimates (`/admin/reports`), export CSV, PDF & multi-sheet Excel (`.xlsx`) |
| **Employee** | Kasun Perera | `employee@lesstaxi.com` | `Employee@1234` | Daily Check In / Check Out (`/employee/dashboard`), view multi-session & OT attendance history (`/employee/history`, sample records seeded in Dec 2026 & Jan 2027), view read-only profile & change password (`/employee/profile`) |
| **Employee (First-Login Demo)** | Nimali Silva | `new.employee@lesstaxi.com` | `Temp@1234` | Account has `mustChangePassword: true`: signing in forces a password change at `/change-password` before granting access to `/employee/dashboard` |

> **Tip for testing Admin-created accounts:** Sign in as **Admin**, open **Add Employee** (`/admin/employees/new`), create a new employee, copy the one-time generated temporary password from the confirmation banner, sign out, and sign in with that new employee's email and temporary password.

---

## Features

### Authentication & Security
- **JWT + httpOnly Cookie BFF Architecture**: Next.js Route Handlers proxy authenticated calls to the Express API using `httpOnly` (`hrms_token`, `hrms_must_change`) cookies so tokens are never exposed to client-side JavaScript.
- **Role-Based Access Control (RBAC)**: Strict route protection in both Express middleware (`authenticate`, `requireRole`, `requirePasswordChanged`) and Next.js proxy middleware (`src/proxy.ts`).
- **Forced First-Login Password Change**: Newly created employees receive a one-time random temporary password and are required to change it before accessing the Employee portal.
- **Account Activation / Deactivation**: Deactivated employees are immediately blocked from signing in or making API requests while preserving historical attendance records.
- **Password & Input Hardening**: `bcryptjs` (12 salt rounds), `helmet`, trimmed multi-origin CORS, rate limiting, NoSQL/XSS request sanitization, and Zod request validation across all endpoints.

### Admin Portal (`/admin/*`)
- **Super Admin Account Control (`/admin/admins` - Super Admin only)**: Dedicated management screen allowing the Super Admin to create new HR Admin accounts (with auto-generated IDs and one-time temporary passwords forcing a first-login password reset), edit admin profiles, and activate/deactivate admin access. Regular Admins cannot view or access this route.
- **Operations Dashboard & Directory (`/admin/dashboard`)**: Live KPI summary cards (Active Workforce, Present Today / Active Now, Monthly Hours & OT, Estimated Monthly Payroll), a **Last 7 Days Team Attendance** stacked bar chart, plus the employee directory with debounced search, active/inactive status filters, and quick actions (View, Edit, Deactivate/Activate).
- **Employee Onboarding (`/admin/employees/new`)**: Auto-generates immutable sequential IDs (`EMP0001`, `EMP0002`, ...) and a 10-character temporary password displayed once in a copyable banner, and supports optional **Hourly Rate** configuration.
- **Employee Profile & Editing (`/admin/employees/[id]`, `/admin/employees/[id]/edit`)**: Full profile overview including hourly rate, status management, and direct link to that employee's monthly attendance report.
- **Monthly Attendance Reports, Charts & Basic Salary (`/admin/reports`)**: View either a **Single Employee** breakdown or an **All Employees** team overview by month, with daily/team stacked hours charts, daily check-in/check-out sessions, open-session warnings, regular vs. **overtime (OT) hours** (beyond configurable daily standard, default 8h/day), **basic salary calculations** (Regular Pay + OT Pay at configurable multiplier, default `1.5x` = Estimated Gross Salary), and **CSV**, **PDF** (single-employee & all-employees), and **multi-sheet Excel (`.xlsx`)** exports (`Monthly Summary` + `Daily Attendance` sheets).

### Employee Portal (`/employee/*`)
- **Shared Employee Navbar**: Responsive top navigation bar linking **Dashboard** (`/employee/dashboard`), **Attendance History** (`/employee/history`), and **Profile** (`/employee/profile`).
- **Live Daily Check-In / Check-Out (`/employee/dashboard`)**: Server-timestamped check-in and check-out with a live clock, active session elapsed timer, and support for multiple sessions per day.
- **Today's Sessions (`/employee/dashboard`)**: Real-time breakdown of all sessions recorded today with durations.
- **Attendance History (`/employee/history`)**: Filter personal attendance records by **Month** or custom **Date Range** with period & overtime totals.
- **Employee Profile (`/employee/profile`)**: View read-only HR-managed employee details and change account password securely.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Backend (`/backend`)** | Node.js (18+), Express 5, TypeScript, MongoDB Atlas, Mongoose 9, JWT (`jsonwebtoken`), `bcryptjs`, Zod, Helmet, CORS, `write-excel-file`, `pdf-lib`, ESLint, Prettier |
| **Frontend (`/frontend`)** | Next.js 16.5 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4, `lucide-react`, ESLint, Prettier |
| **Database** | MongoDB Atlas (`lesstaxi-hrms`) |
| **Deployment** | Render (Backend Web Service) + Vercel (Frontend Next.js App) |

---

## Project Structure

```text
lesstaxi-hrms/
├── backend/
│   ├── src/
│   │   ├── config/          # Env validation & MongoDB connection
│   │   ├── controllers/     # Auth, Employee, Attendance, Report handlers
│   │   ├── middleware/      # JWT auth, RBAC, Zod validation, error handler
│   │   ├── models/          # Counter, User, Attendance Mongoose schemas
│   │   ├── routes/          # Express route definitions
│   │   ├── scripts/         # Admin seed script (`seedAdmin.ts`)
│   │   ├── utils/           # AppError, JWT, password, timezone date utils
│   │   ├── validators/      # Zod request schemas
│   │   ├── app.ts           # Express app setup
│   │   └── server.ts        # HTTP server & graceful shutdown
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── admin/       # Dashboard, Employee CRUD, Monthly Reports
│   │   │   ├── employee/    # Employee Attendance Portal
│   │   │   ├── api/         # Next.js BFF proxy route handlers
│   │   │   ├── login/       # Login page
│   │   │   └── change-password/ # Forced password change page
│   │   ├── components/      # Admin, Employee, and shared UI components
│   │   ├── lib/             # Auth cookies, backend proxy, date formatting
│   │   ├── types/           # TypeScript interfaces
│   │   └── proxy.ts         # Next.js 16 route protection middleware
│   ├── .env.example
│   └── package.json
├── render.yaml              # Render Blueprint for backend deployment
└── README.md
```

---

## Local Setup Instructions

### Prerequisites
- **Node.js** `>= 18` (Node.js 22 LTS recommended)
- **npm** `>= 9`
- A **MongoDB Atlas** cluster (or local MongoDB instance)

### 1. Clone the Repository

```bash
git clone https://github.com/justtnikiyaa/lesstaxi-hrms.git
cd lesstaxi-hrms
```

### 2. Configure & Run the Backend (`/backend`)

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env` and set your `MONGO_URI` and a strong `JWT_SECRET`.

> **macOS note:** macOS AirPlay Receiver uses port `5000` by default. If you are on macOS, set `PORT=5001` in `backend/.env` and point `frontend/.env.local` to `http://localhost:5001/api`.

Install dependencies, seed the database (Admin only with `npm run seed`, or Admin + Sample Employees + multi-session attendance data with `npm run seed:demo`), and start the dev server:

```bash
npm install
npm run seed:demo
npm run dev
```

Verify the backend health check:

```bash
curl http://localhost:5000/api/health
# {"status":"ok","timestamp":"..."}
```

### 3. Configure & Run the Frontend (`/frontend`)

Open a second terminal:

```bash
cd frontend
cp .env.example .env.local
```

Make sure `BACKEND_API_URL` and `NEXT_PUBLIC_API_URL` in `frontend/.env.local` match your running backend URL (e.g. `http://localhost:5000/api` or `http://localhost:5001/api`).

Install dependencies and start Next.js:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `NODE_ENV` | No | `development` | Runtime environment (`development` \| `production`) |
| `PORT` | No | `5000` | Port for the Express HTTP server |
| `MONGO_URI` | **Yes** | — | MongoDB Atlas connection string |
| `JWT_SECRET` | **Yes** | — | Secret key used to sign/verify JWT tokens |
| `JWT_EXPIRES_IN` | No | `7d` | Token lifetime (e.g. `7d`, `24h`) |
| `CORS_ORIGIN` | No | `http://localhost:3000` | Comma-separated list of allowed frontend origins |
| `APP_TIMEZONE` | No | `Asia/Colombo` | IANA timezone used to bucket daily attendance (`YYYY-MM-DD`) |
| `STANDARD_WORK_HOURS_PER_DAY` | No | `8` | Standard daily hours threshold before overtime (OT) hours accrue |
| `SALARY_CURRENCY` | No | `LKR` | Currency code displayed in basic salary & payroll calculations |
| `OVERTIME_RATE_MULTIPLIER` | No | `1.5` | Multiplier applied to hourly rate for overtime hours |
| `SEED_SUPER_ADMIN_NAME` | No | `Super Administrator` | Super Admin display name for `npm run seed` / `seed:demo` |
| `SEED_SUPER_ADMIN_EMAIL` | No | `superadmin@lesstaxi.com` | Super Admin email for `npm run seed` / `seed:demo` |
| `SEED_SUPER_ADMIN_PASSWORD` | No | `SuperAdmin@1234` | Super Admin password for `npm run seed` / `seed:demo` |
| `SEED_ADMIN_NAME` | No | `System Administrator` | Admin display name for `npm run seed` |
| `SEED_ADMIN_EMAIL` | No | `admin@lesstaxi.com` | Admin email for `npm run seed` |
| `SEED_ADMIN_PASSWORD` | No | `Admin@1234` | Admin password for `npm run seed` |

### Frontend (`frontend/.env.local`)

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `BACKEND_API_URL` | **Yes** | `http://localhost:5000/api` | Server-side Express API base URL used by Next.js Route Handlers & Server Components |
| `NEXT_PUBLIC_API_URL` | No | `http://localhost:5000/api` | Fallback public API base URL |
| `NEXT_PUBLIC_APP_TIMEZONE` | No | `Asia/Colombo` | IANA timezone used for displaying attendance dates/times |

---

## Sample Credentials & User Flow

See **[Demo Login Credentials (For Reviewers)](#demo-login-credentials-for-reviewers)** above for the full table of test Admin and Employee accounts seeded via `npm run seed:demo`.

### Employee Onboarding Flow (Admin-Created)
1. Sign in as **Admin** (`admin@lesstaxi.com` / `Admin@1234`) at `/login`.
2. Navigate to **Add Employee** (`/admin/employees/new`) and create an employee.
3. Copy the one-time **Temporary Password** displayed in the confirmation banner.
4. Sign out and sign in as the **Employee** at `/login` using their email and temporary password.
5. Complete the mandatory password update at `/change-password` to access `/employee/dashboard`.

---

## REST API Reference

Base URL: `/api`

| Group | Method | Endpoint | Access | Description |
| --- | --- | --- | --- | --- |
| **Health** | `GET` | `/api/health` | Public | Server liveness check |
| **Auth** | `POST` | `/api/auth/login` | Public | Authenticate & issue JWT |
| | `POST` | `/api/auth/change-password` | Authenticated | Change password & clear `mustChangePassword` |
| | `GET` | `/api/auth/me` | Authenticated | Fetch authenticated user profile |
| | `POST` | `/api/auth/logout` | Authenticated | Stateless logout acknowledgment |
| **Admins** | `POST` | `/api/admins` | Super Admin | Create HR Admin account (returns one-time temp password) |
| | `GET` | `/api/admins` | Super Admin | List Admin accounts (`?search=`, `?status=all\|active\|inactive`) |
| | `GET` | `/api/admins/:id` | Super Admin | Get Admin account by ID |
| | `PUT` | `/api/admins/:id` | Super Admin | Update Admin account details |
| | `PATCH` | `/api/admins/:id/deactivate` | Super Admin | Deactivate Admin account |
| | `PATCH` | `/api/admins/:id/activate` | Super Admin | Reactivate Admin account |
| **Employees** | `POST` | `/api/employees` | Super Admin / Admin | Create employee (returns one-time temp password) |
| | `GET` | `/api/employees` | Super Admin / Admin | List employees (`?search=`, `?status=all\|active\|inactive`) |
| | `GET` | `/api/employees/:id` | Super Admin / Admin | Get employee profile by ID |
| | `PUT` | `/api/employees/:id` | Super Admin / Admin | Update employee details |
| | `PATCH` | `/api/employees/:id/deactivate` | Super Admin / Admin | Deactivate employee account |
| | `PATCH` | `/api/employees/:id/activate` | Super Admin / Admin | Reactivate employee account |
| **Attendance** | `POST` | `/api/attendance/check-in` | Employee | Start a new attendance session |
| | `POST` | `/api/attendance/check-out` | Employee | Close active attendance session |
| | `GET` | `/api/attendance/today` | Employee | Get today's sessions & status |
| | `GET` | `/api/attendance/history` | Employee | Get attendance history (`?month=YYYY-MM` or `?startDate=&endDate=&limit=`) |
| **Reports** | `GET` | `/api/reports/dashboard` | Admin | Live dashboard KPI metrics, monthly payroll totals, and last 7 days team attendance trend |
| | `GET` | `/api/reports/attendance` | Admin | Monthly single-employee report with OT & basic salary breakdown (`?employeeId=&month=&year=`) |
| | `GET` | `/api/reports/attendance/pdf` | Admin | Download single-employee monthly attendance & salary PDF (`?employeeId=&month=&year=`) |
| | `GET` | `/api/reports/attendance/summary` | Admin | Monthly all-employees summary with payroll totals (`?month=&year=&status=all\|active\|inactive`) |
| | `GET` | `/api/reports/attendance/export` | Admin | Download all-employees multi-sheet Excel (`.xlsx`) workbook (`?month=&year=&status=`) |
| | `GET` | `/api/reports/attendance/export-pdf` | Admin | Download all-employees monthly attendance & payroll PDF (`?month=&year=&status=`) |

---

## Available Scripts

### Backend (`/backend`)
- `npm run dev` — Start Express API in watch mode (`tsx watch`)
- `npm run build` — Compile TypeScript to `dist/`
- `npm start` — Run compiled production server (`node dist/server.js`)
- `npm run seed` — Seed initial Admin user (idempotent)
- `npm run seed:demo` — Seed Admin + sample Employee accounts + multi-session attendance history (idempotent)
- `npm run typecheck` / `npm run lint` / `npm run format`

### Frontend (`/frontend`)
- `npm run dev` — Start Next.js 16 dev server (Turbopack)
- `npm run build` — Build production bundle
- `npm start` — Serve production Next.js app
- `npm run typecheck` / `npm run lint` / `npm run format`

---

## Deployment Guide (Render + Vercel)

### 1. Database (MongoDB Atlas)
1. Create a MongoDB Atlas cluster and database user.
2. Under **Network Access**, allow access from Render (or `0.0.0.0/0` if using Render free tier dynamic IPs).
3. Copy the SRV connection string with `/lesstaxi-hrms` as the database name.

### 2. Backend on Render
You can deploy directly using the included [`render.yaml`](./render.yaml) Blueprint, or configure a Web Service manually:
- **Root Directory:** `backend`
- **Build Command:** `npm ci --include=dev && npm run build`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/health`
- **Environment Variables:**
  - `NODE_ENV=production`
  - `MONGO_URI=<your-mongodb-atlas-uri>`
  - `JWT_SECRET=<strong-random-64-char-secret>`
  - `JWT_EXPIRES_IN=7d`
  - `CORS_ORIGIN=https://<your-vercel-domain>.vercel.app`
  - `APP_TIMEZONE=Asia/Colombo`
- After the first deploy, seed the production Admin account once (via Render Shell or locally pointing `MONGO_URI` at the production cluster):
  ```bash
  npm run seed
  ```

### 3. Frontend on Vercel
1. Import the GitHub repository into **Vercel**.
2. Set **Root Directory** to `frontend`.
3. Configure **Environment Variables**:
   - `BACKEND_API_URL=https://<your-render-service>.onrender.com/api`
   - `NEXT_PUBLIC_API_URL=https://<your-render-service>.onrender.com/api`
   - `NEXT_PUBLIC_APP_TIMEZONE=Asia/Colombo`
4. Deploy! Then ensure your Vercel production URL is set in `CORS_ORIGIN` on Render.
