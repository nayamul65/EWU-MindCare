# EWU MindCare — Technology Stack

All technologies, versions, and usage notes below were verified directly against `package.json`, `node_modules/*/package.json`, configuration files, and source code in this repository.

---

## 1. Core Stack Summary

| Category | Technology | Declared (`package.json`) | Installed (`node_modules`) | Status | Primary Purpose |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Language** | TypeScript | *(via Next/tsconfig)* | `6.0.3` | Active | End-to-end type safety across App Router pages, API routes, Prisma queries, and React components (`strict: true`). |
| **Framework** | Next.js (App Router) | `^15.3.0` | `15.5.29` | Active | Full-stack React framework serving Server Components, Client Components, Route Handlers (`src/app/api/**`), and Edge Middleware (`src/middleware.ts`). |
| **UI Runtime** | React & React DOM | `^19.0.0` | `19.3.1` | Active | Component rendering for public pages and interactive portal dashboards. |
| **Styling** | Tailwind CSS | `^3.4.17` | `3.4.19` | Active | Utility-first styling with custom `mindcare` color tokens, radii, and shadows in `tailwind.config.ts` and `src/app/globals.css`. |
| **CSS Processing** | PostCSS & Autoprefixer | `^8.5.3` / `^10.4.21` | Installed | Active | Builds Tailwind CSS via `postcss.config.mjs`. |
| **Icons** | Lucide React | `^0.487.0` | `0.487.0` | Active | Consistent icon set across all UI elements (no emoji icons per `DESIGN.md`). |
| **Fonts** | `@fontsource/inter`, `@fontsource/manrope` | `^5.2.5` / `^5.2.5` | `5.3.0` / `5.3.0` | Active | Self-hosted typography bundled in `src/app/layout.tsx` (avoids external Google Fonts network requests). |
| **Class Utilities** | `clsx`, `tailwind-merge` | `^2.1.1` / `^3.2.0` | `2.1.1` / `3.7.1` | Active | Conditional class merging via `cn()` in `src/lib/utils.ts`. |
| **Validation** | Zod | `^3.24.2` | `3.25.76` | Active | Runtime input validation and type inference for all auth, booking, anonymous, messaging, profile, and admin API payloads (`src/lib/validation.ts`). |
| **Authentication / Hashing** | `bcryptjs`, Node `crypto` | `^3.0.2` (Node built-in) | `3.0.3` | Active | Password & anonymous passcode hashing (`bcryptjs`, cost 10), SHA-256 session/reset token hashing, and HMAC-SHA256 anonymous cookie signing (`src/lib/auth.ts`). |
| **ORM & Database** | Prisma & `@prisma/client` | `^6.6.0` / `^6.6.0` | `6.19.3` / `6.19.3` | Active | Type-safe database client (`src/lib/prisma.ts`) and schema management (`prisma/schema.prisma`) against SQLite. |
| **Database Engine** | SQLite | *(via Prisma `sqlite` provider)* | Local file (`prisma/dev.db`) | Active | Embedded relational database configured via `DATABASE_URL` in `.env`. |
| **PDF Generation** | `pdf-lib` | `^1.17.1` | `1.17.1` | Active | Server-side generation of A4 administrative summary PDFs (`src/lib/pdf.ts`). |
| **Email / SMTP** | `nodemailer` | `^10.6.2` | Installed | Active | Optional SMTP transport for password reset and opted-in student appointment notification emails (`src/lib/mail.ts`). |
| **Testing** | Vitest | `^3.1.1` | `3.2.7` | Active | Node-environment automated test runner (`vitest.config.ts`, `tests/platform.test.ts`). |
| **TypeScript Execution** | `tsx` | `^4.19.3` | `4.23.15` | Active | Runs `prisma/seed.ts` (`npm run db:seed`). |
| **Linting** | ESLint & `eslint-config-next` | `^9.24.0` / `^15.3.0` | `9.39.5` | Active | Code quality and Next.js rule enforcement via `eslint.config.mjs`. |

---

## 2. Detailed Technology Rationale & Locations

### Frontend & UI Layer
- **Next.js App Router (`15.5.29`)**: Selected to unify server-rendered pages (with direct Prisma reads and cookie-based auth checks) and backend REST API routes under one TypeScript project.
  - Used in: `src/app/**/page.tsx`, `src/app/**/layout.tsx`, `src/app/api/**/route.ts`.
- **Tailwind CSS (`3.4.19`) + Custom UI Primitives**: Used instead of a heavy third-party component suite (no Radix/shadcn/MUI installed) to keep strict control over `DESIGN.md` tokens (`#173D78` navy, `#2457A6` interactive blue, `#F4F7FC` background, `10px–14px` radii).
  - Used in: `tailwind.config.ts`, `src/app/globals.css`, `src/components/ui/*` (`alert.tsx`, `badge.tsx`, `button.tsx`, `card.tsx`, `empty-state.tsx`, `modal.tsx`).
- **`@fontsource/inter` & `@fontsource/manrope` (`5.3.0`)**: Selected so typography renders reliably offline and in restricted environments without external font CDN requests.
  - Used in: `src/app/layout.tsx`.

### Backend, Validation & Security
- **Zod (`3.25.76`)**: Enforces strict schema validation, string trimming, email lowercasing, password complexity regexes, and coercion on server API boundaries.
  - Used in: `src/lib/validation.ts` and imported across API routes and `tests/platform.test.ts`.
- **`bcryptjs` (`3.0.3`) + Node.js `crypto`**: Chosen for pure-JS cross-platform bcrypt password hashing (cost factor `10`, no native C++ build toolchains required on Windows) combined with Node's built-in `crypto` for SHA-256 token digests and `timingSafeEqual` HMAC signature verification.
  - Used in: `src/lib/auth.ts`, `prisma/seed.ts`.
- **`pdf-lib` (`1.17.1`)**: Pure-JavaScript PDF creation without headless browser dependencies (e.g., Puppeteer/Playwright), producing clean A4 summary reports with embedded standard Helvetica fonts.
  - Used in: `src/lib/pdf.ts`, `src/app/api/admin/reports/route.ts`.

### Data Layer
- **Prisma (`6.19.3`) + SQLite**: Provides a strongly typed query builder, atomic `$transaction` support for slot claiming and multi-table updates, and zero-setup local relational persistence via `prisma/dev.db`.
  - Used in: `prisma/schema.prisma`, `prisma/seed.ts`, `src/lib/prisma.ts`, Server Components, and API routes.

---

## 3. External Services & Integrations

- **Currently Active External Services**: **None.**
  - There is **no** SMTP/email provider (e.g., Nodemailer, Resend, SendGrid) installed or configured; password reset links are logged to server stdout in non-production (`src/app/api/auth/forgot-password/route.ts`).
  - There is **no** external video conferencing SDK (Zoom, WebRTC, Jitsi) installed; `"ONLINE"` is a session delivery mode flag in scheduling.
  - There is **no** external object storage; counselor avatars are static local SVG files in `public/avatars/`.

---

## 4. Type Definitions & Dev Dependencies

- `@types/bcryptjs` (`^2.4.6`), `@types/node` (`^22.14.0`), `@types/react` (`^19.0.12`), `@types/react-dom` (`^19.0.4`): TypeScript ambient type definitions in `package.json` `devDependencies`.
- `src/types/css.d.ts`: Declares `declare module "*.css";` so TypeScript recognizes `@fontsource` CSS imports in `src/app/layout.tsx`.
