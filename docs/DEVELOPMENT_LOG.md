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

---

## 2026-11-30 — Permanent Documentation Maintenance Policy Formalization

- **Feature / Task Name**: Codify Mandatory Documentation Maintenance Policy & Response Protocol
- **Reason for Change**: Enforce the permanent project-wide maintenance workflow, strict anti-fabrication standards, trigger matrix, and standardized 4-part final response format across all future tasks throughout the MindCare project lifecycle.
- **Files Created**: None.
- **Files Modified**:
  - `AGENTS.md` (updated with exact workflow steps, triggers, strict rules, and mandatory 4-section final response schema).
  - `docs/DEVELOPMENT_LOG.md` (appended this record).
- **Dependencies Added / Removed**: None.
- **Implementation Summary**: Incorporated the user-mandated permanent documentation policy directly into `AGENTS.md`, establishing the 7-step pre-completion workflow, strict documentation rules, and the required 4-part final response format (`Implementation Summary`, `Documentation Updated`, `Testing`, `Remaining Work`).
- **Problems Encountered / Solutions Implemented**: None.
- **Testing Performed**: Code inspection of `AGENTS.md` and `docs/DEVELOPMENT_LOG.md`.
- **Current Status**: Complete.

---

## 2026-11-30 — Homepage UI/UX Refinement & Admin-Managed Hero Slideshow

- **Feature / Task Name**: Public Homepage Redesign & Dynamic Admin Hero Slideshow Management
- **Reason for Change**: Deliver an intentional homepage design improvement making EWU MindCare visual, modern, and minimal with genuine photography, while empowering administrators to dynamically manage hero slides, headlines, CTA destinations, images, and ordering without code modification or redeployment.
- **Files Created**:
  - `src/components/home/hero-slideshow.tsx` (accessible client carousel with 5.5s autoplay, hover/focus pause, prev/next buttons, pagination indicators, reduced motion support, and high-contrast institutional gradient overlay)
  - `src/components/admin/admin-slideshow-client.tsx` (full slide CRUD, live modal preview, active toggle, reordering, and multipart image uploader)
  - `src/app/admin/slideshow/page.tsx` (server component querying `HeroSlide` records)
  - `src/app/api/admin/slideshow/route.ts` (`GET` list all slides, `POST` create slide)
  - `src/app/api/admin/slideshow/[id]/route.ts` (`PATCH` update slide, `DELETE` delete slide & clean uploaded files)
  - `src/app/api/admin/slideshow/reorder/route.ts` (`POST` batch reorder slides in atomic transaction)
  - `src/app/api/admin/slideshow/upload/route.ts` (`POST` multipart file upload for JPEG/PNG/WebP <= 5 MB)
  - `public/images/slides/student-wellbeing.jpg`
  - `public/images/slides/professional-counseling.jpg`
  - `public/images/slides/university-community.jpg`
  - `public/images/slides/counseling-environment.jpg`
- **Files Modified**:
  - `prisma/schema.prisma` (added `HeroSlide` model with `id`, `title`, `description`, `imageUrl`, `altText`, `buttonText`, `buttonUrl`, `secondaryButtonText`, `secondaryButtonUrl`, `displayOrder`, `isActive`, `publishStart`, `publishEnd`)
  - `prisma/seed.ts` (added initial 4 dynamic hero slides with photography)
  - `src/app/page.tsx` (redesigned with 8-section layout: Navbar -> Hero Slideshow -> 3 Service Shortcuts -> Short About -> Counselor Preview -> 3-Step Guide -> Appointment CTA -> Footer; reduced text, scannable cards)
  - `src/lib/validation.ts` (added `heroSlideSchema` and `reorderHeroSlidesSchema`)
  - `src/app/admin/layout.tsx` (added `Hero Slideshow` navigation link)
  - `src/components/layout/dashboard-shell.tsx` (added `slideshow` nav item and `ImageIcon`)
  - `tests/platform.test.ts` (added test cases for `heroSlideSchema` validation and `prisma.heroSlide` ordering)
  - `README.md` (documented dynamic hero slideshow and admin homepage management)
  - `PROJECT_STATUS.md` (updated feature status counts and breakdown)
  - `docs/FEATURE_DOCUMENTATION.md` (documented redesigned homepage and admin slideshow)
  - `docs/DATABASE_DOCUMENTATION.md` (documented `HeroSlide` schema, fields, and queries)
  - `docs/API_DOCUMENTATION.md` (documented all 5 new slideshow endpoints)
  - `docs/TESTING_REPORT.md` (documented 8/8 Vitest tests, ESLint, TypeScript, and Next.js build verification)
- **Dependencies Added / Removed**: None.
- **Implementation Summary**: Added `HeroSlide` database model, ran `prisma db push`, seeded 4 initial genuine university photography slides, built complete admin management panel with live preview, reordering, status toggling, and file upload endpoints. Refactored public homepage to be visually driven with minimal text, accessible slideshow controls, and 8 clean sections adhering strictly to `DESIGN.md`.
- **Problems Encountered**:
  1. `Alert` component in `src/components/ui/alert.tsx` uses `tone="error"`, whereas `"danger"` was initially passed, causing TypeScript compilation error.
  2. Webpack in Windows sandbox transiently hit `EPERM` during multithreaded directory creation in `next build`.
- **Solutions Implemented**:
  1. Fixed `tone="error"` and custom dismissal container in `AdminSlideshowClient`.
  2. Ran `next build` unsandboxed (`BypassSandbox: true`), which compiled all 32/32 routes successfully.
- **Testing Performed**:
  - `npm.cmd test`: 8/8 tests passed in `tests/platform.test.ts`.
  - `npm.cmd run lint`: 0 errors, 0 warnings.
  - `.\node_modules\.bin\tsc.cmd --noEmit`: Strict type check passed with exit code 0.
  - `npm.cmd run build`: Next.js production build succeeded with 32/32 routes generated.
- **Current Status**: Complete.
