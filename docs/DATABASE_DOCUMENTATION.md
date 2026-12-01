# EWU MindCare — Database Documentation

## 1. Database Technology & Schema Management

- **Database Engine**: SQLite (`datasource db { provider = "sqlite", url = env("DATABASE_URL") }`)
- **Configured Local Path**: `prisma/dev.db` (via `DATABASE_URL="file:./dev.db"` in `.env`)
- **ORM**: Prisma (`prisma` / `@prisma/client` `6.19.3`)
- **Schema File**: [`prisma/schema.prisma`](file:///e:/personal%20projects/EWU-MindCare/prisma/schema.prisma)
- **Seed Script**: [`prisma/seed.ts`](file:///e:/personal%20projects/EWU-MindCare/prisma/seed.ts) (`npm run db:seed`)
- **Migration Status**: Versioned Prisma migrations are initialized under `prisma/migrations/` with baseline migration `20261202000000_init` (generated via `prisma migrate diff` and baselined via `prisma migrate resolve --applied`). Use `npm run db:migrate` in development and `npm run db:migrate:deploy` in deployment.
- **SQLite Production Suitability**: SQLite is well-suited for single-instance university or departmental deployments with moderate concurrent writes. Before scaling horizontally across multiple server instances or high concurrent write loads, migrate the Prisma datasource to PostgreSQL.

---

## 2. Entity-Relationship Overview

```mermaid
erDiagram
    User ||--o| StudentProfile : "1:1 (if STUDENT)"
    User ||--o| CounselorProfile : "1:1 (if COUNSELOR)"
    User ||--o{ Session : "has"
    User ||--o{ PasswordResetToken : "has"
    User ||--o{ Notification : "receives"
    User ||--o{ ActivityLog : "acts (optional)"
    User ||--o{ Message : "sends (optional)"
    User ||--o{ Report : "generates"

    CounselorProfile ||--o{ AvailabilitySlot : "publishes"
    CounselorProfile ||--o{ Appointment : "conducts"
    CounselorProfile ||--o{ CounselingRequest : "reviews"
    CounselorProfile ||--o{ Review : "receives"

    StudentProfile ||--o{ Appointment : "books"
    StudentProfile ||--o{ CounselingRequest : "submits (optional)"
    StudentProfile ||--o{ Review : "writes"

    AvailabilitySlot ||--o| Appointment : "claimed by"
    CounselingRequest ||--o| Appointment : "linked to"
    CounselingRequest ||--o{ Message : "contains"
    Appointment ||--o{ Message : "contains"
    Appointment ||--o| Review : "reviewed in"

    HeroSlide {
        string id PK
        string title
        string description
        string imageUrl
        string altText
        string buttonText
        string buttonUrl
        int displayOrder
        boolean isActive
    }
```

---

## 3. Models (Tables) Reference

> **Note on SQLite Enum Representation**: SQLite does not enforce native Prisma enums in this schema; role, mode, urgency, and status columns are stored as `String` with application-level validation via `zod` and constants in `src/lib/constants.ts`.

### 3.1 `User`
Core authentication and role identity table.

| Field | Type | Attributes / Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `String` | `@id @default(cuid())` | Primary key |
| `email` | `String` | `@unique` | Lowercased email used for login |
| `passwordHash` | `String` | Required | `bcryptjs` hash (cost 10) |
| `fullName` | `String` | Required | Display name |
| `role` | `String` | `@default("STUDENT")` | `"STUDENT" \| "COUNSELOR" \| "ADMIN"` |
| `isActive` | `Boolean` | `@default(true)` | Soft activation flag; deactivation revokes sessions |
| `createdAt` | `DateTime` | `@default(now())` | Record creation timestamp |
| `updatedAt` | `DateTime` | `@updatedAt` | Last modification timestamp |

- **Indexes**: `@@index([role, isActive])`
- **Relations**: `studentProfile`, `counselorProfile`, `sessions`, `passwordResetTokens`, `notifications`, `activityLogs`, `sentMessages`, `generatedReports`.

### 3.2 `Session`
Server-side authenticated user session store.

| Field | Type | Attributes / Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `String` | `@id @default(cuid())` | Primary key |
| `tokenHash` | `String` | `@unique` | SHA-256 hex digest of raw session cookie token |
| `userId` | `String` | FK -> `User.id` (`onDelete: Cascade`) | Owning user |
| `expiresAt` | `DateTime` | Required | 7 days from creation |
| `createdAt` | `DateTime` | `@default(now())` | Session creation time |

- **Indexes**: `@@index([userId])`, `@@index([expiresAt])`

### 3.3 `PasswordResetToken`
Time-limited single-use password reset tokens.

| Field | Type | Attributes / Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `String` | `@id @default(cuid())` | Primary key |
| `userId` | `String` | FK -> `User.id` (`onDelete: Cascade`) | Target user |
| `tokenHash` | `String` | `@unique` | SHA-256 hex digest of raw reset token |
| `expiresAt` | `DateTime` | Required | 30 minutes from creation |
| `usedAt` | `DateTime?` | Nullable | Populated upon successful reset |
| `createdAt` | `DateTime` | `@default(now())` | Creation timestamp |

- **Indexes**: `@@index([userId])`

### 3.4 `StudentProfile`
Extended academic and emergency contact profile for `STUDENT` users.

| Field | Type | Attributes / Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `String` | `@id @default(cuid())` | Primary key |
| `userId` | `String` | `@unique`, FK -> `User.id` (`onDelete: Cascade`) | 1:1 user link |
| `studentIdNumber` | `String` | `@unique` | EWU student ID (e.g., `2022-1-60-042`) |
| `department` | `String?` | Nullable | Academic department |
| `semester` | `String?` | Nullable | Current semester/level |
| `phone` | `String?` | Nullable | Optional phone number |
| `emergencyContactName` | `String?` | Nullable | Optional emergency contact |
| `emergencyContactRelation` | `String?` | Nullable | Relationship to emergency contact |
| `preferredLanguage` | `String` | `@default("English")` | Preferred counseling language |
| `emailNotifications` | `Boolean` | `@default(true)` | Preference flag (in-app only; no SMTP active) |
| `createdAt` | `DateTime` | `@default(now())` | |
| `updatedAt` | `DateTime` | `@updatedAt` | |

### 3.5 `CounselorProfile`
Professional profile for `COUNSELOR` users displayed publicly and in booking flows.

| Field | Type | Attributes / Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `String` | `@id @default(cuid())` | Primary key |
| `userId` | `String` | `@unique`, FK -> `User.id` (`onDelete: Cascade`) | 1:1 user link |
| `title` | `String` | Required | Professional title |
| `specialization` | `String` | Required | Areas of focus |
| `bio` | `String` | Required | Counselor biography |
| `qualifications` | `String?` | Nullable | Academic/clinical credentials |
| `languages` | `String` | `@default("English, Bangla")` | Spoken languages |
| `yearsExperience` | `Int` | `@default(3)` | Years of practice |
| `avatarUrl` | `String?` | Nullable | Path to local avatar SVG |
| `officeLocation` | `String?` | Nullable | Campus room/office |
| `isAcceptingNew` | `Boolean` | `@default(true)` | Controls whether new bookings are permitted |
| `createdAt` | `DateTime` | `@default(now())` | |
| `updatedAt` | `DateTime` | `@updatedAt` | |

### 3.6 `AvailabilitySlot`
Published bookable time windows created by counselors.

| Field | Type | Attributes / Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `String` | `@id @default(cuid())` | Primary key |
| `counselorId` | `String` | FK -> `CounselorProfile.id` (`onDelete: Cascade`) | Slot owner |
| `startTime` | `DateTime` | Required | Slot start timestamp |
| `endTime` | `DateTime` | Required | Slot end timestamp |
| `mode` | `String` | `@default("EITHER")` | `"IN_PERSON" \| "ONLINE" \| "EITHER"` |
| `isBooked` | `Boolean` | `@default(false)` | Atomically set `true` when claimed |
| `isActive` | `Boolean` | `@default(true)` | Active flag |
| `createdAt` | `DateTime` | `@default(now())` | |
| `updatedAt` | `DateTime` | `@updatedAt` | |

- **Constraints & Indexes**: `@@unique([counselorId, startTime, endTime])`, `@@index([counselorId, startTime, isBooked, isActive])`

### 3.7 `CounselingRequest`
Tracks both standard appointment-linked requests and **identity-unlinked anonymous counseling requests**.

| Field | Type | Attributes / Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `String` | `@id @default(cuid())` | Primary key |
| `studentId` | `String?` | FK -> `StudentProfile.id` (`onDelete: SetNull`) | **Must remain `NULL` when `isAnonymous = true`** |
| `counselorId` | `String?` | FK -> `CounselorProfile.id` (`onDelete: SetNull`) | Assigned counselor |
| `isAnonymous` | `Boolean` | `@default(false)` | Distinguishes anonymous support cases |
| `anonymousCaseCode` | `String?` | `@unique` | Format `ANON-XXXX-XXXX` for anonymous cases |
| `anonymousTokenHash` | `String?` | Nullable | `bcryptjs` hash of one-time secret passcode |
| `topic` | `String` | Required | Subject/summary |
| `urgency` | `String` | `@default("ROUTINE")` | `"ROUTINE" \| "MODERATE" \| "PRIORITY"` |
| `preferredMode` | `String` | `@default("ONLINE")` | `"IN_PERSON" \| "ONLINE"` |
| `description` | `String` | Required | Student concern description |
| `status` | `String` | `@default("PENDING")` | `"PENDING" \| "IN_REVIEW" \| "ACCEPTED" \| "REJECTED" \| "CLOSED"` |
| `rejectionReason` | `String?` | Nullable | Reason if rejected |
| `counselorNotes` | `String?` | Nullable | Optional notes from counselor |
| `requestedSlotId` | `String?` | Nullable | Slot ID requested during booking |
| `createdAt` | `DateTime` | `@default(now())` | |
| `updatedAt` | `DateTime` | `@updatedAt` | |

- **Indexes**: `@@index([studentId, status])`, `@@index([counselorId, status])`, `@@index([isAnonymous, status])`

### 3.8 `Appointment`
Scheduled counseling sessions linking a student, counselor, slot, and request.

| Field | Type | Attributes / Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `String` | `@id @default(cuid())` | Primary key |
| `studentId` | `String` | FK -> `StudentProfile.id` (`onDelete: Cascade`) | Booking student |
| `counselorId` | `String` | FK -> `CounselorProfile.id` (`onDelete: Cascade`) | Assigned counselor |
| `slotId` | `String?` | `@unique`, FK -> `AvailabilitySlot.id` (`onDelete: SetNull`) | Cleared (`null`) on cancel/reject so slot can be reused |
| `requestId` | `String?` | `@unique`, FK -> `CounselingRequest.id` (`onDelete: SetNull`) | Linked `CounselingRequest` |
| `scheduledStart` | `DateTime` | Required | Copied from claimed slot |
| `scheduledEnd` | `DateTime` | Required | Copied from claimed slot |
| `mode` | `String` | `@default("IN_PERSON")` | `"IN_PERSON" \| "ONLINE"` |
| `status` | `String` | `@default("PENDING")` | `"PENDING" \| "CONFIRMED" \| "RESCHEDULE_REQUESTED" \| "COMPLETED" \| "CANCELLED" \| "REJECTED"` |
| `reason` | `String` | Required | Student session description (excluded from admin monitoring) |
| `cancellationReason` | `String?` | Nullable | Reason if cancelled |
| `rejectionReason` | `String?` | Nullable | Reason if rejected |
| `rescheduleRequestedSlotId` | `String?` | Nullable | Target `AvailabilitySlot.id` for pending reschedule |
| `rescheduleReason` | `String?` | Nullable | Student reason or decline note |
| `completedAt` | `DateTime?` | Nullable | Completion timestamp |
| `createdAt` | `DateTime` | `@default(now())` | |
| `updatedAt` | `DateTime` | `@updatedAt` | |

- **Indexes**: `@@index([studentId, scheduledStart])`, `@@index([counselorId, scheduledStart])`, `@@index([status])`

### 3.9 `Message`
Private messages scoped either to an `Appointment` or an anonymous `CounselingRequest`.

| Field | Type | Attributes / Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `String` | `@id @default(cuid())` | Primary key |
| `appointmentId` | `String?` | FK -> `Appointment.id` (`onDelete: Cascade`) | Populated for regular session chats |
| `counselingRequestId` | `String?` | FK -> `CounselingRequest.id` (`onDelete: Cascade`) | Populated for anonymous case threads |
| `senderId` | `String?` | FK -> `User.id` (`onDelete: SetNull`) | **Must remain `NULL` for `ANONYMOUS_STUDENT`** |
| `senderRole` | `String` | Required | `"STUDENT" \| "COUNSELOR" \| "ANONYMOUS_STUDENT"` |
| `body` | `String` | Required | Message text |
| `isRead` | `Boolean` | `@default(false)` | Read status flag |
| `createdAt` | `DateTime` | `@default(now())` | |

- **Indexes**: `@@index([appointmentId, createdAt])`, `@@index([counselingRequestId, createdAt])`

### 3.10 `Review`
Student feedback on completed appointments (at most 1 review per appointment).

| Field | Type | Attributes / Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `String` | `@id @default(cuid())` | Primary key |
| `appointmentId` | `String` | `@unique`, FK -> `Appointment.id` (`onDelete: Cascade`) | 1:1 with completed appointment |
| `studentId` | `String` | FK -> `StudentProfile.id` (`onDelete: Cascade`) | Reviewer |
| `counselorId` | `String` | FK -> `CounselorProfile.id` (`onDelete: Cascade`) | Reviewed counselor |
| `rating` | `Int` | Required (1–5 validated in Zod) | Numerical rating |
| `comment` | `String` | Required | Written feedback |
| `isAnonymousDisplay` | `Boolean` | `@default(false)` | Student preference to hide name in summaries |
| `createdAt` | `DateTime` | `@default(now())` | |
| `updatedAt` | `DateTime` | `@updatedAt` | |

- **Indexes**: `@@index([counselorId])`, `@@index([studentId])`

### 3.11 `Notification`
In-app notification feed per user.

| Field | Type | Attributes / Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `String` | `@id @default(cuid())` | Primary key |
| `userId` | `String` | FK -> `User.id` (`onDelete: Cascade`) | Recipient user |
| `title` | `String` | Required | Short heading |
| `message` | `String` | Required | Notification details |
| `type` | `String` | `@default("INFO")` | `"APPOINTMENT" \| "REQUEST" \| "MESSAGE" \| "SYSTEM" \| "INFO"` |
| `link` | `String?` | Nullable | Portal destination URL |
| `isRead` | `Boolean` | `@default(false)` | Read indicator |
| `createdAt` | `DateTime` | `@default(now())` | |

- **Indexes**: `@@index([userId, isRead, createdAt])`

### 3.12 `ActivityLog`
Operational audit trail shown in `/admin`.

| Field | Type | Attributes / Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `String` | `@id @default(cuid())` | Primary key |
| `actorId` | `String?` | FK -> `User.id` (`onDelete: SetNull`) | `NULL` for anonymous student actions |
| `actorRole` | `String` | Required | Role string (`STUDENT`, `COUNSELOR`, `ADMIN`, `ANONYMOUS_STUDENT`) |
| `action` | `String` | Required | Event identifier (e.g., `APPOINTMENT_REQUESTED`) |
| `entityType` | `String` | Required | Affected model name |
| `entityId` | `String?` | Nullable | Affected record ID |
| `details` | `String?` | Nullable | Operational summary |
| `createdAt` | `DateTime` | `@default(now())` | |

- **Indexes**: `@@index([createdAt])`, `@@index([entityType, entityId])`

### 3.13 `SchedulingRule`
Singleton (`id = "default"`) platform policy and public campus contact configuration.

| Field | Type | Default | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `String` | `@id @default("default")` | Fixed singleton ID `"default"` |
| `defaultDurationMinutes` | `Int` | `50` | Default slot duration in counselor UI |
| `minAdvanceBookingHours` | `Int` | `2` | Minimum hours before `slot.startTime` |
| `cancellationCutoffHours` | `Int` | `4` | Cutoff before `CONFIRMED` appointment start |
| `maxActiveBookingsPerStudent` | `Int` | `3` | Cap on `PENDING`/`CONFIRMED`/`RESCHEDULE_REQUESTED` |
| `allowAnonymousRequests` | `Boolean` | `true` | Enables/disables `POST /api/student/anonymous` |
| `allowSameDayBooking` | `Boolean` | `true` | Allows/blocks same-day slot bookings |
| `supportOfficeName` | `String` | Configurable string | Shown in `PublicFooter` and `/contact` |
| `supportOfficeLocation` | `String` | Configurable string | Shown in `PublicFooter` and `/contact` |
| `supportContactEmail` | `String` | Configurable string | Shown in `PublicFooter` and `/contact` |
| `supportHours` | `String` | Configurable string | Shown in `PublicFooter` and `/contact` |
| `emergencyNotice` | `String` | Configurable string | Shown on `/`, `/contact`, `/privacy`, footer |
| `emergencyContactLabel` | `String` | Configurable string | Shown in footer and `/contact` |
| `updatedAt` | `DateTime` | `@updatedAt` | |

### 3.14 `Report`
Audit history of generated administrative PDF/CSV reports.

| Field | Type | Attributes / Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `String` | `@id @default(cuid())` | Primary key |
| `generatedById` | `String` | FK -> `User.id` (`onDelete: Cascade`) | Admin user |
| `title` | `String` | Required | Report title + date range |
| `reportType` | `String` | Required | `"OVERVIEW_SUMMARY" \| "COUNSELOR_ACTIVITY" \| "BOOKING_TRENDS"` |
| `format` | `String` | Required | `"PDF" \| "CSV"` |
| `dateRangeStart` | `DateTime?` | Nullable | Optional filter start |
| `dateRangeEnd` | `DateTime?` | Nullable | Optional filter end |
| `summaryJson` | `String` | Required | Serialized `overview` JSON snapshot |
| `createdAt` | `DateTime` | `@default(now())` | |

- **Indexes**: `@@index([createdAt])`

### 3.15 `HeroSlide`
Dynamic, administrator-managed public homepage slideshow items.

| Field | Type | Attributes / Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `String` | `@id @default(cuid())` | Primary key |
| `title` | `String` | Required | Slide main headline |
| `description` | `String` | Required | Short supporting sentence |
| `imageUrl` | `String` | Required | Static path (`/images/slides/*`) or upload (`/uploads/slides/*`) |
| `altText` | `String` | Required | Accessibility image description |
| `buttonText` | `String` | `@default("Book an Appointment")` | Primary CTA button label |
| `buttonUrl` | `String` | `@default("/student/book")` | Primary CTA destination |
| `secondaryButtonText` | `String?` | Nullable, `@default("Explore Services")` | Optional secondary CTA label |
| `secondaryButtonUrl` | `String?` | Nullable, `@default("/services")` | Optional secondary CTA destination |
| `displayOrder` | `Int` | `@default(0)` | Integer sorting sequence for carousel |
| `isActive` | `Boolean` | `@default(true)` | Toggle visibility without deleting |
| `publishStart` | `DateTime?` | Nullable | Optional schedule activation date |
| `publishEnd` | `DateTime?` | Nullable | Optional schedule expiration date |
| `createdAt` | `DateTime` | `@default(now())` | Creation timestamp |
| `updatedAt` | `DateTime` | `@updatedAt` | Auto-updated timestamp |

- **Indexes**: `@@index([isActive, displayOrder])`

---

## 4. Key Transactions & Important Queries

1. **Atomic Slot Booking (`src/app/api/student/appointments/route.ts`)**:
   - Uses `prisma.$transaction` to validate slot ownership/availability/rules, check student schedule overlap (`scheduledStart < slot.endTime && scheduledEnd > slot.startTime`), and execute an atomic conditional update:
     ```ts
     prisma.availabilitySlot.updateMany({
       where: { id: slot.id, isBooked: false, isActive: true },
       data: { isBooked: true },
     })
     ```
   - Rejects with HTTP `409` if `updated.count === 0`.
2. **Account Deactivation Session Revocation (`src/app/api/admin/students/route.ts`, `src/app/api/admin/counselors/route.ts`)**:
   - Uses `prisma.$transaction` to set `User.isActive = false` and delete all `Session` records for `userId`.
3. **Password Reset Invalidates Sessions (`src/app/api/auth/reset-password/route.ts`)**:
   - Uses `prisma.$transaction` to update `passwordHash`, stamp `PasswordResetToken.usedAt`, and delete all active `Session` rows for the user.
4. **Reschedule Approval Swap (`src/app/api/counselor/appointments/route.ts`)**:
   - Releases old `AvailabilitySlot` (`isBooked = false`), marks new `AvailabilitySlot` (`isBooked = true`), and updates `Appointment` `slotId`, `scheduledStart`, `scheduledEnd`, and `status = "CONFIRMED"` atomically.
5. **Privacy-Preserving Admin Monitoring (`src/app/api/admin/appointments/route.ts`)**:
   - Explicitly uses `select` to return only schedule timestamps, mode, status, student name/ID, and counselor name, excluding `reason` and `messages`.
6. **Slideshow Reordering Transaction (`src/app/api/admin/slideshow/reorder/route.ts`)**:
   - Uses `prisma.$transaction` to batch-update each `HeroSlide.displayOrder` to its new index position in a single atomic database operation.
7. **Active Slides Query with Time-Window Filtering (`src/app/page.tsx`)**:
   - Queries `prisma.heroSlide.findMany` with `isActive: true` and publication date window matching current server time (`publishStart <= now && publishEnd >= now` or unset), ordered by `displayOrder asc`.
