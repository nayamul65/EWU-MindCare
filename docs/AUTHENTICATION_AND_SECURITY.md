# EWU MindCare — Authentication, Security & Privacy

## 1. Registration & Account Provisioning

- **Public Student Registration (`POST /api/auth/register`)**:
  - Strictly hardcodes `role: ROLES.STUDENT` (`"STUDENT"`). It is impossible to self-register as a `COUNSELOR` or `ADMIN`.
  - Validates inputs with `registerSchema` (`src/lib/validation.ts`): email normalized to lowercase, unique `email`, unique `studentIdNumber`, and password policy (minimum 8 characters, at least 1 uppercase letter, 1 lowercase letter, and 1 digit).
- **Counselor Provisioning (`POST /api/admin/counselors`)**:
  - Only `ADMIN` users can create `COUNSELOR` accounts.
- **Administrator Accounts**:
  - Initial admin is seeded (`prisma/seed.ts`); existing `ADMIN` users can provision and activate/deactivate additional `ADMIN` accounts via `/admin/admins` (`POST / PATCH /api/admin/admins`) with Zod validation, `bcryptjs` hashing, `ActivityLog` auditing, and last-active-admin deactivation protection. There is no public self-registration for `ADMIN` or `COUNSELOR`.

---

## 2. Password Security & Recovery

- **Hashing Algorithm**: `bcryptjs` (`hashPassword()` / `verifyPassword()` in `src/lib/auth.ts`) with a salt cost factor of `10`. Plaintext passwords are never persisted.
- **Authenticated Password Change (`PATCH /api/account/password`)**:
  - Requires active session and verifies `currentPassword` against stored `passwordHash` before updating.
- **Password Recovery (`POST /api/auth/forgot-password` & `POST /api/auth/reset-password`)**:
  - Generates a 24-byte (`48` hex chars) random token via `crypto.randomBytes(24)` and stores only its SHA-256 hash (`hashToken()`) in `PasswordResetToken` with a 30-minute expiration.
  - Response to `/api/auth/forgot-password` is generic so attackers cannot enumerate registered emails.
  - Resetting a password runs inside a Prisma transaction that updates `passwordHash`, stamps `usedAt` (preventing token replay), and deletes **all** active `Session` records for that user.
  - **SMTP Transport (`src/lib/mail.ts`)**: Uses `nodemailer` (`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `APP_URL`) to send plain password reset links and appointment status updates (only when `StudentProfile.emailNotifications === true`). Never sends emails for anonymous requests and never includes counseling reasons. When SMTP is unconfigured, dev logs links to `console.info` and production fails safely without revealing email existence.

---

## 3. Session Handling & Logout

- **Token Generation**: `createSession()` generates 32 random bytes (`64` hex chars) via `crypto.randomBytes(32)` and persists only `SHA-256(token)` in `Session.tokenHash` with a **7-day TTL**.
- **Cookie Attributes (`setSessionCookie()`)**:
  - Name: `ewu_mindcare_session`
  - `httpOnly: true` (inaccessible to client-side JavaScript)
  - `sameSite: "lax"`
  - `secure: process.env.NODE_ENV === "production"`
  - `path: "/"`
- **Validation (`getCurrentUser()`)**:
  - Hashes incoming cookie value, fetches `Session` + `User` + profiles, and rejects missing, expired (`expiresAt < now`, deleting expired row), or deactivated (`!user.isActive`) accounts.
- **Logout (`POST /api/auth/logout`)**:
  - Deletes the matching `Session` row from SQLite and clears the `ewu_mindcare_session` cookie.
- **Account Deactivation**:
  - When an admin deactivates a student or counselor (`toggle_active`), all `Session` rows for that user are immediately deleted in a transaction.

---

## 4. Role-Based Access Control (RBAC)

1. **Edge Middleware (`src/middleware.ts`)**:
   - Intercepts `/student/:path*`, `/counselor/:path*`, and `/admin/:path*`.
   - Redirects to `/login?next=<pathname>` if `ewu_mindcare_session` cookie is absent.
2. **Server Component Layouts (`src/app/{student,counselor,admin}/layout.tsx`)**:
   - Call `getCurrentUser()`. Unauthenticated users redirect to `/login`; authenticated users visiting another role's portal redirect to `ROLE_HOME_ROUTES[user.role]`.
3. **API Route Handlers (`requireApiUser(allowedRoles)`)**:
   - Every protected route handler independently validates session authenticity, `isActive`, and exact role membership (`401 Unauthorized` when missing/unauthorized).
   - Resource ownership checks are enforced on every mutation and read (e.g., `appt.studentId === user.studentProfile.id`, `appt.counselorId === user.counselorProfile.id`, `slot.counselorId === user.counselorProfile.id`).
4. **Open Redirect Protection (`src/components/auth/login-form.tsx`)**:
   - Client post-login redirect only honors `nextUrl` when `nextUrl.startsWith("/") && !nextUrl.startsWith("//")`.

---

## 5. Confidentiality & Data Access Restrictions

- **Admin Monitoring Boundary (`GET /api/admin/appointments`)**:
  - Uses explicit Prisma `select` to return schedule times, mode, status, student name/ID, counselor name, and conflict flags—**never** `Appointment.reason`, `CounselingRequest.description`, `counselorNotes`, or `Message` contents.
- **Admin Reporting Boundary (`GET / POST /api/admin/reports`)**:
  - Computes aggregate counts, counselor session counts, open slot counts, average ratings, and monthly totals without exporting individual student names, descriptions, or messages.
- **Messaging Isolation (`src/app/api/messages/route.ts`)**:
  - `ADMIN` is explicitly excluded (`requireApiUser([ROLES.STUDENT, ROLES.COUNSELOR])`).
  - Only the participating student and assigned counselor can read or post in an `Appointment` thread.

---

## 6. Anonymous Counseling Request Architecture & Limitations

### How It Works
1. **Authenticated Submission Gate**: `POST /api/student/anonymous` requires a valid `STUDENT` session (to prevent unauthenticated external spam) and checks `SchedulingRule.allowAnonymousRequests`.
2. **Zero Database Linkage**:
   - `CounselingRequest` is inserted with `studentId: null` and `isAnonymous: true`.
   - Follow-up `Message` rows sent by the student are inserted with `senderId: null` and `senderRole: "ANONYMOUS_STUDENT"`.
   - `ActivityLog` records `actorId: null` and `actorRole: "ANONYMOUS_STUDENT"`.
3. **One-Time Case Credentials**:
   - `generateAnonymousCaseCredentials()` creates `ANON-XXXX-XXXX` (4 random hex bytes) and a random 9-byte `base64url` passcode.
   - Only the `bcryptjs` hash (`anonymousTokenHash`) is stored; the plaintext passcode is returned once in the `201` response.
4. **HMAC-Signed Anonymous Session Cookie (`ewu_mindcare_anon`)**:
   - Signed with `SESSION_SECRET` (or dev fallback key when `NODE_ENV !== "production"`; throws in production if `SESSION_SECRET` is missing or < 16 chars) using HMAC-SHA256 and verified via `crypto.timingSafeEqual` with a **14-day TTL**.
   - Allows reopening via `POST /api/student/anonymous/unlock` and reading/replying to the specific `requestId`.

### Role-Based Visibility Matrix (Privacy Model)

| Role | What This Role Can See | What This Role Cannot See |
| :--- | :--- | :--- |
| **Student (`STUDENT`)** | Own profile, own appointments, own standard & unlocked anonymous threads (`ewu_mindcare_anon`), own reviews, public counselor profiles/slots/recent feedback. | Other students' profiles, appointments, messages, reviews, or notifications; admin audit logs. |
| **Counselor (`COUNSELOR`)** | Assigned appointments (with student name/ID), assigned standard & anonymous requests (`studentLabel = "Anonymous Student (ANON-...)"`), own slots, own messages. | Unassigned counselors' schedules/requests; the student identity behind any anonymous case (`studentId = NULL`, `senderId = NULL`). |
| **Administrator (`ADMIN`)** | Aggregate KPIs, student/counselor account metadata, appointment operational metadata (times, mode, status, overlap flags), `ActivityLog` (`actorId = NULL` for anonymous actions), aggregate PDF/CSV reports. | `Appointment.reason`, `CounselingRequest.description`, `counselorNotes`, private `Message` bodies, or the student identity behind anonymous cases. |

### Documented Honest Limitations
- **Not a Clinical / HIPAA Record System**: EWU MindCare is a campus scheduling and support portal, not a clinical EHR; it makes no claim of legal/clinical privilege beyond application-level access controls.
- **Unrecoverable Lost Passcodes**: Because `studentId` is `NULL`, MindCare cannot recover or re-link a case if the student loses their `caseCode` or `passcode`.
- **Self-Identification in Free Text**: If a student writes their name, student ID, or phone number inside `topic`, `description`, or `Message.body`, counselors will see that text.
- **Infrastructure Metadata**: Standard HTTP server/network logs (IP addresses, request timestamps) outside the application database are not anonymized by application-layer database separation.
- **In-Memory Rate Limiting**: `src/lib/rate-limit.ts` enforces fixed-window rate limits (keyed by client IP + identifier) on `POST /api/auth/login` (25/IP, 10/IP+email per 15 min), `POST /api/auth/forgot-password` (15/IP, 5/IP+email per 15 min), and `POST /api/student/anonymous/unlock` (20/IP, 10/IP+caseCode per 15 min), returning HTTP `429` with `Retry-After`. **Limitation**: In-memory buckets reset on server restart and do not share state across multiple server instances.
- **Upload Magic-Byte Verification**: `POST /api/admin/slideshow/upload` validates JPEG/PNG/WebP magic bytes (`src/lib/upload.ts`) in addition to MIME type and the 5 MB limit.
- **Non-Emergency Scope**: Clearly disclosed on `/`, `/privacy`, `/contact`, and `/student/anonymous`.

---

## 7. Secrets & Environment Hygiene

- Required environment variables (`.env.example`):
  - `DATABASE_URL`
  - `SESSION_SECRET` (must be >= 16 characters in production; enforced in `getSessionSecret()`).
  - `NEXT_PUBLIC_APP_NAME`
- Never commit `.env`, `.env.local`, or local SQLite database files (`prisma/dev.db`, `prisma/dev.db-journal`), all of which are excluded in `.gitignore`.
