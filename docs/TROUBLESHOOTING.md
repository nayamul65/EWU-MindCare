# EWU MindCare — Troubleshooting Guide

This guide documents verified configuration, environment, database, and runtime issues grounded in the actual codebase and environment.

---

## 1. Windows PowerShell Script Execution Policy Blocks `npm` / `npx`

- **Error**:
  `npm : File C:\Program Files\nodejs\npm.ps1 cannot be loaded because running scripts is disabled on this system.` (Same for `npx.ps1`).
- **Root Cause**: Windows PowerShell's default execution policy (`Restricted`) blocks `.ps1` wrapper scripts shipped with Node.js.
- **Solution**:
  - Invoke the `.cmd` wrappers directly in PowerShell:
    ```powershell
    npm.cmd install
    npm.cmd run dev
    npm.cmd test
    npm.cmd run lint
    npx.cmd prisma generate
    npx.cmd prisma db push
    ```
  - Or run local binaries directly from `.\node_modules\.bin\*.cmd` (e.g., `.\node_modules\.bin\tsc.cmd --noEmit`).

---

## 2. Production Startup Fails Without `SESSION_SECRET`

- **Error**:
  `Error: SESSION_SECRET must be configured in production.` (thrown by `getSessionSecret()` in `src/lib/auth.ts`).
- **Root Cause**: In development (`NODE_ENV !== "production"`), `src/lib/auth.ts` falls back to `"ewu-mindcare-dev-fallback-secret-key"`. In production (`NODE_ENV === "production"`), `SESSION_SECRET` must be set and at least **16 characters** long; otherwise HMAC signing/verification for anonymous sessions throws.
- **Solution**: Set a strong random string (>= 16 chars, recommended 32+ bytes) for `SESSION_SECRET` in `.env` or your production environment variables before running `npm run start`.

---

## 3. Password Reset Links Do Not Arrive by Email

- **Symptom**: Submitting `/forgot-password` displays `"If an active account matches that email, password recovery instructions have been issued."`, but no email arrives.
- **Root Cause**: No email/SMTP service is integrated into `src/app/api/auth/forgot-password/route.ts`.
- **Solution**:
  - **In Local Development (`NODE_ENV !== "production"`)**: Check the Next.js server terminal output for:
    `[EWU MindCare Dev] Password reset link for <email>: /reset-password?token=<rawToken>`
    and open that URL in your browser (valid for 30 minutes).
  - **In Production**: Password reset email delivery is not yet implemented; an administrator or future SMTP integration is required.

---

## 4. Prisma / SQLite Database Errors (`dev.db` Missing or Schema Out of Sync)

- **Symptom**: Runtime errors querying Prisma models (e.g., missing table/column or failed test assertions in `tests/platform.test.ts`).
- **Root Cause**:
  1. `DATABASE_URL` in `.env` is missing or points to an uninitialized SQLite path.
  2. `prisma migrate deploy` or `npm run db:seed` was not run after pulling schema changes. Note that `prisma/seed.ts` refuses to seed demo accounts when `NODE_ENV=production` unless `ALLOW_DEMO_SEED=true` and `SEED_ADMIN_PASSWORD` are explicitly set.
- **Solution**:
  1. Verify `.env` contains `DATABASE_URL="file:./dev.db"` (matching `.env.example`).
  2. Run:
     ```bash
     npx prisma generate
     npm run db:migrate:deploy
     npm run db:seed
     ```
  3. Re-run `npm test` to confirm seeded records and DB invariants pass.

---

## 5. Booking Rejected (`400` or `409`) Even When Slots Appear Available

- **Possible Root Causes** (enforced in `src/app/api/student/appointments/route.ts`):
  - **Advance Booking Rule**: Slot `startTime` is sooner than `SchedulingRule.minAdvanceBookingHours` (default `2` hours). Note: `GET /api/student/counselors` already hides slots earlier than `minAdvanceBookingHours`.
  - **Same-Day Booking Disabled**: `SchedulingRule.allowSameDayBooking` is `false` and the slot falls on the current date.
  - **Max Active Bookings Reached**: Student already has >= `SchedulingRule.maxActiveBookingsPerStudent` (default `3`) appointments in `PENDING`, `CONFIRMED`, or `RESCHEDULE_REQUESTED` status.
  - **Mode Mismatch**: Slot `mode` is `"ONLINE"` or `"IN_PERSON"`, not `"EITHER"`, and does not match the selected booking mode.
  - **Student Schedule Overlap**: Student already has another active appointment overlapping `slot.startTime`–`slot.endTime`.
  - **Counselor Not Accepting New**: `CounselorProfile.isAcceptingNew` is `false` or counselor user is deactivated.
- **Solution**: Check Admin -> Scheduling Rules (`/admin/rules`), Counselor -> Profile (`/counselor/profile`), and Student -> My Appointments (`/student/appointments`).

---

## 6. Anonymous Request Submission Blocked (`403`) or Case Cannot Be Reopened

- **Submission Blocked (`403`)**: `SchedulingRule.allowAnonymousRequests` is disabled in `/admin/rules`.
- **Lost Case Code / Passcode**: Because `CounselingRequest.studentId` is stored as `NULL`, lost credentials **cannot** be recovered or matched to an account. A new anonymous case must be submitted.
- **Browser Cookie Missing (`activeCase: null`)**: Anonymous session state uses `ewu_mindcare_anon` cookie (14-day TTL). Clearing browser cookies or switching browsers locks the view; use the **Reopen an Existing Anonymous Case** form on `/student/anonymous` with your Case Code and Passcode.

---

## 7. Deactivated User Immediately Signed Out / `403` on Login

- **Root Cause**: When an admin deactivates a student (`/admin/students`) or counselor (`/admin/counselors`), all rows in `Session` for that `userId` are deleted and `User.isActive` becomes `false`.
- **Solution**: An administrator must reactivate the account from `/admin/students` or `/admin/counselors`.

---

## 8. `next build` / `next dev` Memory Allocation Errors on Windows

- **Error**:
  - During `npm.cmd run build` (`Generating static pages (0/32)`): `FATAL ERROR: Zone Allocation failed - process out of memory` or `FATAL ERROR: NewSpace::EnsureCurrentCapacity Allocation failed - JavaScript heap out of memory` (`Next.js build worker exited with code: 134`).
  - During `npm.cmd run dev` under memory pressure: `RangeError: Failed to allocate memory` (`ERR_MEMORY_ALLOCATION_FAILED`) or `Caching failed for pack`.
- **Root Cause**: On Windows hosts with constrained available RAM or virtual memory commit limits, Next.js 15 parallel static-generation workers and webpack pack caching can exceed available OS commit space. Additionally, running `next build` inside a restricted Windows sandbox can hit `EPERM: operation not permitted, mkdir` in `.next/`.
- **Solution**:
  - `next.config.ts` now enables `experimental: { cpus: 1, webpackMemoryOptimizations: true }` so `next build` avoids spawning parallel static-generation workers that exceed Windows virtual memory commit limits.
  - On severely memory-constrained hosts, you can also cap V8 heap size per process: `NODE_OPTIONS=--max-old-space-size=1024`.
  - If `EPERM` occurs on `.next/` directory creation in a sandboxed terminal, run `next build` outside the sandbox or clear `.next/` before retrying.
