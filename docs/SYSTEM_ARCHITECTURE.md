# EWU MindCare — System Architecture

## 1. High-Level Architecture

EWU MindCare uses a **monolithic full-stack Next.js App Router architecture** where Server Components, Client Components, Edge Middleware, API Route Handlers, and the Prisma data access layer live in a single repository and deployable unit backed by SQLite.

```mermaid
flowchart TB
    Browser["Web Browser (Public / Student / Counselor / Admin)"]
    MW["Edge Middleware (src/middleware.ts)\nCookie presence check on /student, /counselor, /admin"]
    RSC["Next.js Server Components & Layouts\nAuth & Role Guard via getCurrentUser()"]
    CC["Client Components (src/components/**)\nForms, Modals, Tables, Workspaces"]
    API["API Route Handlers (src/app/api/**)\nrequireApiUser() + Zod Validation + Business Logic"]
    Lib["Shared Server Libraries (src/lib/**)\nauth.ts, activity.ts, validation.ts, pdf.ts, prisma.ts"]
    DB[("SQLite Database\nprisma/dev.db")]

    Browser --> MW
    MW --> RSC
    RSC --> CC
    RSC --> Lib
    CC -->|fetch JSON / Blob| API
    API --> Lib
    Lib --> DB
```

---

## 2. Frontend Architecture

- **Root & Styling**: `src/app/layout.tsx` imports `@fontsource/inter` and `@fontsource/manrope` and applies `src/app/globals.css`. Design tokens from `DESIGN.md` are mapped in `tailwind.config.ts` and utility classes (`.mc-container`, `.mc-card`, `.mc-input`, `.mc-label`).
- **UI Primitives (`src/components/ui/`)**: Reusable stateless and modal components (`Alert`, `Badge`, `Button`, `Card`/`CardHeader`/`CardContent`, `EmptyState`, `ConfirmModal`).
- **Public Pages (`src/app/page.tsx`, `/about`, `/services`, `/counselors`, `/contact`, `/privacy`)**: Server Components marked `export const dynamic = "force-dynamic"` so live counselor records, open slots, ratings, and `SchedulingRule` contact settings render dynamically from SQLite on request, wrapped with `PublicNavbar` and `PublicFooter`.
- **Portal Shells (`src/app/{student,counselor,admin}/layout.tsx`)**:
  - Server Components verify `getCurrentUser()` and redirect unauthenticated users to `/login` or wrong-role users to `ROLE_HOME_ROUTES[user.role]`.
  - Compute unread notification and message badge counts directly from Prisma and pass them to `DashboardShell` (`src/components/layout/dashboard-shell.tsx`), which renders the responsive sidebar, mobile drawer, sticky user header, and sign-out control.
- **Interactive Portal Views (`src/components/{student,counselor,admin,shared}/*`)**: Client Components fetch and mutate state via `/api/*` endpoints using standard `fetch()`.

---

## 3. Backend Architecture

- **Route Handlers (`src/app/api/**/route.ts`)**: All business mutations and authenticated data fetches are implemented as Next.js App Router HTTP handlers (`GET`, `POST`, `PATCH`, `DELETE`).
- **Two-Layer Access Control**:
  1. `src/middleware.ts` performs fast cookie-existence redirection at the edge for `/student/:path*`, `/counselor/:path*`, and `/admin/:path*` (checking `ewu_mindcare_session`).
  2. Every protected page layout and API handler calls `getCurrentUser()` or `requireApiUser(allowedRoles)` (`src/lib/auth.ts`), which hashes the cookie token with SHA-256, looks up the `Session` row in SQLite, verifies `expiresAt` and `user.isActive`, and enforces the exact `UserRole`.
- **Shared Domain Helpers**:
  - `src/lib/validation.ts`: Central Zod schemas.
  - `src/lib/activity.ts`: `logActivity()`, `createNotification()`, and `getSchedulingRules()` (auto-creates `"default"` `SchedulingRule` row if absent).
  - `src/lib/pdf.ts`: `generateSummaryPdf()` using `pdf-lib`.
  - `src/lib/prisma.ts`: Singleton `PrismaClient` stored on `globalThis` in non-production to avoid hot-reload connection leaks.

---

## 4. Database Architecture

- **Engine**: SQLite (`prisma/dev.db`), accessed exclusively through `PrismaClient`.
- **Core Entities**: `User` (with `StudentProfile` / `CounselorProfile` 1:1 extensions), `Session`, `PasswordResetToken`, `AvailabilitySlot`, `CounselingRequest`, `Appointment`, `Message`, `Review`, `Notification`, `ActivityLog`, `SchedulingRule`, and `Report`.
- **Privacy Separation**: `CounselingRequest.studentId` and `Message.senderId` are nullable foreign keys (`onDelete: SetNull`) kept explicitly `NULL` for anonymous cases (`isAnonymous = true`, `senderRole = "ANONYMOUS_STUDENT"`).

See [DATABASE_DOCUMENTATION.md](file:///e:/personal%20projects/EWU-MindCare/docs/DATABASE_DOCUMENTATION.md) for the complete schema, indexes, and ER diagram.

---

## 5. Authentication & Authorization Flow

```mermaid
sequenceDiagram
    participant U as User Browser
    participant MW as Edge Middleware
    participant API as /api/auth/login or Page Layout
    participant Auth as src/lib/auth.ts
    participant DB as SQLite (Session, User)

    U->>API: POST /api/auth/login (email, password)
    API->>DB: Find User by email
    API->>Auth: verifyPassword(password, passwordHash)
    Auth-->>API: true (and user.isActive === true)
    API->>Auth: createSession(user.id)
    Auth->>DB: Insert Session (tokenHash = SHA256(token), expiresAt = +7d)
    API-->>U: Set-Cookie ewu_mindcare_session (httpOnly, sameSite=lax)

    U->>MW: GET /student/book
    MW->>MW: Verify ewu_mindcare_session cookie exists
    MW->>API: Forward to StudentLayout
    API->>Auth: getCurrentUser() -> lookup Session by SHA256(cookie)
    Auth->>DB: Query Session + User + Profiles
    Auth-->>API: AuthUser (role=STUDENT, isActive=true)
    API-->>U: Render /student/book
```

---

## 6. Important Data Flows

### 6.1 Appointment Booking & Double-Booking Prevention

```mermaid
sequenceDiagram
    participant S as Student UI (BookingClient)
    participant API as POST /api/student/appointments
    participant TX as Prisma $transaction
    participant DB as SQLite

    S->>API: { counselorId, slotId, mode, reason }
    API->>DB: Load SchedulingRule & count active student appointments
    API->>TX: Begin transaction
    TX->>DB: Fetch AvailabilitySlot + Counselor
    TX->>TX: Check active, unbooked, mode match, minAdvanceBookingHours, allowSameDayBooking
    TX->>DB: Check overlapping active Appointments for studentId
    TX->>DB: Atomic updateMany AvailabilitySlot WHERE id=slotId AND isBooked=false AND isActive=true -> isBooked=true
    alt updated.count === 0
        TX-->>API: 409 Conflict (already booked)
    else Slot claimed
        TX->>DB: Create CounselingRequest (PENDING)
        TX->>DB: Create Appointment (PENDING, linked to slotId & requestId)
        TX-->>API: 201 Created
    end
    API->>DB: Create Notification for counselor + ActivityLog
    API-->>S: 201 { appointment }
```

### 6.2 Anonymous Counseling Request & Messaging Flow

```mermaid
sequenceDiagram
    participant S as Student Browser
    participant AnonAPI as /api/student/anonymous
    participant UnlockAPI as /api/student/anonymous/unlock
    participant MsgAPI as /api/messages
    participant DB as SQLite

    S->>AnonAPI: POST { topic, urgency, preferredMode, description, counselorId? }
    AnonAPI->>AnonAPI: Verify STUDENT session + SchedulingRule.allowAnonymousRequests
    AnonAPI->>AnonAPI: Generate ANON-XXXX-XXXX + random passcode + bcrypt hash
    AnonAPI->>DB: Create CounselingRequest (studentId=NULL, isAnonymous=true, anonymousTokenHash)
    AnonAPI-->>S: Set-Cookie ewu_mindcare_anon (HMAC-SHA256) + Return { caseCode, passcode } once

    Note over S,UnlockAPI: Later or from another session
    S->>UnlockAPI: POST { caseCode, passcode }
    UnlockAPI->>DB: Find CounselingRequest by caseCode (studentId=NULL)
    UnlockAPI->>UnlockAPI: bcrypt verify passcode
    UnlockAPI-->>S: Set-Cookie ewu_mindcare_anon (HMAC-SHA256)

    S->>MsgAPI: POST { counselingRequestId, body }
    MsgAPI->>MsgAPI: Verify STUDENT session + ewu_mindcare_anon matches counselingRequestId
    MsgAPI->>DB: Create Message (senderId=NULL, senderRole="ANONYMOUS_STUDENT")
    MsgAPI->>DB: Notify assigned counselor
```

---

## 7. Cross-Cutting Design Decisions

- **No Client-Side Secrets**: Session tokens and anonymous cookies are `httpOnly`; admin secrets (`SESSION_SECRET`) stay strictly server-side.
- **No Confidential Data in Admin Endpoints**: `/api/admin/appointments` uses an explicit Prisma `select` excluding `reason`, `rejectionReason`, `cancellationReason`, `rescheduleReason`, and `messages`. `/api/admin/reports` exports only aggregate counts and counselor metrics.
- **Single-Row Configuration Pattern**: `SchedulingRule` uses a fixed primary key `"default"` managed via `getSchedulingRules()` and `upsert`.
