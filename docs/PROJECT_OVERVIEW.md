# EWU MindCare — Project Overview

## 1. What EWU MindCare Is

**EWU MindCare** is a full-stack university psychological support and counseling web platform built for East West University (EWU). It provides a structured, calm, and confidentiality-focused digital gateway connecting university students with campus psychological counselors, supported by administrative oversight and configurable scheduling policies.

The platform is built as a monolithic Next.js (App Router) TypeScript application backed by Prisma ORM and SQLite, featuring a public informational site alongside three strictly segregated role-based portals:

- **Student Portal (`/student`)**
- **Counselor Portal (`/counselor`)**
- **Administrator Portal (`/admin`)**

---

## 2. Problems It Addresses

1. **Fragmented or High-Friction Counseling Access**: Students often face uncertainty about which counselors are available, what topics they specialize in, and how to schedule an in-person or online appointment without administrative bottlenecks.
2. **Stigma and Privacy Hesitation**: Students who are hesitant to attach their university identity to an initial outreach need a genuine, structurally separated anonymous request pathway before committing to a scheduled session.
3. **Scheduling Conflicts and Double-Booking**: Manual appointment tracking risks overlapping counselor slots, double-booked times, and inconsistent enforcement of advance notice or cancellation rules.
4. **Confidentiality vs. Operational Oversight**: University administrators need aggregate metrics, capacity visibility, and audit trails without accessing sensitive student counseling descriptions, session notes, or private message threads.

---

## 3. Project Objectives

- Provide a clear, calm, accessible public portal introducing campus counseling services, active counselors, contact channels, and explicit privacy boundaries.
- Enforce strict server-side authentication and role-based access control (`STUDENT`, `COUNSELOR`, `ADMIN`).
- Prevent double-booking and student time overlaps through database transactions and configurable scheduling rules.
- Support genuine database-unlinked anonymous counseling requests (`studentId = NULL`, `senderId = NULL`) accessible via one-time cryptographic credentials.
- Enable structured communication between students and counselors via appointment-linked and anonymous case message threads.
- Provide administrators with privacy-preserving operational monitoring, user provisioning/lifecycle management, and downloadable PDF/CSV reports.

---

## 4. User Roles

| Role | Access Path | Core Responsibilities & Capabilities |
| :--- | :--- | :--- |
| **Student (`STUDENT`)** | `/student/*` | Self-registers via `/register`; browses active counselors and open slots; books, cancels, and requests reschedules for appointments; submits and unlocks unlinked anonymous counseling requests; exchanges private messages with assigned counselors; submits/deletes reviews for completed sessions; manages profile, emergency contact metadata, and password. |
| **Counselor (`COUNSELOR`)** | `/counselor/*` | Provisioned by an administrator; reviews assigned standard and anonymous counseling requests (`accept`, `reject`, `in_review`, `close` via API); confirms, completes, cancels, and approves/declines reschedule requests on appointments; publishes, edits, and removes availability slots; messages students and anonymous cases; maintains public counselor bio and availability status. |
| **Administrator (`ADMIN`)** | `/admin/*` | Seeded administrative role; views real-time KPIs, status breakdowns, counselor workload distributions, and audit `ActivityLog` entries; searches, edits, activates/deactivates student accounts; provisions, edits, and activates/deactivates counselor accounts; monitors system-wide appointments with overlap conflict detection (excluding private notes/reasons/messages); configures `SchedulingRule` and public support/emergency contact metadata; generates and exports PDF/CSV reports. |

---

## 5. Major Application Modules

1. **Public Portal (`src/app/page.tsx`, `/about`, `/services`, `/counselors`, `/contact`, `/privacy`)**: Informational pages dynamically backed by `CounselorProfile`, `AvailabilitySlot`, `Review`, and `SchedulingRule` database records.
2. **Authentication & Account Security (`src/app/api/auth/*`, `src/app/api/account/password`, `src/lib/auth.ts`)**: Student registration, DB-backed HTTP-only session login/logout, password reset token workflow, and authenticated password updates.
3. **Appointment & Slot Scheduling Engine (`src/app/api/student/appointments/*`, `src/app/api/counselor/availability`, `src/app/api/counselor/appointments`)**: Atomic slot claiming, overlap prevention, advance notice & cutoff rule enforcement, and reschedule request workflows.
4. **Anonymous Support System (`src/app/api/student/anonymous/*`, `src/app/api/counselor/requests`)**: Zero-identity-linkage request submission, one-time `ANON-XXXX-XXXX` case code and passcode generation, HMAC-signed anonymous cookie unlocking, and bidirectional anonymous messaging.
5. **Messaging & In-App Notifications (`src/app/api/messages`, `src/app/api/notifications`)**: Role-authorized appointment and anonymous case threads with unread tracking and in-app notification alerts.
6. **Session Feedback & Reviews (`src/app/api/student/reviews`)**: Post-completion ratings (1–5) and comments with optional anonymous display preference.
7. **Administration, Governance & Reporting (`src/app/api/admin/*`, `src/lib/pdf.ts`)**: User lifecycle management, conflict-aware appointment monitoring, centralized `SchedulingRule` configuration, and PDF/CSV report generation.

---

## 6. Overall System Functionality Summary

A student can browse public counselor profiles without signing in, then register (`/register`) or sign in (`/login`) to enter `/student`. From there, they either book a specific counselor's open `AvailabilitySlot` (creating both a linked `CounselingRequest` and `Appointment` inside a Prisma transaction) or submit an unlinked anonymous `CounselingRequest` (`studentId = NULL`) that issues a one-time case code and passcode. Counselors log in to `/counselor` to publish non-overlapping slots, review incoming requests, confirm or complete sessions, and reply to both standard and anonymous threads. Administrators monitor aggregate activity in `/admin` without seeing private counseling content, manage user activation states (immediately revoking sessions on deactivation), adjust campus rules/contact info, and export aggregate PDF/CSV reports.

---

## Related Documentation

- [SYSTEM_ARCHITECTURE.md](file:///e:/personal%20projects/EWU-MindCare/docs/SYSTEM_ARCHITECTURE.md) — Architectural layers, data flows, and Mermaid diagrams.
- [FEATURE_DOCUMENTATION.md](file:///e:/personal%20projects/EWU-MindCare/docs/FEATURE_DOCUMENTATION.md) — Detailed breakdown of every implemented feature.
- [AUTHENTICATION_AND_SECURITY.md](file:///e:/personal%20projects/EWU-MindCare/docs/AUTHENTICATION_AND_SECURITY.md) — Role enforcement, session handling, and anonymous privacy guarantees.
