# EWU MindCare — Project Status & Progress Tracker

**Last Updated**: 2026-12-02  
**Overall Project Status**: `PARTIALLY COMPLETED` (Core full-stack MVP complete across Public, Student, Counselor, and Admin portals with versioned Prisma migrations and SMTP mail transport, verified via Vitest 25/25, ESLint, TypeScript, and `next build`; E2E browser testing and real-time push remain future work)

---

## Status Legend

- `NOT STARTED` — Not yet implemented in the codebase.
- `IN PROGRESS` — Currently under active development.
- `PARTIALLY COMPLETED` — Core path or UI/API exists, but validation, integration, or production completeness has documented gaps.
- `COMPLETED` — Implemented end-to-end (UI, API, database, validation, and role enforcement) and verified in code; unit/lint/type checks pass where applicable.
- `BLOCKED` — Cannot proceed due to an unresolved dependency, environment issue, or external constraint.

---

## 1. Overall Completion Summary

| Module | `COMPLETED` | `PARTIALLY COMPLETED` | `IN PROGRESS` | `NOT STARTED` | `BLOCKED` | Module Status |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| Public Website & Directory | 3 | 0 | 0 | 0 | 0 | `COMPLETED` |
| Authentication & Security | 5 | 0 | 0 | 0 | 0 | `COMPLETED` |
| Student Portal | 6 | 0 | 0 | 0 | 0 | `COMPLETED` |
| Counselor Portal | 5 | 0 | 0 | 0 | 0 | `COMPLETED` |
| Admin Portal & Reporting | 8 | 0 | 0 | 0 | 0 | `COMPLETED` |
| Infrastructure, Comms & QA | 3 | 0 | 0 | 1 | 0 | `PARTIALLY COMPLETED` |
| **Total** | **27** | **0** | **0** | **1** | **0** | **`PARTIALLY COMPLETED`** |

---

## 2. Module & Feature Status Breakdown

### 2.1 Public Website & Counselor Directory

| Feature | Status | Code / Verification Notes |
| :--- | :--- | :--- |
| Public Pages (`/about`, `/services`, `/contact`, `/privacy`) | `COMPLETED` | Server Components (`dynamic = "force-dynamic"`) backed by live `SchedulingRule` and `CounselorProfile` queries. |
| Live Counselor Directory (`/counselors`) | `COMPLETED` | Displays active counselors, specializations, full-review average ratings, and upcoming unbooked slots from SQLite. |
| Visual Homepage & Dynamic Hero Slideshow (`/`, `HeroSlideshow`) | `COMPLETED` | High-contrast photography carousel (5.5s autoplay, hover/focus pause, prev/next, pagination, reduced-motion), 3 service shortcuts, short About, counselor preview, 3-step guide, and appointment CTA. Fetches active `HeroSlide` records from SQLite. |

### 2.2 Authentication & Security

| Feature | Status | Code / Verification Notes |
| :--- | :--- | :--- |
| Student Self-Registration (`/register`, `POST /api/auth/register`) | `COMPLETED` | Strictly assigns `STUDENT` role, checks email & `studentIdNumber` uniqueness, hashes passwords with `bcryptjs`, and creates DB session. |
| Login, Logout & DB Sessions (`/login`, `/api/auth/login`, `/logout`, `/me`) | `COMPLETED` | `bcryptjs` verification, SHA-256 session tokens, `isActive` check, open-redirect guard, edge `src/middleware.ts` + layout/API role guards. |
| Authenticated Password Change (`PATCH /api/account/password`) | `COMPLETED` | Verifies current password before updating `passwordHash` and logging `PASSWORD_CHANGED`. |
| Password Recovery (`/forgot-password`, `/reset-password`) | `COMPLETED` | Token generation, 30-min expiry, single-use `usedAt`, session revocation, and SMTP dispatch via `src/lib/mail.ts` (`nodemailer`), with safe dev console fallback when SMTP is unconfigured. |
| Auth & Unlock Rate Limiting | `COMPLETED` | In-memory fixed-window rate limiter (`src/lib/rate-limit.ts`) enforced on `/api/auth/login`, `/api/auth/forgot-password`, and `/api/student/anonymous/unlock` returning HTTP `429` + `Retry-After` (resets on restart; single-instance). |

### 2.3 Student Portal (`/student/*`)

| Feature | Status | Code / Verification Notes |
| :--- | :--- | :--- |
| Student Overview & In-App Notifications (`/student`, `/api/notifications`) | `COMPLETED` | Live KPI cards, upcoming session summary, recent activity, and read/dismiss notification panel. |
| Appointment Booking (`/student/book`, `POST /api/student/appointments`) | `COMPLETED` | Enforces `maxActiveBookingsPerStudent`, `minAdvanceBookingHours`, `allowSameDayBooking`, mode match, student overlap check, and atomic slot claim inside `prisma.$transaction`. |
| Appointment Cancellation (`/student/appointments`, `PATCH action: "cancel"`) | `COMPLETED` | Enforces `cancellationCutoffHours` for `CONFIRMED` bookings, releases `AvailabilitySlot`, and closes linked `CounselingRequest`. |
| Appointment Rescheduling (`/student/appointments`, `PATCH action: "reschedule"`) | `COMPLETED` | Uses shared `validateSlotForStudent()` (`src/lib/scheduling.ts`) enforcing `mode` compatibility, `minAdvanceBookingHours`, `allowSameDayBooking`, and student time-overlap checks. |
| Anonymous Counseling Requests & Unlock (`/student/anonymous`) | `COMPLETED` | Enforces `studentId = NULL` and `senderId = NULL` in SQLite, issues one-time `ANON-XXXX-XXXX` + passcode, sets HMAC cookie; verified in `tests/platform.test.ts`. |
| Student Private Messaging (`/student/messages`, `/api/messages`) | `COMPLETED` | Role-isolated appointment threads with unread counts and auto-read; uses HTTP fetch rather than real-time push. (Anonymous case threads are accessed via `/student/anonymous`.) |
| Student Session Reviews (`/student/reviews`, `/api/student/reviews`) | `COMPLETED` | Create/list/delete reviews for `COMPLETED` appointments works; `/api/student/counselors` aggregates full `averageRating`/`reviewCount` via `groupBy` and surfaces recent written feedback on `/counselors` and `/student/book`. |
| Student Profile & Preferences (`/student/profile`, `PATCH /api/student/profile`) | `COMPLETED` | Profile and emergency contact fields persist cleanly, and `emailNotifications` controls appointment update email dispatch via `src/lib/mail.ts`. |

### 2.4 Counselor Portal (`/counselor/*`)

| Feature | Status | Code / Verification Notes |
| :--- | :--- | :--- |
| Counselor Overview & Notifications (`/counselor`) | `COMPLETED` | Live counts, today's schedule, recent student/anonymous messages, and notifications panel. |
| Counseling Requests Queue (`/counselor/requests`, `/api/counselor/requests`) | `COMPLETED` | `accept`, `reject`, `in_review` (all `PENDING` requests), and `close` (with confirmation modal) all work in UI and API. |
| Counselor Appointment Management (`/counselor/appointments`) | `COMPLETED` | `confirm`, `complete`, `cancel`, `decline_reschedule`, and `approve_reschedule` all work; `approve_reschedule` uses `validateSlotForStudent()` and atomic `updateMany` slot swap inside `prisma.$transaction`. |
| Availability Slot Management (`/counselor/availability`) | `COMPLETED` | Slot creation, deletion, and full editing (`startTime`, `endTime`, `mode`) on unbooked slots work with past-time and overlap validation. |
| Counselor Messaging (`/counselor/messages`, `/api/messages`) | `COMPLETED` | Supports both standard `APPOINTMENT` threads and `ANONYMOUS_REQUEST` threads with unread indicators. |
| Counselor Profile Settings (`/counselor/profile`, `PATCH /api/counselor/profile`) | `COMPLETED` | Updates profile details, `isAcceptingNew` toggle, and local SVG avatar selection. |

### 2.5 Admin Portal (`/admin/*`)

| Feature | Status | Code / Verification Notes |
| :--- | :--- | :--- |
| Admin Overview, Charts & Audit Log (`/admin`) | `COMPLETED` | Real-time KPIs, appointment status & counselor workload bars, and `ActivityLog` table. |
| Student Account Governance (`/admin/students`, `/api/admin/students`) | `COMPLETED` | Search, status filter, edit name/dept/semester, and activate/deactivate with immediate `Session` revocation. |
| Counselor Provisioning & Governance (`/admin/counselors`, `/api/admin/counselors`) | `COMPLETED` | Create counselor (`adminCreateCounselorSchema`), edit profile, and activate/deactivate with session revocation. |
| Confidentiality-Preserving Appointment Monitoring (`/admin/appointments`) | `COMPLETED` | Date/counselor/status filters + active overlap conflict detection; excludes confidential `reason` and `messages`. |
| Scheduling Rules & Campus Contact Settings (`/admin/rules`) | `COMPLETED` | Updates singleton `SchedulingRule` (`"default"`) and surfaces future overlapping slot conflicts. |
| Hero Slideshow Management (`/admin/slideshow`) | `COMPLETED` | Upload images (<=5MB JPEG/PNG/WebP), create/edit slides, live modal preview, active/inactive toggle, atomic drag/reorder transaction, and publication scheduling. |
| Operational Reports & PDF/CSV Export (`/admin/reports`, `src/lib/pdf.ts`) | `COMPLETED` | Live metrics, `reportType`-specific PDF (`pdf-lib`) & CSV (`buildCsvForReport`, including `monthlyTrends`), date-range filtering, and `Report` history all work without exposing PII. |
| Admin Account Provisioning (`/admin/admins`, `/api/admin/admins`) | `COMPLETED` | Existing admins can list, provision (`adminCreateAdminSchema`, `bcryptjs`), and toggle active status with session revocation and last-active-admin protection. |

### 2.6 Infrastructure, Communications & Quality Assurance

| Feature | Status | Code / Verification Notes |
| :--- | :--- | :--- |
| Automated Testing & Production Build | `COMPLETED` | 25/25 Vitest tests (`platform.test.ts`, `auth-privacy.test.ts`, `admin-messaging-slideshow.test.ts`, `seed-mail.test.ts`), `next lint`, `tsc --noEmit`, and `next build` pass on 2026-12-02. E2E browser tests remain future work. |
| Outbound Email / SMTP Service | `COMPLETED` | `nodemailer` SMTP transport in `src/lib/mail.ts` for password resets and opted-in student appointment updates (non-blocking on failure, never emails anonymous cases). |
| Real-Time Messaging (WebSockets / SSE) & Video Calling | `NOT STARTED` | Messaging uses manual/action-triggered HTTP fetches; `"ONLINE"` mode is scheduling metadata only. |
| Versioned Database Migrations (`prisma/migrations/`) | `COMPLETED` | Baseline migration `20261202000000_init` created and baselined on `prisma/dev.db`; verified from zero on fresh SQLite DB. |

---

## 3. Known Bugs, Gaps & Blockers

- **Active Blockers (`BLOCKED`)**: **None.**
- **Known Bugs & Technical Gaps**:
  1. **No Email Delivery Backend**: Password reset tokens in `/api/auth/forgot-password` cannot reach users in production (`NODE_ENV === "production"`), and `StudentProfile.emailNotifications` has no mailer.
  2. **In-Memory Rate Limiter Scope**: `src/lib/rate-limit.ts` is per-process and resets on server restart; multi-instance deployments would need a shared store (e.g., Redis).
  3. **Review Comments Not Surfaced in Public/Booking UIs**: `GET /api/student/counselors` now aggregates full `averageRating` and `reviewCount` via `prisma.review.groupBy`, though individual written review comments are not displayed on public/booking pages.
  4. **Windows PowerShell Script Policy**: Running `npm` / `npx` directly in restricted Windows PowerShell environments fails on `npm.ps1` / `npx.ps1`; `npm.cmd` / `npx.cmd` works (documented in [docs/TROUBLESHOOTING.md](file:///e:/personal%20projects/EWU-MindCare/docs/TROUBLESHOOTING.md)).

---

## 4. Next Development Priorities

1. **Fix Reschedule Validation Parity**: Enforce `mode` compatibility, advance notice / same-day rules, and student time-overlap checks in both student reschedule requests and counselor reschedule approvals.
2. **Integrate Email / SMTP Provider**: Wire `/api/auth/forgot-password` and `StudentProfile.emailNotifications` to a real email transport so password recovery and notifications work in production.
3. **Verify Production Build & Expand Automated Tests**: Run and record `npm run build`, add HTTP route integration tests for auth/RBAC/booking/admin confidentiality, and add E2E tests for critical portal journeys.
4. **Add Auth Rate Limiting & Admin Edit Schemas**: Protect login, forgot-password, and anonymous unlock endpoints against brute-force attempts, and apply Zod validation to admin `PATCH` edit routes.
5. **Resolve UI/API Parity Items**: Add counselor `close` request button, full slot time editing in `/counselor/availability`, full-table Prisma `_avg`/`_count` rating aggregation in `/api/student/counselors`, and `reportType`-specific PDF/CSV sections.
6. **Initialize Versioned Prisma Migrations**: Establish baseline migration files under `prisma/migrations/` prior to production deployment.
