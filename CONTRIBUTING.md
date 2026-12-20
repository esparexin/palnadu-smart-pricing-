# Contributing to Palnadu Smart Pricing

All contributors must follow [`AGENTS.md`](AGENTS.md) and [`docs/standards/ENGINEERING_GOVERNANCE.md`](docs/standards/ENGINEERING_GOVERNANCE.md).

## Workflow

1. **Branching:** Never commit directly to `main`. Branch from up-to-date `main`:
   ```sh
   git checkout main
   git pull origin main
   git checkout -b feat/your-feature-name
   ```
2. **Scope:** One pull request = one problem category. Keep PRs focused without unrelated refactoring or silent business-logic/API changes.
3. **Workspace Boundaries:**
   - `packages/contracts`: Leaf schemas, permissions, and pure business calculations.
   - `packages/server-config`: Validated server environment configuration.
   - `packages/persistence`: Drizzle schema, migrations, and PostgreSQL repositories.
   - `apps/api`: Fastify routes, auth/shop guards, and composition.
   - `packages/ui`, `packages/storefront-features`, `packages/admin-features`, `packages/api-client`: Shared frontend tokens, components, screens, and transport.
   - `apps/web`, `apps/storefront`, `apps/admin`: Thin Next.js App Router shells (`<= 100` lines).
4. **Local Verification:** Run all applicable checks before opening a PR:
   ```sh
   pnpm check:workspace
   pnpm check:governance
   pnpm format:check
   pnpm lint
   pnpm build
   pnpm typecheck
   pnpm test:unit
   pnpm audit --audit-level high
   ```
   When PostgreSQL is available, set a disposable `TEST_DATABASE_URL` and run `pnpm test`.

## Pull Request Requirements

- Use Conventional Commits titles (`feat(...)`, `fix(...)`, `refactor(...)`, `chore(...)`, `docs(...)`).
- Complete [`.github/pull_request_template.md`](.github/pull_request_template.md).
- Pass all CI workflows (`ci.yml`, `architecture.yml`, `security.yml`, `ui-ux.yml`) and review per [`.github/CODEOWNERS`](.github/CODEOWNERS).
