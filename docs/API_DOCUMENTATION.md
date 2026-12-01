# EWU MindCare — API Documentation

All endpoints are Next.js App Router Route Handlers located under `src/app/api/`. All JSON endpoints return `{ error: string }` on non-2xx responses unless otherwise noted.

---

## 1. Authentication & Account Endpoints

### `POST /api/auth/register`
- **File**: `src/app/api/auth/register/route.ts`
- **Purpose**: Publicly registers a new `STUDENT` account and signs the user in.
- **Auth / Role**: Public (unauthenticated). Strictly forces `role = "STUDENT"`.
- **Request Body (`registerSchema`)**:
  ```json
  {
    "fullName": "string (2-100)",
    "email": "string (email, lowercased)",
    "studentIdNumber": "string (4-30)",
    "department": "string (2-80)",
    "semester": "string (2-40)",
    "phone": "string (optional, max 25)",
    "password": "string (8-100, upper+lower+number)",
    "confirmPassword": "string (must match password)"
  }
  ```
- **Responses**:
  - `201 Created`: `{ user: { id, email, fullName, role }, redirectTo: "/student" }` + sets `ewu_mindcare_session` cookie.
  - `400 Bad Request`: Validation error.
  - `409 Conflict`: Email or `studentIdNumber` already exists.
  - `500 Internal Server Error`: Unexpected DB/server failure.
- **Database Operations**: Checks uniqueness on `User.email` and `StudentProfile.studentIdNumber`, creates `User` + nested `StudentProfile`, creates `Session`, logs `STUDENT_REGISTERED` in `ActivityLog`.

### `POST /api/auth/login`
- **File**: `src/app/api/auth/login/route.ts`
- **Purpose**: Authenticates any active user (`STUDENT`, `COUNSELOR`, `ADMIN`) and issues an HTTP-only session cookie.
- **Auth / Role**: Public.
- **Request Body (`loginSchema`)**: `{ "email": "string", "password": "string" }`
- **Responses**:
  - `200 OK`: `{ user: { id, email, fullName, role }, redirectTo }` + sets `ewu_mindcare_session` cookie.
  - `400 Bad Request`: Validation failure.
  - `401 Unauthorized`: Invalid email or password.
  - `403 Forbidden`: Account is deactivated (`isActive = false`).
  - `429 Too Many Requests`: Rate limit exceeded (IP + email, `Retry-After` header).
- **Database Operations**: Reads `User`, creates `Session`.

### `POST /api/auth/logout`
- **File**: `src/app/api/auth/logout/route.ts`
- **Purpose**: Revokes the current session in the database and deletes `ewu_mindcare_session`.
- **Auth / Role**: Any (no-op if not signed in).
- **Responses**: `200 OK`: `{ ok: true }`.
- **Database Operations**: Deletes matching `Session` by SHA-256 `tokenHash`.

### `GET /api/auth/me`
- **File**: `src/app/api/auth/me/route.ts`
- **Purpose**: Returns the currently authenticated user and attached `studentProfile` / `counselorProfile`.
- **Auth / Role**: Authenticated user.
- **Responses**: `200 OK`: `{ user }` | `401 Unauthorized`.

### `POST /api/auth/forgot-password`
- **File**: `src/app/api/auth/forgot-password/route.ts`
- **Purpose**: Issues a 30-minute `PasswordResetToken` for active accounts without revealing whether the email exists. (In non-production, logs the `/reset-password?token=...` link to server console.)
- **Auth / Role**: Public.
- **Request Body (`forgotPasswordSchema`)**: `{ "email": "string" }`
- **Responses**:
  - `200 OK`: `{ message: "If an active account matches that email, password recovery instructions have been issued." }`
  - `400 Bad Request` / `500 Internal Server Error`.
- **Database Operations**: Reads `User`, inserts `PasswordResetToken` (SHA-256 hash), logs `PASSWORD_RESET_REQUESTED` in `ActivityLog`.

### `POST /api/auth/reset-password`
- **File**: `src/app/api/auth/reset-password/route.ts`
- **Purpose**: Validates an unexpired, unused reset token, updates password, and revokes all user sessions.
- **Auth / Role**: Public (token-authenticated).
- **Request Body (`resetPasswordSchema`)**: `{ "token": "string", "password": "string", "confirmPassword": "string" }`
- **Responses**:
  - `200 OK`: `{ message: "Your password has been updated. You can now sign in." }`
  - `400 Bad Request`: Validation error or invalid/expired/used token.
- **Database Operations**: Transaction updating `User.passwordHash`, `PasswordResetToken.usedAt`, and deleting all `Session` rows for `userId`; logs `PASSWORD_RESET_COMPLETED`.

### `PATCH /api/account/password`
- **File**: `src/app/api/account/password/route.ts`
- **Purpose**: Changes password for the currently signed-in user after verifying current password.
- **Auth / Role**: Any authenticated active role.
- **Request Body (`changePasswordSchema`)**: `{ "currentPassword": "string", "newPassword": "string", "confirmPassword": "string" }`
- **Responses**: `200 OK`: `{ ok: true }` | `400` | `401` | `404`.
- **Database Operations**: Updates `User.passwordHash`, logs `PASSWORD_CHANGED`.

---

## 2. Shared Messaging & Notification Endpoints

### `GET /api/messages`
- **File**: `src/app/api/messages/route.ts`
- **Purpose**:
  - With `?appointmentId=<id>`: Returns messages in that appointment thread and marks opposite-role messages as read.
  - With `?counselingRequestId=<id>`: Returns messages in that request thread (for anonymous cases, student must hold valid `ewu_mindcare_anon` cookie matching `requestId`) and marks opposite-role messages as read.
  - Without query params: Returns thread summaries (`APPOINTMENT` threads for students; `APPOINTMENT` + `ANONYMOUS_REQUEST` threads for counselors).
- **Auth / Role**: `STUDENT` or `COUNSELOR` (`requireApiUser([ROLES.STUDENT, ROLES.COUNSELOR])`).
- **Responses**: `200 OK`: `{ messages }` or `{ threads }` | `401` | `403` | `404`.

### `POST /api/messages`
- **File**: `src/app/api/messages/route.ts`
- **Purpose**: Sends a message into an `Appointment` thread or `CounselingRequest` (anonymous) thread.
- **Auth / Role**: `STUDENT` or `COUNSELOR`. Anonymous student replies require matching `ewu_mindcare_anon` cookie and store `senderId: null`, `senderRole: "ANONYMOUS_STUDENT"`.
- **Request Body (`messageSchema`)**: `{ "appointmentId"?: "string|null", "counselingRequestId"?: "string|null", "body": "string (1-2000)" }`
- **Responses**: `201 Created`: `{ message }` | `400` | `401` | `403` | `404`.
- **Database Operations**: Creates `Message` and creates recipient `Notification` (for appointment messages and anonymous student replies to counselor).

### `GET /api/notifications`
- **File**: `src/app/api/notifications/route.ts`
- **Purpose**: Lists the 25 most recent notifications for the authenticated user.
- **Auth / Role**: Any authenticated active user.
- **Responses**: `200 OK`: `{ notifications }` | `401`.

### `PATCH /api/notifications`
- **File**: `src/app/api/notifications/route.ts`
- **Purpose**: Marks a single notification (`{ id }`) or all unread notifications (`{}`) as read for the authenticated user.
- **Auth / Role**: Any authenticated active user.
- **Responses**: `200 OK`: `{ ok: true }` | `401`.

---

## 3. Student Endpoints

### `GET /api/student/counselors`
- **File**: `src/app/api/student/counselors/route.ts`
- **Purpose**: Lists active counselors, up to 40 future unbooked active `AvailabilitySlot` records meeting `minAdvanceBookingHours`, full-table `averageRating` and `reviewCount` (via `prisma.review.groupBy`), up to 3 `recentReviews` (respecting `isAnonymousDisplay`), and `SchedulingRule`.
- **Auth / Role**: Public/unauthenticated (`GET` returns public counselor directory info and open slots).
- **Responses**: `200 OK`: `{ counselors, rules }`.

### `GET /api/student/appointments`
- **File**: `src/app/api/student/appointments/route.ts`
- **Purpose**: Lists all appointments belonging to the logged-in student with counselor info and linked review summary.
- **Auth / Role**: `STUDENT` with `studentProfile`.
- **Responses**: `200 OK`: `{ appointments }` | `401`.

### `POST /api/student/appointments`
- **File**: `src/app/api/student/appointments/route.ts`
- **Purpose**: Atomically books an open `AvailabilitySlot`, creating a linked `CounselingRequest` (`PENDING`) and `Appointment` (`PENDING`).
- **Auth / Role**: `STUDENT` with `studentProfile`.
- **Request Body (`bookAppointmentSchema`)**: `{ "counselorId": "string", "slotId": "string", "mode": "IN_PERSON|ONLINE", "reason": "string (10-1000)" }`
- **Enforced Rules**: `maxActiveBookingsPerStudent`, `isAcceptingNew`, slot `mode` compatibility, `minAdvanceBookingHours`, `allowSameDayBooking`, student overlapping active appointments, atomic `isBooked` claim.
- **Responses**: `201 Created`: `{ appointment }` | `400` | `401` | `404` | `409 Conflict` | `500`.

### `PATCH /api/student/appointments/[id]`
- **File**: `src/app/api/student/appointments/[id]/route.ts`
- **Purpose**: Cancels an appointment (`action: "cancel"`) or requests a reschedule (`action: "reschedule"`).
- **Auth / Role**: `STUDENT` owning the appointment.
- **Request Body**:
  - Cancel (`cancelAppointmentSchema`): `{ "action": "cancel", "reason": "string (5-500)" }`
  - Reschedule (`rescheduleAppointmentSchema`): `{ "action": "reschedule", "newSlotId": "string", "reason": "string (5-500)" }`
- **Enforced Rules**: Cancel enforces `cancellationCutoffHours` when `status === "CONFIRMED"`, frees `AvailabilitySlot` (`isBooked = false`), closes linked `CounselingRequest`. Reschedule validates via `validateSlotForStudent()` (`mode` compatibility, `minAdvanceBookingHours`, `allowSameDayBooking`, student overlap excluding current appointment, and slot availability) before moving status to `RESCHEDULE_REQUESTED`.
- **Responses**: `200 OK`: `{ ok: true }` | `400` | `401` | `404` | `409`.

### `GET /api/student/anonymous`
- **File**: `src/app/api/student/anonymous/route.ts`
- **Purpose**: Reads the currently unlocked anonymous case using the HMAC-signed `ewu_mindcare_anon` cookie.
- **Auth / Role**: `STUDENT`.
- **Responses**: `200 OK`: `{ activeCase: ... | null }` | `401`.

### `POST /api/student/anonymous`
- **File**: `src/app/api/student/anonymous/route.ts`
- **Purpose**: Creates an identity-unlinked anonymous `CounselingRequest` (`studentId = null`), generates `ANON-XXXX-XXXX` + random passcode, hashes passcode with `bcryptjs`, sets `ewu_mindcare_anon` cookie, and returns one-time credentials.
- **Auth / Role**: `STUDENT` (and requires `SchedulingRule.allowAnonymousRequests === true`).
- **Request Body (`anonymousRequestSchema`)**: `{ "counselorId"?: "string|null", "topic": "string (4-120)", "urgency": "ROUTINE|MODERATE|PRIORITY", "preferredMode": "IN_PERSON|ONLINE", "description": "string (15-2000)" }`
- **Responses**: `201 Created`: `{ caseCode, passcode, requestId }` | `400` | `401` | `403` | `500`.

### `POST /api/student/anonymous/unlock`
- **File**: `src/app/api/student/anonymous/unlock/route.ts`
- **Purpose**: Verifies `caseCode` + `passcode` against `anonymousTokenHash` and sets `ewu_mindcare_anon` cookie for thread access.
- **Auth / Role**: `STUDENT`.
- **Request Body (`unlockAnonymousSchema`)**: `{ "caseCode": "string", "passcode": "string" }`
- **Responses**: `200 OK`: `{ ok: true, caseCode }` | `400` | `401`.

### `PATCH /api/student/profile`
- **File**: `src/app/api/student/profile/route.ts`
- **Purpose**: Updates student `fullName` and `StudentProfile` fields (`department`, `semester`, `phone`, `emergencyContactName`, `emergencyContactRelation`, `preferredLanguage`, `emailNotifications`).
- **Auth / Role**: `STUDENT` with `studentProfile`.
- **Responses**: `200 OK`: `{ ok: true }` | `400` | `401`.

### `GET / POST / DELETE /api/student/reviews`
- **File**: `src/app/api/student/reviews/route.ts`
- **Purpose**:
  - `GET`: Lists student's submitted reviews and `COMPLETED` appointments without a review.
  - `POST` (`reviewSchema`): Submits a rating (`1-5`), `comment` (5–1000 chars), and `isAnonymousDisplay` for a `COMPLETED` appointment owned by the student.
  - `DELETE` (`?id=<reviewId>`): Deletes a review owned by the student.
- **Auth / Role**: `STUDENT` with `studentProfile`.
- **Responses**: `200` / `201` | `400` | `401` | `404` | `409 Conflict` (duplicate review).

---

## 4. Counselor Endpoints

### `GET /api/counselor/requests`
- **File**: `src/app/api/counselor/requests/route.ts`
- **Purpose**: Lists assigned `CounselingRequest` rows; masks student identity for `isAnonymous` rows (`studentLabel = "Anonymous Student (ANON-...)"`).
- **Auth / Role**: `COUNSELOR` with `counselorProfile`.
- **Responses**: `200 OK`: `{ requests }` | `401`.

### `PATCH /api/counselor/requests`
- **File**: `src/app/api/counselor/requests/route.ts`
- **Purpose**: Updates a request (`action`: `"accept" | "reject" | "in_review" | "close"`). Accepting confirms any linked `Appointment`; rejecting requires `reason` (>=5 chars), rejects linked `Appointment`, and frees its `AvailabilitySlot`. Notifies non-anonymous students and logs `ActivityLog`.
- **Auth / Role**: `COUNSELOR` owning the request.
- **Responses**: `200 OK`: `{ ok: true }` | `400` | `401` | `404`.

### `GET /api/counselor/appointments`
- **File**: `src/app/api/counselor/appointments/route.ts`
- **Purpose**: Lists appointments assigned to the counselor, enriched with `rescheduleRequestedSlot` details when present.
- **Auth / Role**: `COUNSELOR` with `counselorProfile`.
- **Responses**: `200 OK`: `{ appointments }` | `401`.

### `PATCH /api/counselor/appointments`
- **File**: `src/app/api/counselor/appointments/route.ts`
- **Purpose**: Performs appointment lifecycle transitions (`action`: `"confirm" | "complete" | "cancel" | "approve_reschedule" | "decline_reschedule"`), notifies student, manages slot `isBooked` flags, and logs `ActivityLog`.
- **Auth / Role**: `COUNSELOR` owning the appointment.
- **Responses**: `200 OK`: `{ ok: true }` | `400` | `401` | `404` | `409`.

### `GET / POST / PATCH / DELETE /api/counselor/availability`
- **File**: `src/app/api/counselor/availability/route.ts`
- **Purpose**:
  - `GET`: Lists counselor's slots with linked appointment status.
  - `POST` (`availabilitySlotSchema`): Creates a future slot (`endTime > startTime`), rejecting overlaps (`409 Conflict`).
  - `PATCH`: Updates unbooked slot `mode`, `startTime`, or `endTime` with overlap check.
  - `DELETE` (`?id=<slotId>`): Deletes an unbooked slot.
- **Auth / Role**: `COUNSELOR` owning the slot.
- **Responses**: `200` / `201` | `400` | `401` | `404` | `409`.

### `PATCH /api/counselor/profile`
- **File**: `src/app/api/counselor/profile/route.ts`
- **Purpose**: Updates `User.fullName` and `CounselorProfile` fields (`title`, `specialization`, `bio`, `qualifications`, `languages`, `yearsExperience`, `officeLocation`, `avatarUrl`, `isAcceptingNew`).
- **Auth / Role**: `COUNSELOR` with `counselorProfile`.
- **Responses**: `200 OK`: `{ ok: true }` | `400` | `401`.

---

## 5. Administrator Endpoints

### `GET / PATCH /api/admin/students`
- **File**: `src/app/api/admin/students/route.ts`
- **Purpose**:
  - `GET` (`?q=&status=ALL|ACTIVE|INACTIVE`): Searches students by name, email, student ID, or department.
  - `PATCH`: `action: "toggle_active"` (activates/deactivates student and deletes `Session` rows on deactivation) or `action: "edit"` (updates `fullName`, `department`, `semester`). Logs `ActivityLog`.
- **Auth / Role**: `ADMIN`.
- **Responses**: `200 OK` | `400` | `401` | `404`.

### `GET / POST / PATCH /api/admin/counselors`
- **File**: `src/app/api/admin/counselors/route.ts`
- **Purpose**:
  - `GET`: Lists all counselors with appointment and slot counts.
  - `POST` (`adminCreateCounselorSchema`): Provisions a new `COUNSELOR` `User` + `CounselorProfile`.
  - `PATCH`: `action: "toggle_active"` (activates/deactivates + deletes sessions on deactivation) or `action: "edit"` (updates profile details). Logs `ActivityLog`.
- **Auth / Role**: `ADMIN`.
- **Responses**: `200` / `201` | `400` | `401` | `404` | `409`.

### `GET / POST / PATCH /api/admin/admins`
- **File**: `src/app/api/admin/admins/route.ts`
- **Purpose**:
  - `GET`: Lists all `ADMIN` users (`id`, `fullName`, `email`, `isActive`, `createdAt`; never `passwordHash`).
  - `POST` (`adminCreateAdminSchema`): Provisions a new `ADMIN` account with `bcryptjs` password hashing and logs `ADMIN_CREATED`.
  - `PATCH` (`action: "toggle_active"`): Activates or deactivates an `ADMIN` account (revoking all `Session` rows on deactivation), blocking deactivation of the last active administrator (`400`).
- **Auth / Role**: `ADMIN`.
- **Responses**: `200` / `201` | `400` | `401` | `404` | `409 Conflict`.

### `GET /api/admin/appointments`
- **File**: `src/app/api/admin/appointments/route.ts`
- **Purpose**: Filters up to 200 appointments (`?status=&counselorId=&date=YYYY-MM-DD`) returning operational metadata only (excludes `reason` and messages) and flags any overlapping active appointments for the same counselor (`hasConflict`, `conflictCount`).
- **Auth / Role**: `ADMIN`.
- **Responses**: `200 OK`: `{ appointments, conflictCount }` | `401`.

### `GET / PATCH /api/admin/rules`
- **File**: `src/app/api/admin/rules/route.ts`
- **Purpose**:
  - `GET`: Returns singleton `SchedulingRule` (`"default"`) and future active overlapping slot conflicts (`slotConflicts`).
  - `PATCH` (`schedulingRuleSchema`): Upserts `SchedulingRule` policies and public campus/emergency contact fields; logs `SCHEDULING_RULES_UPDATED`.
- **Auth / Role**: `ADMIN`.
- **Responses**: `200 OK` | `400` | `401`.

### `GET / POST /api/admin/reports`
- **File**: `src/app/api/admin/reports/route.ts`
- **Purpose**:
  - `GET` (`?start=YYYY-MM-DD&end=YYYY-MM-DD`): Returns live aggregated `summary` (`overview`, `counselorActivity`, `monthlyTrends`) and last 15 `Report` records.
  - `POST` (`{ format: "PDF"|"CSV", reportType: "OVERVIEW_SUMMARY"|"COUNSELOR_ACTIVITY"|"BOOKING_TRENDS", startDate?, endDate? }`): Saves a `Report` audit record, logs `REPORT_EXPORTED`, and returns a `reportType`-specific downloadable `application/pdf` (`pdf-lib`) or `text/csv` (`buildCsvForReport`, including `monthlyTrends` for `OVERVIEW_SUMMARY` and `BOOKING_TRENDS`) attachment.
- **Auth / Role**: `ADMIN`.
- **Responses**: `200 OK` (JSON on GET, binary PDF/CSV download on POST) | `401`.

### `GET / POST /api/admin/slideshow`
- **File**: `src/app/api/admin/slideshow/route.ts`
- **Purpose**:
  - `GET`: Returns all hero slides ordered by `displayOrder asc, createdAt desc`.
  - `POST` (`heroSlideSchema`): Creates a new `HeroSlide` with title, description, image, alt text, CTA buttons, and optional publication date window. Logs `HERO_SLIDE_CREATED`.
- **Auth / Role**: `ADMIN`.
- **Responses**: `200 OK`: `{ slides }` on GET; `201 Created`: `{ success: true, slide }` on POST | `400` | `401` | `500`.

### `PATCH / DELETE /api/admin/slideshow/[id]`
- **File**: `src/app/api/admin/slideshow/[id]/route.ts`
- **Purpose**:
  - `PATCH` (`heroSlideSchema.partial()`): Updates slide title, description, image, buttons, status (`isActive`), order, or publication dates. Logs `HERO_SLIDE_UPDATED`.
  - `DELETE`: Deletes `HeroSlide` by ID and safely removes uploaded disk file if located in `/uploads/slides/`. Logs `HERO_SLIDE_DELETED`.
- **Auth / Role**: `ADMIN`.
- **Responses**: `200 OK`: `{ success: true, slide }` / `{ success: true, message }` | `400` | `401` | `404` | `500`.

### `POST /api/admin/slideshow/reorder`
- **File**: `src/app/api/admin/slideshow/reorder/route.ts`
- **Purpose**: Accepts `{ slideIds: string[] }` and batch-updates `displayOrder` in an atomic Prisma transaction (`displayOrder = index + 1`). Logs `HERO_SLIDES_REORDERED`.
- **Auth / Role**: `ADMIN`.
- **Responses**: `200 OK`: `{ success: true, slides }` | `400` | `401` | `500`.

### `POST /api/admin/slideshow/upload`
- **File**: `src/app/api/admin/slideshow/upload/route.ts`
- **Purpose**: Accepts multipart `FormData` with `file`, validates MIME type (`image/jpeg`, `image/png`, `image/webp`) and size (max 5 MB), writes the file to `public/uploads/slides/<filename>`, and logs `SLIDE_IMAGE_UPLOADED`.
- **Auth / Role**: `ADMIN`.
- **Responses**: `200 OK`: `{ success: true, imageUrl, filename, size }` | `400` | `401` | `500`.
