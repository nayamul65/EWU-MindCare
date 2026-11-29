# AGENTS.md — Mandatory Engineering & Documentation Policy

This repository enforces a **permanent, mandatory documentation policy** for all AI agents and human contributors working on **EWU MindCare**.

Anyone opening this project must be able to understand the complete application, architecture, technologies, features, implementation details, test status, and development history solely from the repository documentation—never from conversation history.

---

## Mandatory Documentation Rule

**EVERY development prompt and implementation task MUST include documentation updates before the task is considered complete.**

Documentation is part of the implementation, not an optional activity. Never finish a feature implementation, UI/UX change, bug fix, database modification, API change, authentication change, dependency installation/removal, refactoring, security improvement, or configuration change while leaving documentation outdated.

### Mandatory Post-Task Updates

After every development prompt and implementation task, you MUST:

1. **Update `README.md`** if project setup, structure, or usage instructions change.
2. **Update relevant files inside `docs/`**.
3. **Update `PROJECT_STATUS.md`** to reflect actual implementation progress.
4. **Append a new entry to `docs/DEVELOPMENT_LOG.md`**.
5. **Update `AGENTS.md`** only when project-wide development rules need changing.

### Mandatory Completion Workflow

Before finishing ANY development task:

1. **Review the actual code changes**.
2. **Identify all affected documentation files**.
3. **Update those files in the same task**.
4. **Verify documentation against the implementation**.
5. **Update the project progress tracker (`PROJECT_STATUS.md`)** using only standard status labels (`NOT STARTED`, `IN PROGRESS`, `PARTIALLY COMPLETED`, `COMPLETED`, `BLOCKED`).
6. **Record the work in the development log (`docs/DEVELOPMENT_LOG.md`)** chronologically (never erase previous entries).
7. **Report documentation files updated**.

---

## File-Specific Update Triggers

| Change Type | Required Documentation Files to Update |
| :--- | :--- |
| **Any development task** | `PROJECT_STATUS.md`, `docs/DEVELOPMENT_LOG.md` |
| **Setup, structure, or usage change** | `README.md` |
| **Feature added, changed, or partially implemented** | `docs/FEATURE_DOCUMENTATION.md`, `docs/PROJECT_OVERVIEW.md` (if major module/role changed), `docs/FUTURE_IMPROVEMENTS.md` (if incomplete) |
| **Package / dependency added, upgraded, or removed** | `docs/TECH_STACK.md` (verify exact installed version in `package.json` / `node_modules`) |
| **Database schema (`prisma/schema.prisma`), seed, or migration change** | `docs/DATABASE_DOCUMENTATION.md`, `README.md` (if setup/migration steps change) |
| **Architecture, routing, middleware, or core data-flow change** | `docs/SYSTEM_ARCHITECTURE.md` |
| **API route added, modified, or removed** | `docs/API_DOCUMENTATION.md` |
| **Auth, session, RBAC, privacy, or security change** | `docs/AUTHENTICATION_AND_SECURITY.md` |
| **Bug fix or environment/setup issue resolved** | `docs/TROUBLESHOOTING.md` (root cause & solution) |
| **Tests added, updated, or executed** | `docs/TESTING_REPORT.md` |
| **Project-wide development rule changes** | `AGENTS.md` |

---

## Strict Rules & Anti-Fabrication Standards

- **Never wait for the user to request documentation updates**: Documentation is done in the same task.
- **Never leave documentation outdated after implementation**.
- **Never document planned features as completed**: Only mark a feature `COMPLETED` when fully implemented and verified in source code (never simply because its UI exists).
- **Never fabricate**:
  - Technologies or installed packages (verify in `package.json` / `node_modules`).
  - Dependencies or external services (do not claim SMTP, WebSockets, etc. unless integrated).
  - API endpoints, parameters, or response shapes.
  - Database tables, columns, indexes, or migrations.
  - Test results (never mark a test as passed unless actually executed after the final relevant edit and observed passing).
  - Implemented functionality (explicitly mark incomplete or partial features as incomplete).
- **Preserve previous development history**: Never erase prior entries in `docs/DEVELOPMENT_LOG.md`.
- **Do not overwrite unrelated documentation**.
- **If documentation cannot be updated, explicitly report why**.
- **Never expose secrets**: Never write real passwords (except local development demo seed accounts where already explicitly scoped in `README.md`), API keys, `SESSION_SECRET` values, or sensitive `.env` contents into documentation.
- **Verify file paths**: Include actual verified repository paths and symbol names.

---

## Mandatory Final Response Format

At the end of every development task, the final response MUST include:

**Implementation Summary**
- Features added or modified.
- Technologies used.
- Important files changed.

**Documentation Updated**
- List every Markdown file updated.

**Testing**
- Tests performed and actual results.

**Remaining Work**
- Incomplete features, bugs, or blockers.
