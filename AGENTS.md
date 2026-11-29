# AGENTS.md — Mandatory Engineering & Documentation Policy

This repository enforces a **permanent, mandatory documentation policy** for all AI agents and human contributors working on **EWU MindCare**.

Anyone opening this project must be able to understand the complete application, architecture, technologies, features, implementation details, test status, and development history solely from the repository documentation—never from conversation history.

---

## Mandatory Documentation Rule

**EVERY meaningful development task MUST include documentation updates before the task is considered complete.**

Documentation is part of the implementation, not an optional activity. Never finish a feature implementation, bug fix, refactor, dependency update, or schema change while leaving documentation outdated.

### Required Pre-Completion Checklist

Before finishing any meaningful task, you MUST:

1. **Identify affected documentation files** across `README.md`, `PROJECT_STATUS.md`, and `docs/`.
2. **Update all relevant files** so they accurately reflect the final code state.
3. **Update [`PROJECT_STATUS.md`](PROJECT_STATUS.md)** after every meaningful development task using only the standard status labels (`NOT STARTED`, `IN PROGRESS`, `PARTIALLY COMPLETED`, `COMPLETED`, `BLOCKED`), updating the `Last Updated` date, module/feature counts, known bugs/blockers, and next priorities based on verified code inspection and executed tests (never mark a feature `COMPLETED` simply because its UI exists).
4. **Verify against actual source code** that every documented path, symbol, endpoint, schema field, version, and behavior exists as described.
5. **Record the change in [`docs/DEVELOPMENT_LOG.md`](docs/DEVELOPMENT_LOG.md)** chronologically (never erase previous history), including date, task name, reason, files created/modified, dependencies changed, implementation summary, problems/solutions, testing performed, and current status.
6. **Update [`docs/TESTING_REPORT.md`](docs/TESTING_REPORT.md)** with actual executed tests, commands, and observed pass/fail results.
7. **Record incomplete work, limitations, and technical debt in [`docs/FUTURE_IMPROVEMENTS.md`](docs/FUTURE_IMPROVEMENTS.md)** (and note partial status in [`docs/FEATURE_DOCUMENTATION.md`](docs/FEATURE_DOCUMENTATION.md)).

---

## File-Specific Update Triggers

| Change Type | Required Documentation Files to Update |
| :--- | :--- |
| **Any meaningful task** | `PROJECT_STATUS.md`, `docs/DEVELOPMENT_LOG.md` |
| **Feature added, changed, or partially implemented** | `docs/FEATURE_DOCUMENTATION.md`, `docs/PROJECT_OVERVIEW.md` (if major module/role changed), `docs/FUTURE_IMPROVEMENTS.md` (if incomplete), `README.md` (if top-level feature/setup changed) |
| **Package / dependency added, upgraded, or removed** | `docs/TECH_STACK.md` (verify exact installed version in `package.json` / `node_modules`) |
| **Database schema (`prisma/schema.prisma`), seed, or migration change** | `docs/DATABASE_DOCUMENTATION.md`, `README.md` (if setup/migration steps change) |
| **Architecture, routing, middleware, or core data-flow change** | `docs/SYSTEM_ARCHITECTURE.md` |
| **API route added, modified, or removed** | `docs/API_DOCUMENTATION.md` |
| **Auth, session, RBAC, privacy, or security change** | `docs/AUTHENTICATION_AND_SECURITY.md` |
| **Bug fix or environment/setup issue resolved** | `docs/TROUBLESHOOTING.md` (root cause & solution) |
| **Tests added, updated, or executed** | `docs/TESTING_REPORT.md` |

---

## Strict Accuracy & Anti-Fabrication Standards

- **Document reality, not plans**: Documentation must describe what was **ACTUALLY** implemented in code, not what was planned, requested, or assumed from reports.
- **Never fabricate**:
  - Technologies or installed packages (verify in `package.json` / `node_modules`).
  - Dependencies or external services (do not claim SMTP, WebSockets, etc. unless integrated).
  - API endpoints, parameters, or response shapes.
  - Database tables, columns, indexes, or migrations.
  - Test results (never mark a test as passed unless actually executed after the final relevant edit and observed passing).
  - Implemented functionality (explicitly mark incomplete or partial features as incomplete).
- **Never expose secrets**: Never write real passwords (except local development demo seed accounts where already explicitly scoped in `README.md`), API keys, `SESSION_SECRET` values, or sensitive `.env` contents into documentation.
- **Verify file paths**: Include actual verified repository paths and symbol names.
