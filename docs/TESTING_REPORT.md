# EWU MindCare — Testing Report

All results recorded below were directly observed by executing commands against the current repository state on **2026-11-30**.

---

## 1. Automated Verification Summary

| Check / Suite | Command Executed | Scope | Result | Date |
| :--- | :--- | :--- | :--- | :--- |
| **Unit & Integration Suite (`Vitest`)** | `npm.cmd test` (`vitest run`) | `tests/platform.test.ts` (8 tests across 4 describe blocks) | **PASSED** (8/8 tests, 14.89s) | 2026-11-30 |
| **ESLint (`next lint`)** | `npm.cmd run lint` | Entire TypeScript/Next.js codebase (`eslint.config.mjs`) | **PASSED** (0 warnings, 0 errors) | 2026-11-30 |
| **TypeScript Type Check** | `.\node_modules\.bin\tsc.cmd --noEmit` | Strict TS check (`tsconfig.json`) | **PASSED** (exit code 0) | 2026-11-30 |
| **Production Build (`next build`)** | `npm.cmd run build` | Full Next.js production bundle & route compilation | **PASSED** (32/32 routes compiled, 0 errors) | 2026-11-30 |
| **End-to-End / Browser UI Tests** | None configured in repository | Live browser workflows across Public/Student/Counselor/Admin UIs | **NOT TESTED** | — |

---

## 2. Detailed Automated Test Cases (`tests/platform.test.ts`)

| Test Name | Feature Tested | Testing Procedure | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `hashes passwords securely and never stores plaintext` | Password Hashing (`src/lib/auth.ts`) | Hash `"StudentCare#2026"` with `hashPassword()`, assert bcrypt `$2` prefix, verify match for correct password and mismatch for `"WrongPass123"`. | Valid bcrypt hash returned; matching succeeds; wrong password fails. | Hash started with `$2`, `verifyPassword` returned `true` for match and `false` for mismatch (`1286ms`). | **PASS** |
| `signs and verifies anonymous session tokens and rejects tampering` | Anonymous HMAC Cookie Token (`src/lib/auth.ts`) | Sign `("req_123", "ANON-AB12-CD34")` via `signAnonymousSession()`, verify payload, then tamper last 2 characters and verify again. | Valid token decodes `{ requestId, caseCode }`; tampered token returns `null`. | Decoded exact object; tampered token returned `null`. | **PASS** |
| `validates registration and booking inputs with Zod` | Input Validation (`src/lib/validation.ts`) | Run `registerSchema.safeParse` with weak password `"weak"` and `bookAppointmentSchema.safeParse` with 5-char reason `"short"`. | Both `safeParse` calls return `success: false`. | Both rejected invalid payloads (`success === false`). | **PASS** |
| `generates a valid PDF binary from real summary payload` | PDF Report Generation (`src/lib/pdf.ts`) | Call `generateSummaryPdf()` with a sample `ReportSummaryPayload`, check byte length > 500 and `%PDF-` magic header. | Non-empty binary buffer starting with `%PDF-`. | Returned valid PDF bytes (`>500` bytes) starting with `%PDF-`. | **PASS** |
| `contains seeded users, counselors, slots, appointments, and rules` | Database Seed Integrity (`prisma/dev.db`) | Query live counts via Prisma (`user`, `counselorProfile`, `availabilitySlot`, `appointment`, `schedulingRule` `"default"`). | `users >= 6`, `counselors >= 3`, `slots >= 10`, `appointments >= 4`, `rules != null`. | All seeded counts and default rule satisfied assertions against `prisma/dev.db`. | **PASS** |
| `enforces zero identity linkage in DB for anonymous requests and messages` | Anonymous DB Privacy Invariant | Create `CounselingRequest` (`studentId: null`, `isAnonymous: true`) and `Message` (`senderId: null`, `senderRole: "ANONYMOUS_STUDENT"`), assert both remain `null`, then delete test record. | `created.studentId === null` and `msg.senderId === null`. | Both fields verified `null` in SQLite and cleaned up (`478ms`). | **PASS** |
| `validates hero slide input with Zod` | Hero Slide Validation (`src/lib/validation.ts`) | Parse valid slide object and invalid slide (short title/description, empty image/alt) using `heroSlideSchema.safeParse`. | Valid payload passes with numeric `displayOrder` coercion; invalid payload fails with descriptive errors. | Valid returned `success: true` (`displayOrder: 1`); invalid returned `success: false`. | **PASS** |
| `stores and queries active dynamic hero slides in database in order` | Hero Slide DB Storage & Querying (`HeroSlide`) | Query `prisma.heroSlide.findMany({ where: { isActive: true }, orderBy: { displayOrder: "asc" } })`, assert count >= 4 and ascending order. | At least 4 slides returned, each with non-empty static/uploaded image path and non-decreasing display order. | 4 slides retrieved in ascending `displayOrder` (1 to 4) with valid image paths. | **PASS** |

---

## 3. Known Testing Gaps & Issues

1. **No API Route HTTP Integration Tests**: `tests/platform.test.ts` tests library helpers (`auth.ts`, `validation.ts`, `pdf.ts`) and Prisma models directly, but does not invoke HTTP route handlers (`POST /api/student/appointments`, `PATCH /api/counselor/appointments`, `/api/messages`, `/api/admin/*`) end-to-end.
2. **No Browser / E2E Test Suite**: Playwright or Cypress is not installed; client components (`src/components/**`) and `src/middleware.ts` redirect behavior have not been verified by automated browser tests.
3. **Reschedule Validation Gap Identified by Code Inspection**: `PATCH /api/student/appointments/[id]` (`action: "reschedule"`) and `PATCH /api/counselor/appointments` (`action: "approve_reschedule"`) lack tests and currently do not check slot mode compatibility or student appointment overlap (see [FUTURE_IMPROVEMENTS.md](file:///e:/personal%20projects/EWU-MindCare/docs/FUTURE_IMPROVEMENTS.md)).
4. **Deprecation Warning in `npm run lint`**: `next lint` outputs a notice that `next lint` is deprecated and will be removed in Next.js 16 (no warnings or errors in actual lint output).
