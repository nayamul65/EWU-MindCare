# EWU MindCare — Future Improvements & Known Limitations

This file separates **currently implemented functionality** from **incomplete/partial details, technical debt, and proposed enhancements** identified directly from codebase inspection.

---

## 1. Currently Implemented vs. Not Implemented Scope

### Implemented (Verified in Code)
- Public informational site (`/`, `/about`, `/services`, `/counselors`, `/contact`, `/privacy`) backed by live SQLite data.
- Role-based auth (`STUDENT`, `COUNSELOR`, `ADMIN`) with `bcryptjs`, DB-backed HTTP-only sessions, and password change/reset APIs.
- Student booking with atomic slot claiming, advance notice, same-day rule, max active limit, and student time-overlap prevention.
- Student appointment cancellation (with cutoff rule) and reschedule request workflow.
- Genuine database-unlinked anonymous counseling requests (`studentId = NULL`, `senderId = NULL`) with one-time credentials and HMAC cookie unlock.
- Private appointment and anonymous case messaging with unread counts and in-app notifications.
- Student reviews (1–5 rating + comment + delete) on completed appointments.
- Counselor request queue, appointment lifecycle transitions, overlap-checked availability management, and profile management.
- Admin live overview charts, activity audit log, student/counselor management, confidentiality-preserving appointment monitoring with conflict detection, configurable `SchedulingRule`, and PDF/CSV exports.

### Not Implemented (Outside Current Codebase)
- Real-time WebSocket / Server-Sent Events (SSE) chat or live notification push.
- Built-in video/audio calling for `"ONLINE"` counseling sessions (currently a scheduling mode label only).
- Outbound email / SMTP delivery for password resets (`forgot-password`) or email notifications (`StudentProfile.emailNotifications` toggle is stored in DB with no email sender).
- Admin account provisioning UI/API (admins are seeded only).
- Database-backed versioned Prisma migrations (`prisma/migrations/`).

---

## 2. Known Limitations & Technical Debt

| Area | Observed Limitation / Technical Debt | Relevant File(s) |
| :--- | :--- | :--- |
| **Reschedule Validation** | `PATCH /api/student/appointments/[id]` (`reschedule`) and `PATCH /api/counselor/appointments` (`approve_reschedule`) do not verify `newSlot.mode` compatibility against `appointment.mode`, `minAdvanceBookingHours`, `allowSameDayBooking`, or overlapping student appointments. | `src/app/api/student/appointments/[id]/route.ts`, `src/app/api/counselor/appointments/route.ts` |
| **Email Transport Missing** | Password reset tokens log to dev console (`console.info`) in non-production; `StudentProfile.emailNotifications` has no mailer behind it. | `src/app/api/auth/forgot-password/route.ts`, `prisma/schema.prisma` |
| **Rate Limiting** | Login, registration, password reset, and anonymous case unlock endpoints lack brute-force / rate-limiting controls. | `src/app/api/auth/*`, `src/app/api/student/anonymous/unlock/route.ts` |
| **Counselor Request `close` & `in_review` UI** | `PATCH /api/counselor/requests` supports `"close"` and `"in_review"` for all requests, but `CounselorRequestsClient` only shows `"Mark In Review"` for `PENDING` anonymous requests and has no UI button for `"close"`. | `src/components/counselor/requests-client.tsx`, `src/app/api/counselor/requests/route.ts` |
| **Availability Slot Edit UI** | `PATCH /api/counselor/availability` supports editing `startTime` and `endTime`, whereas the UI modal in `CounselorAvailabilityClient` only exposes editing `mode`. | `src/components/counselor/availability-client.tsx` |
| **Admin Edit Validation** | `PATCH /api/admin/counselors` (`edit`) and `PATCH /api/admin/students` (`edit`) perform ad-hoc trimming rather than full Zod schema validation (e.g., bio min length on counselor edit). | `src/app/api/admin/counselors/route.ts`, `src/app/api/admin/students/route.ts` |
| **Review Rating Aggregation & Display** | `GET /api/student/counselors` fetches `reviews` with `take: 10` before calculating `averageRating` and `reviewCount`, which will undercount/skew if a counselor has >10 reviews. Individual review comments are also not displayed on public/booking views. | `src/app/api/student/counselors/route.ts` |
| **Report Type Differentiation** | `POST /api/admin/reports` persists `reportType` (`OVERVIEW_SUMMARY \| COUNSELOR_ACTIVITY \| BOOKING_TRENDS`) but always builds the same payload; CSV export omits `monthlyTrends` while PDF includes it. | `src/app/api/admin/reports/route.ts` |
| **Session Duration Enforcement** | `SchedulingRule.defaultDurationMinutes` pre-fills the counselor UI input, but `POST /api/counselor/availability` allows arbitrary 15–180 minute durations without policy enforcement or warning. | `src/components/counselor/availability-client.tsx`, `src/app/api/counselor/availability/route.ts` |
| **Prisma Migrations** | Uses `prisma db push` against SQLite without committed migration history under `prisma/migrations/`. | `prisma/schema.prisma`, `package.json` |
| **Test Coverage** | No HTTP API route integration tests or browser E2E tests (Playwright/Cypress); `next build` verification was not part of the test script. | `tests/platform.test.ts` |

---

## 3. Planned / Recommended Improvements

1. **Email Integration (SMTP / Transactional Provider)**: Connect password recovery and `StudentProfile.emailNotifications` to a verified mail provider so reset tokens and appointment updates work in production.
2. **Complete Reschedule Rule Parity**: Enforce `mode`, `minAdvanceBookingHours`, `allowSameDayBooking`, and student time-overlap checks inside student reschedule requests and counselor reschedule approvals.
3. **Rate Limiting & Security Hardening**: Add IP/account rate limiting on `/api/auth/login`, `/api/auth/forgot-password`, and `/api/student/anonymous/unlock`, plus periodic cleanup of expired `Session` and `PasswordResetToken` rows.
4. **Prisma Migration Baseline & PostgreSQL Readiness**: Generate initial Prisma migrations when preparing for multi-instance production deployment, and migrate from SQLite to PostgreSQL if concurrent write volume grows.
5. **Expanded Automated Test Suite**: Add API route handler integration tests (auth boundaries, booking race conditions, admin confidentiality filtering) and E2E browser tests for critical flows.
6. **UI Parity Enhancements**: Expose `close` action on counselor requests, time editing on unbooked availability slots, full-count Prisma `_avg`/`_count` aggregation for counselor ratings, and optional anonymized review snippets.
