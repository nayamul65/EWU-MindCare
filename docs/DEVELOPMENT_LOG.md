# EWU MindCare — Development Log

Chronological record of project milestones and maintenance tasks. Never erase prior entries; append new entries at the bottom in chronological order.

---

## 2026-11-29 — Initial Full-Stack Platform Implementation (`72d4928`)

- **Feature / Task Name**: Initial EWU MindCare Platform Build (`prroject push`)
- **Reason for Change**: Establish the core full-stack EWU MindCare psychological support and counseling platform across public, student, counselor, and admin portals.
- **Files Created**:
  - Configuration & Schema: `.env.example`, `.gitignore`, `DESIGN.md`, `README.md`, `eslint.config.mjs`, `next.config.ts`, `package.json`, `package-lock.json`, `postcss.config.mjs`, `tailwind.config.ts`, `tsconfig.json`, `vitest.config.ts`, `prisma/schema.prisma`, `prisma/seed.ts`.
  - Assets: `public/avatars/counselor-farhana.svg`, `public/avatars/counselor-nusrat.svg`, `public/avatars/counselor-tariqul.svg`.
  - Core Libraries & Middleware: `src/middleware.ts`, `src/lib/activity.ts`, `src/lib/auth.ts`, `src/lib/constants.ts`, `src/lib/pdf.ts`, `src/lib/prisma.ts`, `src/lib/utils.ts`, `src/lib/validation.ts`, `src/types/css.d.ts`.
  - Pages & Layouts: `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx`, `/about`, `/services`, `/counselors`, `/contact`, `/privacy`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/student/*`, `/counselor/*`, `/admin/*`.
  - API Route Handlers: `/api/auth/*`, `/api/account/password`, `/api/messages`, `/api/notifications`, `/api/student/*`, `/api/counselor/*`, `/api/admin/*`.
  - UI & Feature Components: `src/components/ui/*`, `src/components/layout/*`, `src/components/auth/*`, `src/components/shared/*`, `src/components/student/*`, `src/components/counselor/*`, `src/components/admin/*`.
  - Tests: `tests/platform.test.ts`.
- **Files Modified**: None (initial commit of 114 files).
- **Dependencies Added / Removed**:
  - Added production dependencies: `next`, `react`, `react-dom`, `@prisma/client`, `bcryptjs`, `zod`, `lucide-react`, `pdf-lib`, `clsx`, `tailwind-merge`, `@fontsource/inter`, `@fontsource/manrope`.
  - Added dev dependencies: `prisma`, `tailwindcss`, `postcss`, `autoprefixer`, `eslint`, `eslint-config-next`, `tsx`, `vitest`, `@types/bcryptjs`, `@types/node`, `@types/react`, `@types/react-dom`.
- **Implementation Summary**: Built the full Next.js App Router application, SQLite Prisma schema (14 models), seed script with 6 seeded users and sample data, role-isolated portals, atomic slot booking, identity-unlinked anonymous requests (`studentId = NULL`, `senderId = NULL`), messaging workspace, admin governance, and PDF/CSV report export.
- **Problems Encountered / Solutions Implemented**: Observed in git commit `72d4928`; exact pre-commit build issues were not recorded in repository history prior to documentation setup.
- **Testing Performed**: Verified `tests/platform.test.ts` (6 tests) exists in initial commit.
- **Current Status**: Complete (committed in `72d4928`).

---

## 2026-11-30 — Comprehensive Documentation & Governance System Setup

- **Feature / Task Name**: Establish Project Documentation System, Central Progress Tracker & Mandatory Policy
- **Reason for Change**: Mandatory project requirement to eliminate reliance on conversation history, establish a central progress tracker (`PROJECT_STATUS.md`), and maintain synchronized, code-verified technical documentation for the entire EWU MindCare codebase.
- **Files Created**:
  - `AGENTS.md` (mandatory permanent documentation and `PROJECT_STATUS.md` maintenance policy)
  - `PROJECT_STATUS.md` (central project progress tracker with standardized status labels, module completion matrix, bug registry, and next priorities)
  - `docs/PROJECT_OVERVIEW.md`
  - `docs/DEVELOPMENT_LOG.md`
  - `docs/FEATURE_DOCUMENTATION.md`
  - `docs/TECH_STACK.md`
  - `docs/DATABASE_DOCUMENTATION.md`
  - `docs/SYSTEM_ARCHITECTURE.md`
  - `docs/API_DOCUMENTATION.md`
  - `docs/AUTHENTICATION_AND_SECURITY.md`
  - `docs/TESTING_REPORT.md`
  - `docs/TROUBLESHOOTING.md`
  - `docs/FUTURE_IMPROVEMENTS.md`
- **Files Modified**:
  - `README.md` (expanded with comprehensive setup, architecture links, environment configuration, build/deployment instructions, safety notes, and link to `PROJECT_STATUS.md` while preserving existing information).
- **Dependencies Added / Removed**: None.
- **Implementation Summary**: Inspected all 114 repository files, verified installed package versions in `node_modules`, inspected `prisma/schema.prisma` and `prisma/seed.ts`, identified implemented features alongside partial implementations/gaps (such as console-logged password reset links without SMTP, reschedule validation gaps, and missing `prisma/migrations`), authored the complete `docs/` suite, created `PROJECT_STATUS.md` tracking 29 distinct features/capabilities across 6 modules, and codified the permanent engineering policy in `AGENTS.md`.
- **Problems Encountered**: Running `npm test`, `npm run lint`, and `npx tsc` directly in Windows PowerShell failed due to Windows PowerShell execution policy blocking `npm.ps1` and `npx.ps1`.
- **Solutions Implemented**: Executed checks via `npm.cmd test`, `npm.cmd run lint`, and `.\node_modules\.bin\tsc.cmd --noEmit`, and documented this Windows PowerShell workaround in `docs/TROUBLESHOOTING.md`.
- **Testing Performed**:
  - `npm.cmd test` (Vitest `tests/platform.test.ts`): 6/6 tests passed.
  - `npm.cmd run lint` (`next lint`): Passed with no ESLint warnings or errors.
  - `.\node_modules\.bin\tsc.cmd --noEmit`: Passed with exit code 0.
- **Current Status**: Complete.
