# Palnadu.dev Smart Pricing (SmartQuote)

Multi-shop product catalogue and private quotation platform with public storefronts, server-authoritative pricing, immutable quotation snapshots, and WhatsApp delivery workflows.

## Workspace Overview

- `apps/api`: Fastify 5 REST API, RBAC, tenant isolation, PDF generation, and webhooks.
- `apps/storefront`: Customer-facing Next.js 15 catalogue and quote basket application.
- `apps/admin`: Shop and platform administration Next.js 15 application.
- `apps/web`: Combined Next.js 15 platform, storefront, and admin application.
- `packages/contracts`: Shared Zod schemas, DTOs, permissions, and pure pricing/validation rules.
- `packages/persistence`: Drizzle ORM schemas, PostgreSQL migrations (`drizzle/`), and repositories.
- `packages/server-config`: Validated environment configuration.
- `packages/api-client`: Typed HTTP client and storefront transport.
- `packages/ui`, `packages/storefront-features`, `packages/admin-features`: Shared design tokens, components, and screens.

## Prerequisites

- Node.js `>=24.0.0`
- `pnpm@11.2.2` (pinned via Corepack)
- PostgreSQL 17 for migrations and database integration tests

## Setup & Local Checks

```sh
corepack pnpm install --frozen-lockfile
cp .env.example .env
```

Never commit `.env`, reuse example credentials in production, or point `TEST_DATABASE_URL` at production data.

## Daily Local Development

Start the managed local development stack (`tsc -b --watch`, `apps/api` on `127.0.0.1:3001`, and `apps/web` on `127.0.0.1:3000`):

```sh
pnpm dev          # Foreground supervisor (Ctrl+C stops all services cleanly)
pnpm dev:start    # Background start with readiness checks (logs in .palnadu-dev/logs/)
pnpm dev:status   # Show supervisor, service ports, HTTP health/ready, and DB status
pnpm dev:restart  # Gracefully stop and restart background dev services
pnpm dev:stop     # Gracefully stop managed dev services
pnpm dev:recover  # Clean stale workspace-owned ports/.next-dev and rebuild shared packages
```

Optional flags: pass `--all` to also run `apps/storefront` (`:3002`) and `apps/admin` (`:3003`), or `--apps=web,storefront`.

- Next.js build directories are isolated by mode: `.next-dev` (`next dev`), `.next` (`pnpm build` / production), and `.next-verify` (`pnpm test:ui`).
- Shared package edits in `packages/ui`, `packages/storefront-features`, `packages/admin-features`, `packages/api-client`, and `packages/contracts` propagate without manual cache deletion or full rebuilds.
- Database migrations stay decoupled from frontend restarts: run `pnpm db:ready` to verify connectivity and `pnpm db:migrate` only when applying schema changes.

## Local Checks

```sh
pnpm check:workspace
pnpm check:governance
pnpm format:check
pnpm lint
pnpm build
pnpm typecheck
pnpm test:unit
pnpm db:ready
pnpm db:check
pnpm db:migrate
pnpm test
pnpm audit --audit-level high
```

`pnpm test:unit` runs without PostgreSQL; `pnpm test` runs the full unit and database integration suite against `TEST_DATABASE_URL`.

## Governance & Operations

- AI & engineering entry point: [`AGENTS.md`](AGENTS.md)
- Mandatory engineering standard: [`docs/standards/ENGINEERING_GOVERNANCE.md`](docs/standards/ENGINEERING_GOVERNANCE.md)
- Architecture & owner decisions: [`docs/architecture/INITIAL_ARCHITECTURE.md`](docs/architecture/INITIAL_ARCHITECTURE.md), [`docs/architecture/DECISION_REGISTER.md`](docs/architecture/DECISION_REGISTER.md), [`docs/SMARTQUOTE_SCOPE.md`](docs/SMARTQUOTE_SCOPE.md)
- Deployment & verification: [`docs/deployment/RUNBOOK.md`](docs/deployment/RUNBOOK.md), [`docs/deployment/SMOKE_TESTS.md`](docs/deployment/SMOKE_TESTS.md), [`docs/deployment/STOREFRONT_DISCOVERY.md`](docs/deployment/STOREFRONT_DISCOVERY.md)
