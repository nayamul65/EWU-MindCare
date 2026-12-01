# EWU MindCare — University Psychological Support & Counseling Platform

**EWU MindCare** is a full-stack university psychological support and counseling platform built with **Next.js (App Router, TypeScript)**, **Tailwind CSS**, **Prisma ORM**, and **SQLite**. It connects East West University (EWU) students with campus counselors through a calm, structured, and role-isolated web application.

---

## Project Objectives

- Provide students with a clear, stigma-free gateway to campus psychological support and counselor scheduling.
- Enforce strict server-side role segregation (`STUDENT`, `COUNSELOR`, `ADMIN`) and confidentiality boundaries.
- Prevent double-booking and scheduling overlaps via atomic database transactions and configurable rules.
- Support genuine database-unlinked anonymous counseling requests (`studentId = NULL`, `senderId = NULL`) protected by one-time cryptographic credentials.
- Equip counselors with request triage, availability slot management, and secure student messaging.
- Provide administrators with privacy-preserving operational monitoring, account lifecycle controls, configurable rules, and downloadable PDF/CSV reports.

---

## Main Features

- **Public Website (`/`, `/about`, `/services`, `/counselors`, `/contact`, `/privacy`)**: Visually driven, photography-led homepage with a dynamic hero slideshow, live database-backed counselor directory with open slot previews and ratings, 3 quick-access service shortcuts, 3-step guide, centrally configured campus/emergency contact details, and an explicit confidentiality model.
- **Role-Based Authentication (`/login`, `/register`, `/forgot-password`, `/reset-password`)**: Student-only self-registration, `bcryptjs` password hashing, SHA-256 DB-backed HTTP-only sessions, password reset token workflow, and authenticated password updates.
- **Student Portal (`/student`)**: Counselor search and slot booking with overlap/rule checks, appointment tracking, cancellation (with cutoff rule) and reschedule requests, genuine unlinked anonymous counseling cases (`ANON-XXXX-XXXX` + one-time passcode), private messaging, session reviews (1–5 stars), and profile settings.
- **Counselor Portal (`/counselor`)**: Assigned standard & anonymous counseling request queue, appointment confirmation/completion/cancellation/reschedule approval, availability slot management with overlap protection, student & anonymous case messaging, and public profile settings.
- **Admin Portal (`/admin`)**: Real-time KPIs, dynamic **Hero Slideshow Management** (image upload, ordering, scheduling, live preview), live DB status and workload visualizations, `ActivityLog` audit table, student search/edit/deactivation, counselor provisioning/edit/deactivation, confidentiality-preserving appointment monitoring with overlap detection, configurable `SchedulingRule` & emergency contact info, and downloadable **PDF** & **CSV** reports.

---

## Technology Overview

- **Frontend / Full-Stack Framework**: Next.js `15.5.29` (App Router), React `19.3.1`, TypeScript (`strict: true`)
- **Styling & UI**: Tailwind CSS `3.4.19`, `lucide-react`, `@fontsource/inter`, `@fontsource/manrope`, custom components in `src/components/ui/`
- **Validation & Security**: Zod `3.25.76`, `bcryptjs` `3.0.3`, Node.js `crypto` (SHA-256 + HMAC-SHA256)
- **Database & ORM**: Prisma `6.19.3` with SQLite (`prisma/dev.db`)
- **Reporting & Testing**: `pdf-lib` `1.17.1`, Vitest `3.2.7`, ESLint `9.39.5`

See [docs/TECH_STACK.md](file:///e:/personal%20projects/EWU-MindCare/docs/TECH_STACK.md) for verified versions and module locations.

---

## Prerequisites

- **Node.js** (v20+ recommended; `@types/node` targets Node 22)
- **npm** (bundled with Node.js)
- **SQLite** (handled automatically by Prisma's SQLite engine—no external DB server required)

> **Windows PowerShell Note**: If PowerShell blocks `npm.ps1` / `npx.ps1` due to execution policy, use `npm.cmd` and `npx.cmd` instead (see [docs/TROUBLESHOOTING.md](file:///e:/personal%20projects/EWU-MindCare/docs/TROUBLESHOOTING.md)).

---

## Installation Instructions

1. Clone or open the repository root (`EWU-MindCare`).
2. Install dependencies:
   ```bash
   npm install
   ```

---

## Environment Configuration

Create a `.env` file in the project root by copying `.env.example`:

```env
DATABASE_URL="file:./dev.db"
SESSION_SECRET="replace-with-a-long-random-secret-in-production"
NEXT_PUBLIC_APP_NAME="EWU MindCare"
```

- `DATABASE_URL`: SQLite database path resolved relative to `prisma/schema.prisma` (`prisma/dev.db`).
- `SESSION_SECRET`: Used to HMAC-sign anonymous case cookies (`ewu_mindcare_anon`). **Must be at least 16 characters in production** (`NODE_ENV === "production"` throws an error otherwise).
- `NEXT_PUBLIC_APP_NAME`: Application display name.

---

## Database Setup & Migration

This project uses versioned Prisma migrations (`prisma/migrations/`, baseline `20261202000000_init`). Initialize the client, apply migrations, and seed development data:

```bash
npx prisma generate
npm run db:migrate:deploy
npm run db:seed
```

To reset the **local development** database from zero:

```bash
npx prisma migrate reset
```

Available database scripts in `package.json`:
- `npm run db:generate` — Generates Prisma Client
- `npm run db:push` — Pushes `prisma/schema.prisma` directly to SQLite
- `npm run db:migrate` — Runs `prisma migrate dev` (creates/applies dev migrations)
- `npm run db:migrate:deploy` — Applies pending migrations in deployment/CI
- `npm run db:migrate:status` — Checks migration status
- `npm run db:seed` — Runs `tsx prisma/seed.ts` (blocked in `NODE_ENV=production` unless `ALLOW_DEMO_SEED=true` and `SEED_ADMIN_PASSWORD` are set)

---

## Development Server & Testing

Start the local development server:

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

Run automated checks:

```bash
npm test       # Runs Vitest suite (tests/platform.test.ts)
npm run lint   # Runs Next.js ESLint checks
```

---

## Build & Deployment Instructions

1. Ensure `.env` (or host environment variables) defines `DATABASE_URL` and a strong `SESSION_SECRET` (>= 16 characters).
2. Ensure Prisma Client is generated and the database schema is pushed:
   ```bash
   npx prisma generate
   npx prisma db push
   ```
3. Build and start the production Next.js server:
   ```bash
   npm run build
   npm run start
   ```

> **Production Note**: Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, and `APP_URL` in production for password recovery and opted-in student appointment emails (`src/lib/mail.ts`). When SMTP is unconfigured, password reset links log to console in development and fail safely in production. SQLite is suited for single-instance deployments; migrate to PostgreSQL before scaling horizontally.

---

## Seeded Demo Accounts (Development Only)

Running `npm run db:seed` (`prisma/seed.ts`) creates the following **development-only** accounts. **Do not enable `ALLOW_DEMO_SEED=true` or keep default seeded credentials in any production environment.**

- **Admin**: `admin@mindcare.ewu.edu.bd` / `AdminMindCare#2026`
- **Counselors**:
  - `farhana.counselor@mindcare.ewu.edu.bd` / `CounselorCare#2026`
  - `tariqul.counselor@mindcare.ewu.edu.bd` / `CounselorCare#2026`
  - `nusrat.counselor@mindcare.ewu.edu.bd` / `CounselorCare#2026`
- **Students**:
  - `ayesha.student@std.ewu.edu.bd` / `StudentCare#2026`
  - `rafiul.student@std.ewu.edu.bd` / `StudentCare#2026`

---

## Detailed Documentation

| Document | Description |
| :--- | :--- |
| [PROJECT_STATUS.md](file:///e:/personal%20projects/EWU-MindCare/PROJECT_STATUS.md) | **Central project progress tracker** (module/feature statuses, bugs, blockers, priorities) |
| [docs/PROJECT_OVERVIEW.md](file:///e:/personal%20projects/EWU-MindCare/docs/PROJECT_OVERVIEW.md) | Vision, problems addressed, objectives, user roles, and modules |
| [docs/SYSTEM_ARCHITECTURE.md](file:///e:/personal%20projects/EWU-MindCare/docs/SYSTEM_ARCHITECTURE.md) | Frontend, backend, database, auth & data-flow architecture with Mermaid diagrams |
| [docs/FEATURE_DOCUMENTATION.md](file:///e:/personal%20projects/EWU-MindCare/docs/FEATURE_DOCUMENTATION.md) | Detailed specification and implementation status of every feature |
| [docs/TECH_STACK.md](file:///e:/personal%20projects/EWU-MindCare/docs/TECH_STACK.md) | Verified languages, frameworks, libraries, versions, and active status |
| [docs/DATABASE_DOCUMENTATION.md](file:///e:/personal%20projects/EWU-MindCare/docs/DATABASE_DOCUMENTATION.md) | Prisma models, fields, keys, indexes, ER diagram, and transactions |
| [docs/API_DOCUMENTATION.md](file:///e:/personal%20projects/EWU-MindCare/docs/API_DOCUMENTATION.md) | Complete REST API endpoint reference |
| [docs/AUTHENTICATION_AND_SECURITY.md](file:///e:/personal%20projects/EWU-MindCare/docs/AUTHENTICATION_AND_SECURITY.md) | Auth, sessions, RBAC, confidentiality, and anonymous privacy model |
| [docs/TESTING_REPORT.md](file:///e:/personal%20projects/EWU-MindCare/docs/TESTING_REPORT.md) | Observed automated test, lint, and type-check results |
| [docs/DEVELOPMENT_LOG.md](file:///e:/personal%20projects/EWU-MindCare/docs/DEVELOPMENT_LOG.md) | Chronological development and maintenance history |
| [docs/TROUBLESHOOTING.md](file:///e:/personal%20projects/EWU-MindCare/docs/TROUBLESHOOTING.md) | Known setup, environment, database, and runtime issues & fixes |
| [docs/FUTURE_IMPROVEMENTS.md](file:///e:/personal%20projects/EWU-MindCare/docs/FUTURE_IMPROVEMENTS.md) | Incomplete features, technical debt, and planned improvements |
| [DESIGN.md](file:///e:/personal%20projects/EWU-MindCare/DESIGN.md) | Official visual palette, typography, button variants, and UI constraints |
| [AGENTS.md](file:///e:/personal%20projects/EWU-MindCare/AGENTS.md) | Mandatory permanent documentation maintenance rules |
