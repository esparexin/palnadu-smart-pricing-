# Repository Instructions

Read [`docs/standards/ENGINEERING_GOVERNANCE.md`](docs/standards/ENGINEERING_GOVERNANCE.md),
[`docs/architecture/INITIAL_ARCHITECTURE.md`](docs/architecture/INITIAL_ARCHITECTURE.md),
[`docs/architecture/DECISION_REGISTER.md`](docs/architecture/DECISION_REGISTER.md),
and [`docs/SMARTQUOTE_SCOPE.md`](docs/SMARTQUOTE_SCOPE.md) before making architectural or business changes.

## Workspace Architecture & Boundaries

Keep one codebase and release train across four applications and seven shared packages:

- `apps/api`: Fastify HTTP boundary, auth/RBAC guards, OpenAPI, and webhooks. Never duplicate domain calculations in routes.
- `apps/web`: Combined Next.js platform, public storefront (`/s/<shopSlug>`), and admin workspace.
- `apps/storefront`: Dedicated Next.js public catalogue and quotation request storefront.
- `apps/admin`: Dedicated Next.js shop and platform administration app.
- `packages/contracts`: Leaf Zod schemas, DTOs, canonical permissions, and pure pricing/validation rules. Must never import from `persistence`, `api`, or `server-config`.
- `packages/server-config`: Validated server environment configuration.
- `packages/persistence`: Drizzle ORM schemas, migrations, transactions, and repositories.
- `packages/api-client`: Shared HTTP transport and typed clients.
- `packages/ui`: Shared UI primitives, semantic design tokens, and shared CSS.
- `packages/storefront-features` & `packages/admin-features`: Shared screens, hooks, and orchestration consumed by the Next.js apps.

## Core Invariants

- **Single Source of Truth (SSOT):** Never duplicate schemas, calculations, validation, permissions, or CSS/design tokens across packages or apps.
- **Hidden Pricing & Tenant Isolation:** Public catalogue endpoints, rendered HTML, client caches, and logs must never expose MRP, offer, discount, or cost prices. Enforce `requireShopContext` / `resolvePublicShopContext` server-side across all tenant data, caches, and storage paths.
- **Immutable Quotations:** Server-authoritative pricing only; issued quotation lines and revisions remain immutable snapshots.
- **Deferred Scope:** Keep legacy inventory/ERP HTTP routes disabled by default (`LEGACY_INVENTORY_ENABLED=false`, `LEGACY_INTEGRATIONS_ENABLED=false`) and public self-registration disabled until owner-approved email credentials are configured (PR 2E). Do not add Redis, new infrastructure, or unapproved dependencies without measured justification.

## Line Budgets & Code Quality

- Page shells (`apps/*/src/app/**/page.tsx`, `layout.tsx`): max 100 lines.
- Custom hooks (`use-*.ts`, `use-*.tsx`): max 150 lines.
- UI components (`packages/ui/src/*.tsx`, `packages/*/src/components/**/*.tsx`): max 150 lines.
- Backend route handlers (`apps/api/src/**/*.routes.ts`): max 200 lines.
- Maximum individual source file: 249 lines.
- All category and ceiling limits above are mechanically enforced by `scripts/check-governance.ts`, `scripts/governance-policy.ts`, `scripts/governance-ratchet.ts` (Permanent Zero-Baseline Lock), `./check-line-budget.sh`, and `dangerfile.ts`.
- Never split files artificially solely to satisfy line limits; preserve cohesive responsibilities, zero circular dependencies, lowercase kebab-case filenames, zero unused code/dependencies (`pnpm check:knip`), controlled duplication (`pnpm check:jscpd`), and zero dummy/zombie code.

## UI/UX & Visual Verification Governance

- Maintain distinct visual identities per surface (SmartQuote platform, tenant `/s/<shopSlug>` storefront, and admin workspace) driven by centralized semantic tokens in `packages/ui`.
- Design mobile-first, compact, task-first layouts: clear action hierarchy (one primary CTA per viewport), no decorative card/shadow/border clutter, no duplicate labels/status, explicit loading/empty/error/success states, `MobileActionBar` keyboard/safe-area handling, and WCAG 2.2 AA accessibility.
- Verify applicable UI changes in a real headless/live browser across all 11 widths (`320px`, `360px`, `375px` including iPhone 13 Mini `375×812`, `390px`, `430px`, `768px`, `1024px`, `1280px`, `1366px`, `1440px`, `1920px`) checking overflow, overlap, clipped text, hidden actions, modal/drawer focus, keyboard nav, `>=44×44px` touch targets, and end-to-end flows. Never claim visual verification from source code alone.

## Documentation & PR Discipline

- One Task = One Branch = One PR. Do not work directly on `main`.
- Keep documentation minimal: update existing authoritative docs (`AGENTS.md`, `README.md`, `docs/`) rather than creating per-task, per-audit, or per-PR `.md` files.

Run applicable root checks before proposing changes and report any unrun or inapplicable checks honestly:

```sh
pnpm check:workspace
pnpm check:governance
./check-line-budget.sh
pnpm check:knip
pnpm check:jscpd
pnpm format:check
pnpm lint
pnpm build
pnpm typecheck
pnpm test:unit
pnpm test   # requires disposable TEST_DATABASE_URL (PostgreSQL 17)
pnpm audit --audit-level high
```
