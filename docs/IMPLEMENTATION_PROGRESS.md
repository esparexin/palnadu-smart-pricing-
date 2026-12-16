# SmartQuote handoff

**Start here in any AI IDE.** Open the repository root. Read [scope](SMARTQUOTE_SCOPE.md), then the active section in the [plan](IMPLEMENTATION_PLAN.md). Use the governance references in scope before implementation. No chat history or IDE-specific extension is needed.

## Current handoff

- 2026-12-16 (`feat/sq15-pr2a-multi-shop-foundation`, after PR #61 `5dfb834`). Completed SQ-15 PR 2A (Multi-Shop Database Foundation) with PR 2 split into sequential PRs 2A–2E in [DECISION_REGISTER.md](architecture/DECISION_REGISTER.md) and [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md#sq-15):
  - Added `@palnadu/contracts/shops` (`RESERVED_SHOP_SLUGS`, `LEGAL_DOCUMENT_VERSIONS`, `ShopSlugSchema`, `AdminShopCreateSchema`, `AdminShopUpdateSchema`, `ShopWithMembershipSchema`) and `PERMISSION_GROUPS.SHOP_READ`/`SHOP_MANAGE` in `@palnadu/contracts/auth`.
  - Added `shops` & `shop_memberships` schemas (`packages/persistence/src/shops.schema.ts`), split relation schema into `catalogue-relations.schema.ts`, added additive `shop_id` columns & shop-scoped indexes/unique constraints across `brands`, `categories`, `products`, `product_variants`, `quotation_requests`, `guest_sessions`, and `import_batches`, and generated `0013_multi_shop_foundation.sql` with transactional default-shop seeding from `company_settings` (`DEFAULT_SHOP_ID`) and `admin_users` membership backfill.
  - Added `shops.ts`/`shops.helpers.ts`, `shopsRoutes` (`/api/v1/admin/shops`), CSRF hook on `shopsPlugin`, `ShopsClient` (`packages/api-client`), `seed-admin` default-shop owner assignment, `toProductDetailDto` explicit field projection omitting `shopId`, and mobile-first `/admin/shops` management UI (`ShopFormModal`, `ShopFormFields`, `AdminShopsScreen`). Public self-registration remains disabled and new shops cannot access existing default-shop business data.
  - Verified populated `0000`–`0012` → `0013` upgrade migration on disposable PostgreSQL 17 (preserving legacy `company_settings`, memberships, catalogue, variants, quotations, guests, and imports under `DEFAULT_SHOP_ID`), repeat idempotent `drizzle-kit migrate` (`db:check` passed), `check:workspace`, `check:governance`, `format:check`, `eslint . --max-warnings 0`, `build`, `typecheck`, `75/75` unit files (`403` tests), `81/81` full serial Vitest files (`463` tests including `shops.db.test.ts` on PostgreSQL 17), and `pnpm audit --audit-level high` (0 known vulnerabilities). Ephemeral container removed. PR 2B–2E & PR 3–5 await PR 2A review/merge.

- 2026-12-16 (`feat/sq15-pr1-governance-rbac-hardening`). Completed SQ-15 PR 1 (Governance, RBAC Unification & Hidden Route Hardening) and reconciled SQ-15 owner decisions in [DECISION_REGISTER.md](architecture/DECISION_REGISTER.md) and [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md#sq-15):
  - Added centralized `@palnadu/contracts/auth` (`CANONICAL_PERMISSIONS`, `CanonicalPermissionSchema`, `PERMISSION_GROUPS`, `hasAnyPermission`) and unified `slugify` in `@palnadu/contracts` (replacing duplicates in `brand-modal.tsx`, `category-modal.tsx`, `product-create.tsx`, and `import-metadata.ts`).
  - Fixed `admin:manage` authorization across catalogue routes (`products`, `categories`, `brands`, `variants`, `images`, `relationships`), aligned route/nav permissions cleanly to `PERMISSION_GROUPS`, and allowed `pricing:manage` (alongside `catalogue:manage`/`admin:manage`) for `includePricing` CSV exports while keeping `catalogue:read`-only users blocked (`403`).
  - Gated legacy `inventory` and `integrations` HTTP plugins off by default (`LEGACY_INVENTORY_ENABLED=false`, `LEGACY_INTEGRATIONS_ENABLED=false`) while keeping historical tables/migrations untouched, and hardened integration webhooks against missing secrets (`403 WEBHOOK_SECRET_NOT_CONFIGURED`) and non-UUID connector IDs (`400`) with `requestId` error symmetry.
  - Fixed `clearPrimaryImages(db, productId, excludeId)` in `packages/persistence/src/catalogue-images.ts` to preserve `excludeId` via `ne(productImages.id, excludeId)`.
  - Verified `check:workspace`, `check:governance`, `format:check`, `eslint . --max-warnings 0`, `build`, `typecheck`, `73/73` unit files (`399` tests), and full serial `78/78` files (`456` tests) against disposable PostgreSQL 17 (`drizzle-kit migrate` + `--no-file-parallelism`). Ephemeral container removed. PR 2–5 (`shops`, centralized master data & models, dynamic forms, Smart Quotation phase) await PR 1 review/merge.

- 2026-12-16 (`feat/seo-search-to-quote`, after PR #59). SQ-14 is ready for owner review. [Setup and local measurements](deployment/STOREFRONT_DISCOVERY.md) cover both public Next hosts. Shared public contracts drive server rendering, social previews, canonical URLs, structured data and sitemap discovery. The admin app also sends noindex. The follow-up streamlined discovery and basket actions, fixed duplicate additions and preserved in-memory Guest Profile and quote drafts. Pricing, approvals, PDF sharing, APIs and the database remain unchanged.
  - The frozen offline install, workspace, governance, formatting, zero-warning lint, builds, type checks and high-severity audit passed. All 447 tests passed with disposable PostgreSQL 17, including 33 focused storefront and client checks. The container was removed.
  - A repeat parallel run hit a duplicate PostgreSQL type while two test files migrated the same empty database. Use Vitest with `--no-file-parallelism` on a fresh disposable database to avoid the race. No migration changes were made.
  - Local Chrome with synthetic API responses checked rendered HTML, social images, sitemap, robots, verification tags, filters, private headers and missing products. Tested delayed search, keyboard selection, product navigation and saved basket restoration at 320×568, 375×667, 390×844, 667×375, 768×1024, 1280×800 and 1440×900. No physical device, production, live search console or external provider checks.
  - The UI follow-up exercised Chrome and Playwright WebKit with real product photos and synthetic records. See [measurements and limitations](deployment/STOREFRONT_DISCOVERY.md#sq-14-storefront-follow-up). The pre-existing 264-line quotations screen gained only a CSS scope class to avoid changing private actions. Other touched source files fit the 249-line review target.
  - Follow-up optimization cut catalogue First-Load JS from 155 kB to 116 kB (`-39 kB`), wire JS transfer (`-20.5%` desktop / `-24.7%` mobile), and LCP WebP transfer bytes (`-33.2%` desktop / `-15.0%` mobile) via `@palnadu/contracts/pricing-disclosures` subpath isolation, dynamic `WorkflowDialog` loading, native `<img srcSet>` + React 19 `preload`, and tighter Next `images` breakpoints (`q=70` grid/thumbs). Lab Chrome runs recorded `0` pre-interaction CLS and `564 ms` mobile 4x-CPU/Slow-4G LCP (`0.56 s`).
  - [SQ-15](IMPLEMENTATION_PLAN.md#sq-15) is the next proposal for centralized master data and a dynamic product catalogue. Keep advanced OCR on the future list.

- 2026-12-16 (`feat/simplify-guest-quotations-pdf-share`, post-PR #58). Simplified Guest Quotations and added native PDF sharing:
  - Removed MSG91 email provider config, verification/recovery tokens/routes (`guest-email.routes.ts`, `guest-email*.ts`, `email-msg91.ts`, `email-config.ts`), and email-verification/recovery UI while leaving migration `0012` columns/table dormant and non-destructive.
  - Preserved cookie-based Guest Profile (`guest_sessions`), optional contact email updates, WhatsApp auto-dispatch suppression (`WHATSAPP_AUTO_DISPATCH_ENABLED=false`), admin-approved quotation lifecycle, and multi-page PDF export (`quotation-pdf.ts`).
  - Added centralized View, Print, Download PDF, and Web Share API PDF file sharing (`@palnadu/ui/pdf-share` — shares only the `application/pdf` `File` with automatic PDF download fallback when unsupported, never sharing private URLs or guest tokens).
  - Next planned task (after PR review & merge): [SQ-14](IMPLEMENTATION_PLAN.md#sq-14) — SEO, AEO, GEO, Local SEO, Social Media Optimization & Lightning-Fast Search-to-Quote.

- 2026-12-15 (`feat/guest-quotations-email-delivery`, merged via PR #58). Implemented Guest Profile, My Quotations, and optional secondary MSG91 Email Delivery:
  - Added signed `HttpOnly` cookie-based `guest_sessions`, `guest_email_tokens`, and `quotation_requests` ownership/email columns (`drizzle/0012_guest_quotations_email.sql`).
  - Centralized `WHATSAPP_AUTO_DISPATCH_ENABLED` (default `false`, preventing failed WhatsApp rows), `GUEST_SESSION_TTL_DAYS`, `PUBLIC_APP_URL`, `EMAIL_ENABLED`, and MSG91 Email API configuration in `@palnadu/server-config`.
  - Enforced server-side ownership, CSRF + rate limiting, strict hiding of unissued pricing/PDF (`409 QUOTATION_NOT_ISSUED`), in-profile email correction without duplicate quotations, verified-only recovery/access links, shared `@palnadu/ui/quotation-document`, and multi-page PDF export (`quotation-pdf.ts`).
  - Added responsive `/quotations` screen (desktop & mobile) in `@palnadu/storefront-features`, `apps/web`, and `apps/storefront` with Guest Profile prefill on `/basket`.
  - Ephemeral PostgreSQL 17 (`127.0.0.1:55439`): `drizzle-kit check`, repeat `db:migrate`, **5 DB test files / 57 tests passed**, and live Chromium E2E across `375x667`, `768x1024`, and `1280x800` passed (`0` console/page errors, verified PDF bytes, zero failed WhatsApp rows).
  - Genuine external environment gate: live MSG91 account key and verified sender domain/address are not configured in `.env`; live email sending requires configuring `EMAIL_ENABLED=true`, `MSG91_AUTH_KEY`, `MSG91_EMAIL_FROM`, and `PUBLIC_APP_URL`.
  - Next planned task (after current PR is reviewed & merged): [SQ-14](IMPLEMENTATION_PLAN.md#sq-14) — SEO, AEO, GEO, Local SEO, Social Media Optimization & Lightning-Fast Search-to-Quote.

- 2026-12-15 (merged via PR #57). Completed revised SmartQuote stabilization and UI/UX remediation:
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
| [SQ-14](IMPLEMENTATION_PLAN.md#sq-14) | Done        | Merged via PR #60 (`c836972`)                                              |
| [SQ-15](IMPLEMENTATION_PLAN.md#sq-15) | In progress | PR 1 merged (`#61`); PR 2A ready for review; PR 2B–2E & 3–5 pending        |

## Resume protocol

1. Check `git status --short --branch`. Inspect current changes and the active task's relevant files. Coordinate edits if another IDE is working on the same files.
2. Select one explicitly authorized task. Read its dependencies and unchecked items. Reuse earlier findings and investigate only changed or uncertain assumptions. If blocked, record the exact decision or failure and continue independent authorized checks.
3. Set the row to In progress. Tick plan items only when verified. Use Blocked for unresolved work. Mark Done only after the [completion checks](IMPLEMENTATION_PLAN.md#completion-checks) pass. Record approved deferrals separately.
4. Update the current handoff and ledger in the same change. Keep a short dated entry with task ID, changed paths or commit, checks with results, omissions, decisions, risks and next action. Never store secrets, customer data or large logs.

## Portable prompt

> Read docs/IMPLEMENTATION_PROGRESS.md and follow its resume protocol. Work on the next authorized task only. Preserve existing edits and business rules. Update the checklist and handoff with evidence. Report changed files, checks, blockers and next action briefly. If implementation is not authorized, stay read-only.
