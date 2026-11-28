# EWU MindCare — University Psychological Support & Counseling Platform

EWU MindCare is a full-stack university psychological support and counseling platform built with **Next.js (App Router, TypeScript)**, **Tailwind CSS**, **Prisma ORM**, and **SQLite**.

## Key Features

- **Public Website**: Homepage, About, Services, live database-backed Counselor Directory, Contact & configurable emergency resources, and Confidentiality & Privacy model.
- **Role-Based Authentication**: Student registration, secure password hashing (`bcryptjs`), HTTP-only DB-backed sessions, password recovery flow, and strict server-side role enforcement (`STUDENT`, `COUNSELOR`, `ADMIN`).
- **Student Portal (`/student`)**: Counselor browsing, slot booking with overlap/double-booking prevention, appointment cancellation & rescheduling, genuine identity-unlinked anonymous counseling requests (`studentId = NULL`, `senderId = NULL` protected by one-time Case Code + Passcode), private messaging, session reviews, and profile settings.
- **Counselor Portal (`/counselor`)**: Assigned counseling requests (anonymous & regular), appointment confirmation/completion/rescheduling, availability slot management with overlap protection, student & anonymous case messaging, and profile management.
- **Admin Portal (`/admin`)**: Real-time database overview & distributions, student account management, counselor provisioning & activation, confidentiality-preserving appointment monitoring with conflict detection, configurable scheduling & support rules, and downloadable **PDF** & **CSV** reports.

## Running Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables in `.env` (or copy `.env.example` to `.env`).
3. Generate Prisma client, push schema, and seed demo data:
   ```bash
   npx prisma generate
   npx prisma db push
   npm run db:seed
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```

## Seeded Demo Accounts

- **Admin**: `admin@mindcare.ewu.edu.bd` / `AdminMindCare#2026`
- **Counselor**: `farhana.counselor@mindcare.ewu.edu.bd` / `CounselorCare#2026`
- **Student**: `ayesha.student@std.ewu.edu.bd` / `StudentCare#2026`

## Running Tests

```bash
npm test
```
