# EWU MindCare — Feature Documentation

This document details every feature observed in the EWU MindCare codebase, distinguishing fully implemented behavior from partial implementations or limitations.

---

## 1. Public Website & Counselor Directory

- **Purpose**: Introduce EWU MindCare through a visual, modern, photography-led homepage, counseling services, active counselors, configurable campus/emergency contact details, and confidentiality boundaries without requiring login.
- **User Roles**: Unauthenticated visitors and signed-in users (header adapts between `Login` and `Dashboard`).
- **Workflow & Section Order**:
  1. **Navbar** (`PublicNavbar` with authentication awareness).
  2. **Hero Image Slideshow** (`HeroSlideshow`): Dynamic photography carousel with 5.5s autoplay, hover/focus pause, previous/next controls, pagination indicators, reduced-motion support, high-contrast overlay, short headline, supporting sentence, primary CTA ("Book an Appointment"), and optional secondary CTA ("Explore Services").
  3. **Three Quick-Access Service Shortcuts**: Clean visual cards for Individual Counseling, Anonymous Support, and Academic/Stress Support.
  4. **Short About MindCare Section**: Concise university counseling mission overview with link to `/about`.
  5. **Counselor Preview**: Live preview of active campus counselors from SQLite with specializations, next open slot, and quick schedule button.
  6. **Three-Step How It Works**: (01 Choose Pathway, 02 Pick a Confidential Slot, 03 Connect With Your Counselor).
  7. **Strong Appointment CTA**: Navy banner with primary booking CTA, services button, and emergency hotline link.
  8. **Footer** (`PublicFooter` with dynamic `SchedulingRule` hours, contacts, and emergency notice).
- **Implementation**:
  - Frontend: `src/app/page.tsx`, `src/components/home/hero-slideshow.tsx`, `src/app/about/page.tsx`, `src/app/services/page.tsx`, `src/app/counselors/page.tsx`, `src/app/contact/page.tsx`, `src/app/privacy/page.tsx`, `src/components/layout/public-navbar.tsx`, `src/components/layout/public-footer.tsx`.
  - Backend / DB: Server Component (`dynamic = "force-dynamic"`) queries active `HeroSlide` records (with publication date window filters), `CounselorProfile` (`user.isActive = true`), upcoming unbooked `AvailabilitySlot` records, and `SchedulingRule` (`"default"`).
- **Status**: **Implemented**.

---

## 2. Student Registration, Login, Logout & Password Recovery

- **Purpose**: Authenticate students, counselors, and administrators while restricting self-registration to students.
- **User Roles**: Public -> `STUDENT` (registration); `STUDENT`, `COUNSELOR`, `ADMIN` (login/logout/recovery).
- **Workflow**:
  1. Register at `/register` (`RegisterForm` -> `POST /api/auth/register`).
  2. Sign in at `/login` (`LoginForm` -> `POST /api/auth/login`), redirecting to `next` (validated internal path) or role home (`/student`, `/counselor`, `/admin`).
  3. Request reset at `/forgot-password` (`POST /api/auth/forgot-password`) and complete reset at `/reset-password?token=...` (`POST /api/auth/reset-password`).
  4. Sign out via sidebar (`DashboardShell` -> `POST /api/auth/logout`).
- **Validation & Security**: Zod schemas in `src/lib/validation.ts`; bcrypt hashing; SHA-256 session and reset token hashes; `isActive` enforcement.
- **Status**: **Implemented** (Note: password reset link is logged to server console in non-production; no SMTP email transport is integrated).

---

## 3. Student Appointment Booking (`/student/book`)

- **Purpose**: Allow students to search active counselors, inspect profiles/ratings and open slots, select mode (`ONLINE` or `IN_PERSON`), and submit booking requests without double-booking.
- **User Roles**: `STUDENT`.
- **Workflow**:
  1. Client fetches `GET /api/student/counselors`.
  2. Student filters counselors, selects a counselor, picks an open future slot, chooses compatible session mode, enters reason (>=10 chars), and submits (`POST /api/student/appointments`).
- **Backend & DB**:
  - Validates `maxActiveBookingsPerStudent`, `isAcceptingNew`, slot mode compatibility, `minAdvanceBookingHours`, `allowSameDayBooking`, and student time overlap.
  - Inside `prisma.$transaction`, atomically claims `AvailabilitySlot` (`updateMany` where `isBooked: false, isActive: true`), creates `CounselingRequest` (`PENDING`) and `Appointment` (`PENDING`), sends counselor `Notification`, and writes `ActivityLog`.
- **Status**: **Implemented**.

---

## 4. Student Appointment Tracking, Cancellation & Rescheduling (`/student/appointments`)

- **Purpose**: Let students view appointments by status tab (`Upcoming`, `Pending Requests`, `Completed`, `Cancelled / Rejected`), cancel bookings, or request a move to another open slot.
- **User Roles**: `STUDENT`.
- **Workflow**: `StudentAppointmentsClient` loads `GET /api/student/appointments` and `GET /api/student/counselors`, and calls `PATCH /api/student/appointments/[id]` with `action: "cancel"` or `"reschedule"`.
- **Validation & Nuances**:
  - Cancellation enforces `cancellationCutoffHours` for `CONFIRMED` appointments, requires a reason (>=5 chars), sets `Appointment.status = "CANCELLED"`, clears `slotId`, releases `AvailabilitySlot.isBooked = false`, closes linked `CounselingRequest`, notifies counselor, and logs activity.
  - Rescheduling moves status to `RESCHEDULE_REQUESTED` with `rescheduleRequestedSlotId` and `rescheduleReason` (Note: student reschedule endpoint does not re-check slot mode compatibility, advance booking hours, or student overlap).
- **Status**: **Implemented** (with reschedule validation limitation noted above).

---

## 5. Anonymous Counseling Requests & Unlocking (`/student/anonymous`)

- **Purpose**: Allow students to seek counseling support without linking their `StudentProfile` or `User` ID in the database.
- **User Roles**: `STUDENT` (submission & unlock); `COUNSELOR` (review & reply).
- **Workflow**:
  1. Student submits topic, urgency (`ROUTINE`, `MODERATE`, `PRIORITY`), preferred mode, optional counselor (auto-assigns earliest-created active accepting counselor if omitted), and description (`POST /api/student/anonymous`).
  2. System stores `CounselingRequest` with `studentId: null`, generates `ANON-XXXX-XXXX` + secret passcode, sets `ewu_mindcare_anon` cookie, and displays credentials once.
  3. Later, student unlocks any case via Case Code + Passcode (`POST /api/student/anonymous/unlock`) and exchanges messages (`POST /api/messages` with `senderId: null`).
- **Status**: **Implemented** (requires `SchedulingRule.allowAnonymousRequests = true`).

---

## 6. Private Messaging & Notifications (`/student/messages`, `/counselor/messages`)

- **Purpose**: Provide role-isolated threaded messaging between students and counselors, plus in-app notification alerts.
- **User Roles**: `STUDENT`, `COUNSELOR` (notifications also work for `ADMIN` in `DashboardShell` / `NotificationsPanel`).
- **Implementation**:
  - `MessagesWorkspace` (`src/components/shared/messages-workspace.tsx`) + `GET/POST /api/messages`.
  - Students see `APPOINTMENT` threads in `/student/messages` (anonymous case threads are viewed/replied to in `/student/anonymous`).
  - Counselors see both `APPOINTMENT` threads and assigned `ANONYMOUS_REQUEST` threads in `/counselor/messages`.
  - Opening a thread automatically marks incoming unread messages as read.
  - `NotificationsPanel` (`src/components/student/notifications-panel.tsx`) + `GET/PATCH /api/notifications` handles individual and bulk mark-as-read.
- **Status**: **Implemented** (HTTP request-based; no WebSocket push—updates on load/send).

---

## 7. Student Session Reviews (`/student/reviews`)

- **Purpose**: Enable students to rate (`1–5`) and comment on `COMPLETED` appointments, with an option (`isAnonymousDisplay`) to hide their name in feedback summaries, or delete their own reviews.
- **User Roles**: `STUDENT`.
- **Implementation**: `StudentReviewsClient` + `GET/POST/DELETE /api/student/reviews`. Enforces `appointment.status === "COMPLETED"` and one review per appointment (`409` on duplicate).
- **Note**: `GET /api/student/counselors` computes `averageRating` and `reviewCount` across all reviews via `prisma.review.groupBy` and surfaces up to 3 recent written review comments (respecting `isAnonymousDisplay`) on `/counselors` and `/student/book`.
- **Status**: **Implemented**.

---

## 8. Profile & Password Settings (`/student/profile`, `/counselor/profile`)

- **Purpose**: Allow students and counselors to update their profile details and change passwords.
- **User Roles**: `STUDENT`, `COUNSELOR`.
- **Implementation**:
  - Student: `StudentProfileClient` -> `PATCH /api/student/profile` (`fullName`, `department`, `semester`, `phone`, `emergencyContactName`, `emergencyContactRelation`, `preferredLanguage`, `emailNotifications`).
  - Counselor: `CounselorProfileClient` -> `PATCH /api/counselor/profile` (`fullName`, `title`, `specialization`, `bio`, `qualifications`, `languages`, `yearsExperience`, `officeLocation`, `avatarUrl`, `isAcceptingNew`).
  - Both use `PATCH /api/account/password` for password updates.
- **Status**: **Implemented**.

---

## 9. Counselor Request Queue, Appointments & Availability (`/counselor/*`)

- **Purpose**: Empower counselors to manage their schedules, review incoming requests, and manage appointment lifecycles.
- **User Roles**: `COUNSELOR`.
- **Implementation**:
  - **Requests (`/counselor/requests`)**: `CounselorRequestsClient` + `GET/PATCH /api/counselor/requests`. Actions: `accept`, `reject` (with reason >=5 chars, frees slot), `in_review` (all `PENDING` requests), and `close` (with confirmation modal).
  - **Appointments (`/counselor/appointments`)**: `CounselorAppointmentsClient` + `GET/PATCH /api/counselor/appointments`. Actions: `confirm`, `complete`, `cancel` (reason >=5 chars, frees slot), `approve_reschedule` (validates rules & atomically swaps old/new slots), `decline_reschedule`.
  - **Availability (`/counselor/availability`)**: `CounselorAvailabilityClient` + `GET/POST/PATCH/DELETE /api/counselor/availability`. Prevents past slots, `endTime <= startTime`, overlapping slots (`409`), and editing/deleting booked slots (UI modal supports editing date, start/end times, and `mode`).
- **Status**: **Implemented**.

---

## 10. Admin Overview, User Governance, Monitoring, Rules & Reports (`/admin/*`)

- **Purpose**: Give administrators operational visibility, account control, scheduling policy configuration, and privacy-safe reporting without exposing confidential counseling content.
- **User Roles**: `ADMIN`.
- **Implementation**:
  - **Overview (`/admin`)**: Server Component querying KPIs, status breakdown bars, counselor workload bars, and last 10 `ActivityLog` rows.
  - **Students (`/admin/students`)**: `AdminStudentsClient` + `GET/PATCH /api/admin/students` (search, status filter, edit name/dept/semester, activate/deactivate with session revocation).
  - **Counselors (`/admin/counselors`)**: `AdminCounselorsClient` + `GET/POST/PATCH /api/admin/counselors` (provision new counselor, edit profile, activate/deactivate with session revocation).
  - **Appointments (`/admin/appointments`)**: `AdminAppointmentsClient` + `GET /api/admin/appointments` (date/counselor/status filters, overlap conflict detection, excludes confidential reasons/messages).
  - **Scheduling Rules (`/admin/rules`)**: `AdminRulesClient` + `GET/PATCH /api/admin/rules` (booking policies, anonymous toggle, public office/contact/emergency configuration, future slot conflict monitor).
  - **Reports & Exports (`/admin/reports`)**: `AdminReportsClient` + `GET/POST /api/admin/reports` + `src/lib/pdf.ts` (date range filter, `reportType` selector for `OVERVIEW_SUMMARY`, `COUNSELOR_ACTIVITY`, `BOOKING_TRENDS`, live metrics, PDF via `pdf-lib`, CSV via `buildCsvForReport` including `monthlyTrends`, persists `Report` export history).
  - **Administrators (`/admin/admins`)**: `AdminAdminsClient` + `GET/POST/PATCH /api/admin/admins` (provision new `ADMIN` accounts with `adminCreateAdminSchema`, activate/deactivate with session revocation and last-active-admin protection).
- **Status**: **Implemented**.

---

## 11. Admin Hero Slideshow Management (`/admin/slideshow`)

- **Purpose**: Provide platform administrators with dynamic control over the public homepage hero slideshow without requiring code changes or redeployments.
- **User Roles**: `ADMIN`.
- **Admin Capabilities**:
  1. **Upload Images**: Multipart upload endpoint (`POST /api/admin/slideshow/upload`) validating JPEG/PNG/WebP formats and <= 5 MB file size; saves to `public/uploads/slides/<filename>`.
  2. **Add & Edit Slides**: Create or update slide headlines, short descriptions, image URLs, accessibility alt text, primary CTA button text/destination, and optional secondary CTA button text/destination.
  3. **Order Management**: Move slides up/down with automatic batch reordering via atomic transaction (`POST /api/admin/slideshow/reorder`).
  4. **Active/Inactive Toggle**: Instantly publish or unpublish any slide from the public homepage (`PATCH action`).
  5. **Live Modal Preview**: Inspect full responsive presentation of a slide with gradient overlay and buttons before publishing.
  6. **Publication Scheduling**: Configure optional `publishStart` and `publishEnd` timestamps.
  7. **Delete Slides**: Remove slide records and clean up associated uploaded files from disk.
- **Implementation**:
  - Frontend: `src/app/admin/slideshow/page.tsx`, `src/components/admin/admin-slideshow-client.tsx`, `src/components/layout/dashboard-shell.tsx` (icon and nav integration).
  - Backend & DB: `src/app/api/admin/slideshow/route.ts`, `src/app/api/admin/slideshow/[id]/route.ts`, `src/app/api/admin/slideshow/reorder/route.ts`, `src/app/api/admin/slideshow/upload/route.ts`, `prisma.heroSlide` model.
- **Status**: **Implemented**.
