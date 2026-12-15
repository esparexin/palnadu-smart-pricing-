# SmartQuote handoff

**Start here in any AI IDE.** Open the repository root. Read [scope](SMARTQUOTE_SCOPE.md), then the active section in the [plan](IMPLEMENTATION_PLAN.md). Use the governance references in scope before implementation. No chat history or IDE-specific extension is needed.

## Current handoff

- 2026-12-15. Completed revised SmartQuote scope and headless Chromium verification:
  - Fixed CSS `@layer components` cascade around `.touch-target` in `apps/web`, `apps/admin`, and `apps/storefront` `globals.css` (preventing `display: inline-flex` from overriding `hidden` on responsive CTAs) and added `min-w-0` on `<main>` in `packages/admin-features/src/screens/layout.tsx` (eliminating tablet horizontal overflow on wide tables).
  - Verified headless `chrome-headless-shell` across `375x667`, `768x1024`, and `1280x800` viewports against built `apps/web`, `apps/admin`, and `apps/storefront` with mocked API: zero console/page errors, zero horizontal overflow, full-screen mobile `WorkflowDialog` with visible `Close` and dirty-close guard, variant & URL image add while preserving unsaved master edits & parent filter, `ProductCreateWorkflow` slug auto/manual behavior, `QuotationStatusBar` D-08 transitions & printable document preview, `ConfirmDialog` on brands, and basket retry reusing `idempotencyKey`.
  - Ephemeral PostgreSQL 17 (`127.0.0.1:55439`, prior to final CSS/layout fix): `drizzle-kit check`, idempotent `db:migrate` (2x), and **4 DB test files, 56 tests passed** (`import-accuracy.db.test.ts` 7/7, `postgres.db.test.ts` 19/19, `catalogue.db.test.ts` 21/21, `auth.db.test.ts` 9/9).
  - Open owner decisions (not blockers for approved scope): `D-07` delivery resend policy, `D-08` quotation editing/reissue policy, `D-09` image discovery external providers, `D-16` desktop modal density preferences, and permanent retirement of hidden `Inventory`/`Integrations` routes.

## Task ledger

| Task                                  | State       | Evidence or open item                                                      |
| ------------------------------------- | ----------- | -------------------------------------------------------------------------- |
| [SQ-01](IMPLEMENTATION_PLAN.md#sq-01) | Done        | D-15 applied; `import-accuracy.db.test.ts` (7/7) passed on Postgres 17     |
| [SQ-02](IMPLEMENTATION_PLAN.md#sq-02) | Done (code) | Replay, delivery regression & basket retry fixed; D-07 resend policy open  |
| [SQ-03](IMPLEMENTATION_PLAN.md#sq-03) | Done        | Shared pricing validation enforced on `POST/PATCH /products` & variants    |
| [SQ-04](IMPLEMENTATION_PLAN.md#sq-04) | Done (code) | Zod schemas on `import-export.routes.ts`; nav permissions aligned          |
| [SQ-05](IMPLEMENTATION_PLAN.md#sq-05) | Done        | Inventory/ERP nav hidden; zero active stock enforcement confirmed          |
| [SQ-06](IMPLEMENTATION_PLAN.md#sq-06) | Done (code) | Slug manual-override fix; D-09 discovery provider policy remains open      |
| [SQ-07](IMPLEMENTATION_PLAN.md#sq-07) | Done (code) | `QuotationStatusBar` transition-driven; D-08 editing/reissue remains open  |
| [SQ-08](IMPLEMENTATION_PLAN.md#sq-08) | Done        | Sticky footer `WorkflowDialog` & `ConfirmDialog` replacing native alerts   |
| [SQ-09](IMPLEMENTATION_PLAN.md#sq-09) | Done        | Mobile bottom-fixed & contextual desktop CTAs across admin/storefront      |
| [SQ-10](IMPLEMENTATION_PLAN.md#sq-10) | Done        | Headless Chromium passed on `375x667`, `768x1024`, `1280x800` (mocked API) |
| [SQ-11](IMPLEMENTATION_PLAN.md#sq-11) | Done        | `listQuotations` batched, paginated UI, storefront search debounced        |
| [SQ-12](IMPLEMENTATION_PLAN.md#sq-12) | Done        | Complexity warnings resolved (`--max-warnings 0`), docs reconciled         |
| [SQ-13](IMPLEMENTATION_PLAN.md#sq-13) | Done        | Builds, workspace/governance checks, unit/DB tests & UI flows verified     |

## Resume protocol

1. Check `git status --short --branch`. Inspect current changes and the active task's relevant files. Coordinate edits if another IDE is working on the same files.
2. Select one explicitly authorized task. Read its dependencies and unchecked items. Reuse earlier findings and investigate only changed or uncertain assumptions. If blocked, record the exact decision or failure and continue independent authorized checks.
3. Set the row to In progress. Tick plan items only when verified. Use Blocked for unresolved work. Mark Done only after the [completion checks](IMPLEMENTATION_PLAN.md#completion-checks) pass. Record approved deferrals separately.
4. Update the current handoff and ledger in the same change. Keep a short dated entry with task ID, changed paths or commit, checks with results, omissions, decisions, risks and next action. Never store secrets, customer data or large logs.

## Portable prompt

> Read docs/IMPLEMENTATION_PROGRESS.md and follow its resume protocol. Work on the next authorized task only. Preserve existing edits and business rules. Update the checklist and handoff with evidence. Report changed files, checks, blockers and next action briefly. If implementation is not authorized, stay read-only.
