# SmartQuote implementation plan

Use [scope and decisions](SMARTQUOTE_SCOPE.md) for boundaries and [progress](IMPLEMENTATION_PROGRESS.md) for current state. The numbered tasks are proposed execution order. Dependencies identify shared work or decisions to check. Each unchecked item is an acceptance criterion. Source links point to the audit baseline. Search by symbol if lines move.

## SQ-01

**Product & Variant Import Accuracy · Critical · D-15**

[Export omits IDs and base prices](../packages/persistence/src/export-service.ts#L25). [Import requires SKU](../packages/contracts/src/import-export.ts#L20). [Preview keeps only the parent ID](../packages/persistence/src/import-service.ts#L191). [Commit updates sibling variants](../packages/persistence/src/import-commit-service.ts#L93).

- [x] Confirm D-15 choices: explicit create/update modes, unchanged blanks, errors for unknown update targets, duplicate rows or conflicting identifiers, `catalogue:manage`/`admin:manage` required for `includePricing` exports, and unused `cost_price_paise`/`min_selling_price_paise` removed from template and import contracts.
- [x] Round-trip Excel-compatible CSV for base products, variants with and without SKU, inherited prices and explicit overrides. Export product and variant IDs, distinguish base and variant pricing, preserve zeroes and legacy templates. Do not create a synthetic variant for a base product.
- [x] Match exact IDs and verify parent ownership using [existing lookup](../packages/persistence/src/catalogue-variants.ts#L34). Only use an approved unique legacy SKU or slug fallback when IDs are absent. Never guess by name or model. Reject mismatched or stale IDs.
- [x] Preserve the resolved target through preview and confirmation. Show changed fields, inherited-price effects, errors and counts. Revalidate before writing. Protect omitted descriptions, publication status, categories, images and prices. Reject invalid amounts instead of silently clearing fields.
- [ ] Verify `import-accuracy.db.test.ts` against a disposable PostgreSQL database (`TEST_DATABASE_URL` required; skipped in sandboxed unit runs).

## SQ-02

**Quotation, basket and delivery integrity · Critical · D-07 for policy changes**

[Enquiry replay](../packages/persistence/src/quotations.ts#L24) can [dispatch again](../apps/api/src/quotations/quotations.routes.ts#L53). [Webhook mapping](../packages/persistence/src/whatsapp-inbound.ts#L102) can regress delivery. [Basket submission](../packages/storefront-features/src/screens/basket.tsx#L21) retains the retry key after edits.

- [x] Deduplicate automatic WhatsApp sends on idempotent enquiry replay; preserve opt-out and consent checks. Keep commercial and delivery states independent. (Live provider resend policy remains pending D-07.)
- [x] Prevent duplicate or stale callbacks from regressing delivery (`delivered` / `read` cannot regress to `sent` or `failed`).
- [x] Lock basket submission synchronously, reuse idempotency keys only for unchanged payloads, retain failed input and enforce notes limit including consent prefix (`maxLength={940}`).
- [x] Verify requested quantity affects pricing only. Show discounts as already included across [print](../packages/admin-features/src/components/admin/quotation-document-sections.tsx#L101), review and [WhatsApp](../packages/persistence/src/quotation-delivery.ts#L32).

## SQ-03

**Shared pricing validation · Critical · D-01 and D-02 only for policy changes**

[Product writes](../apps/api/src/catalogue/products.routes.ts#L190) check fewer rules than the [pricing engine](../packages/contracts/src/pricing.ts#L14).

- [x] Validate merged create and partial update values before commit for products, variants and imports. Reuse [effective pricing inheritance](../packages/persistence/src/pricing.ts#L52), including affected inheriting variants.
- [x] Test fixed, percentage and no discount, zero and omitted values, MRP limits, invalid overrides, quantity bounds and unchanged paise rounding (`catalogue-pricing.test.ts`).

## SQ-04

**Shared API contracts, errors and permissions · High · Coordinate with SQ-05**

[Fastify compilers](../apps/api/src/server.ts#L116) require route schemas. [Import JSON](../apps/api/src/import-export/import-export.routes.ts#L76) illustrates a gap. [Navigation](../packages/admin-features/src/components/admin-nav.tsx#L17) differs from [API guards](../apps/api/src/quotations/quotations.routes.ts#L98).

- [ ] Map retained endpoints to shared Zod requests, responses and error contracts. Cover imports, media, messaging and catalogue. Validate JSON before sending, preserve binary, CSV and external webhook formats, normalize absent versus nullable fields and include request IDs in application errors.
- [ ] Document the permission matrix. Share permission identifiers and action selectors. Test unauthenticated, read-only, manage and direct API access. Enforce permissions on the server and align navigation and buttons.
- [ ] Test public DTOs, exports, cache isolation and logs for hidden pricing and sensitive data. Verify OpenAPI matches retained routes. Avoid expanding retired modules.

## SQ-05

**Catalogue scope cleanup · High · Inventory & ERP removed from roadmap**

- [x] Hide Inventory and ERP Integrations navigation in [admin-nav-items.tsx](../packages/admin-features/src/components/admin-nav-items.tsx) while preserving existing tables, historical migrations and website/WhatsApp integrations. Confirmed zero active stock enforcement in catalogue, basket and quotation paths.
- [x] Keep [inventory tables and foreign keys](../packages/persistence/src/inventory.schema.ts#L15), historical migrations and existing records untouched. No stock engineering.

## SQ-06

**Product management · High · SQ-03 and SQ-04**

- [ ] Fix [slug generation](../packages/admin-features/src/components/workflows/product-create.tsx#L239) for typing, paste and manual overrides. Share applicable create/edit validation and retain unsaved fields during variant and media refresh.
- [ ] Test [draft recovery](../packages/admin-features/src/components/workflows/product-create.tsx#L106) after partial image failure. Save subsequent edits or clearly lock unavailable fields. Avoid duplicate drafts, repeated successful uploads and premature publishing.
- [ ] Keep [mock discovery](../apps/api/src/media/discovery.routes.ts#L32) out of live results. Review [commercial verification](../packages/persistence/src/catalogue-image-discovery.ts#L60) against D-09. Preserve manual uploads. No new provider without approval.

## SQ-07

**Quotation review and editing · High · SQ-02 through SQ-04**

- [x] Derive [available actions](../packages/admin-features/src/components/admin/quotation-status-bar.tsx#L52) from [approved transitions](../packages/contracts/src/quotations.ts#L147) and permissions (`409` `INVALID_QUOTATION_TRANSITION` / `QUOTATION_CONFLICT` preserved at HTTP boundary).
- [x] Verify printable documents and review use stored line and company snapshots where present. Preserve issued amounts after catalogue edits.
- [ ] After remaining D-08 approval, implement authorized creation/editing with a reusable product and variant selector, quantities, search, Apply and Close. Cancel preserves prior selections. Quotation-specific edits leave master records and other quotations unchanged.

## SQ-08

**Shared dialogs · Medium · Reuse during SQ-06 and SQ-07**

- [x] Reuse [WorkflowDialog](../packages/ui/src/workflow-dialog.tsx#L42) for internal workflows with visible Close button, sticky title/footer, scrollable body and inline dirty-discard prompt. Preserve public product URLs and direct admin routes.
- [x] Replace inconsistent browser alerts and confirmations with shared accessible `ConfirmDialog` and `NotificationProvider` feedback across product, quotation, category, brand and integration flows.

## SQ-09

**Responsive primary actions · Medium · SQ-08**

- [ ] Reuse [product](../packages/storefront-features/src/components/storefront/product-action-bar.tsx#L116) and [basket](../packages/storefront-features/src/screens/basket.tsx#L162) patterns. Check lists, editors, selectors, review and import preview.
- [ ] Show one primary action per viewport. Use mobile-only bottom-fixed page CTAs with safe-area and content clearance. Keep desktop actions contextual. Test keyboard overlap, rotation, zoom and disabled states.

## SQ-10

**Mobile-first experience · High · SQ-08 and SQ-09**

- [x] Provide compact mobile views for [products](../packages/admin-features/src/screens/products.tsx), quotations, brands, categories and import preview while retaining desktop tables.
- [x] Debounce [catalogue search](../packages/storefront-features/src/screens/home.tsx), ignore stale responses and keep brand options consistent across pages; batch-load `listQuotations` items and paginate quotations UI.

## SQ-12

**Code quality and documentation · Medium · Review after affected workflows settle**

- [ ] Verify imports, dynamic usage and package exports before cleaning up [ProductFilters](../packages/storefront-features/src/components/storefront/product-filters.tsx#L18), clsx or tailwind-merge. Check cycles, duplicate hooks, hardcoded values and validation drift.
- [ ] Review large home, product create/list and database/auth test files against [line budgets](standards/ENGINEERING_GOVERNANCE.md#L161). Extract coherent responsibilities and document justified exceptions.
- [ ] Reconcile outdated phase instructions and architecture with owner authorization. Preserve decision history. Extend [UI checks](../.github/workflows/ui-ux.yml#L39) to all relevant apps with repeatable regression coverage.

## SQ-13

**Final regression · After approved tasks**

- [ ] Reconcile all task checkboxes, decisions, remaining risks and approved deferrals against scope. Run completion checks across the workspace. Record evidence for each app, API and database change.
- [ ] Verify the full journey from export/edit/import to storefront selection, basket, quotation, review, print and delivery using synthetic data and mocked external providers. Confirm no stock dependency or private price exposure. No deployment.

## SQ-14

**SEO, AEO, GEO, Local SEO, Social Media Optimization & Search-to-Quote · In review**

- [x] Render published catalogue content, canonical links, social cards and structured data using public contracts. Keep basket, quotation, filter and admin pages out of search.
- [x] Generate the public sitemap and robots policy. Support Google and Bing verification and optional public shop details.
- [x] Measure search through basket persistence and check mobile usability. See [validation and setup](deployment/STOREFRONT_DISCOVERY.md).
- [x] Check search, filters, navigation, product configuration, single and multi-item quote requests and Guest Profile on phone, tablet and desktop layouts. Compare local interaction, paint, layout shift, API and bundle measurements. Production field validation remains a release follow-up.

## SQ-15

**Multi-Shop, Centralized Master Data, Dynamic Catalogue & Smart Quotation · PR 6 Ready for Review**

Execution is split into bounded PRs (`One Task = One Branch = One PR`), keeping existing free-tier hosting/PostgreSQL, historical tables/migrations, SQ-14 SEO/performance gains, private pricing rules, and mobile-first low-clutter UI/UX intact.

- **PR 1 — Governance, RBAC Unification & Hidden Route Hardening (Merged via PR #61)**
  - [x] Centralize canonical permissions (`@palnadu/contracts/auth`) and shared `slugify`, fix `admin:manage` access across catalogue CRUD routes, align `pricing:manage` private export gating, and fix `clearPrimaryImages` sibling clearing.
  - [x] Disable legacy `inventory` and `integrations` HTTP plugins by default (`LEGACY_INVENTORY_ENABLED=false`, `LEGACY_INTEGRATIONS_ENABLED=false`) without deleting historical tables/migrations, and fail closed (`403`) on unconfigured integration webhooks.
- **PR 2A — Multi-Shop Database Foundation (Merged via PR #62)**
  - [x] Add `shops` and `shop_memberships` tables, additive `shop_id` columns/indexes and safe backfills preserving existing records and historical quotations, reserved slug protection, versioned Terms & Privacy acceptance, and authenticated shop management (`/api/v1/admin/shops` and mobile-friendly `/admin/shops`) without exposing existing business data to newly created shops or enabling public registration.
- **PR 2B — Strict Server-Side Tenant Isolation (Merged via PR #63)**
  - [x] Add centralized admin `requireShopContext` (active membership + active shop, never bypassing via `super_admin:manage`, rejecting missing/ambiguous context cleanly) and independent public `resolvePublicShopContext`.
  - [x] Enforce mandatory `shopId` scoping across all catalogue, pricing, quotation, guest session, PDF, import/export, discovery, media upload path, and shop settings persistence/API layers, blocking cross-shop references (`brandId`, `categoryIds`, `targetProductId`, `variantId`, CSV IDs/SKUs).
  - [x] Isolate per-shop `catalogue-revision`, HTTP `ETag`/`Vary` headers, revalidation tags, API client `x-shop-id` context, per-shop guest session cookies, and storefront `localStorage` basket keys, verified with multi-shop Postgres integration tests.
- **PR 2C — Shop-Scoped Storefront Routing, Branding & Get Quote Links (Merged via PR #64)**
  - [x] Add path-based `/s/<shopSlug>` storefront routing (`apps/web`, `apps/storefront`), independent shop branding and quotation PDF headers, shop-scoped SEO metadata/JSON-LD/sitemaps preserving SQ-14, and copyable storefront/product Get Quote links.
- **PR 2D — Authentication & Password Security Hardening (Merged via PR #65)**
  - [x] Benchmark Node `crypto.argon2` vs existing `scrypt` (`crypto.ts`) for memory/concurrency; harden login, logout, self-service password change, session rotation on auth state changes, rate limiting, and common-password checks while keeping public registration disabled.
- **PR 2E — Email Ownership Verification & Password Recovery (Blocked until Email Provider Approved)**
  - [ ] Configure owner-approved email provider/credentials, add hashed expiring single-use email verification and password reset tokens (reusing token patterns safely without leaking tokens), and enable public shop-owner registration.
- **PR 3 — Centralized Master Data (`Global`, `Shop-Specific`, `Product-Specific`) & Models (Merged via PR #66)**
  - [x] Add scoped master data tables/contracts for categories, brands, reusable models, brand-model relationships, optional/compatible models, attributes, units, and options; keep shop-created data private by default with explicit sharing and Super Admin review/promotion/canonical linking.
- **PR 4 — Dynamic Product Forms & Inline Master Data Creation (Merged via PR #67)**
  - [x] Replace fixed classification/spec inputs in `product-create.tsx` and `products-detail.tsx` with schema-driven fields from category/attribute/model defs (conditional & multi-value), inline creation modals in product workflows, product duplication, and CSV compatibility.
- **PR 5 — Smart Quotation Phase (Mixed Catalogue + Unlisted Requests & Revisions · Merged via PR #68)**
  - [x] Extend basket/quotation schemas/services (`quotations.ts`, `quotation-pdf.ts`) to support unlisted customer product requests alongside catalogue items, optional auto-issuance with `Price Awaited` items and response timeframe, incremental price confirmation keeping prior quoted prices immutable under same ref + revision history, and `Not Available` exclusion from totals.
- **PR 6 — Practical Testing & Production Readiness (Ready for Review)**
  - [x] Verify representative shop fixtures (Mobile, Laptop, CCTV) in PostgreSQL 17 integration suite (`practical-multi-shop.db.test.ts`), run live headless Chromium responsive sweep (`320×568`–`1280×800`) against built `apps/storefront`, `apps/web`, and `apps/admin` backed by live Fastify + PostgreSQL 17, and document free-tier deployment posture (`render.yaml`, `RUNBOOK.md`) with cloud quota/backup & PR 2E email-provider checks called out as owner release gates.

### Consolidated Gap Analysis (PR 2B–PR 6)

| Phase     | Existing Baseline                                                                               | Confirmed Gaps & Dependencies                                                                                                                                                                                     | Blockers / Controls                                       |
| --------- | ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| **PR 2B** | `shops`, `shop_memberships`, `shop_id` columns & scoped indexes (`0013`), `/api/v1/admin/shops` | Missing `requireShopContext` & `resolvePublicShopContext`; unscoped persistence queries, imports/exports, media paths, shop profile reads, guest session/cookie scoping, `catalogue-revision`, and basket storage | Keep external multi-shop exposure disabled until verified |
| **PR 2C** | SQ-14 SEO (`apps/web`, `apps/storefront`), sitemap/robots, `CompanyProfile`, `quotation-pdf.ts` | Missing `/s/[shopSlug]` route tree, tenant metadata/JSON-LD, shop logo/profile on public pages & PDFs, copyable Get Quote links                                                                                   | Depends on PR 2B isolation                                |
| **PR 2D** | Normalized email uniqueness, `scrypt` (`crypto.ts`), `admin_sessions`, login rate limit         | Missing password change, session rotation, common-password guard, Argon2id compatibility/memory benchmark                                                                                                         | Public registration stays off until PR 2E                 |
| **PR 2E** | Dormant `guest_email_tokens` (`0012`)                                                           | Zero email provider/credentials configured in `.env`, `server-config`, or `render.yaml`                                                                                                                           | **Blocked:** awaiting owner email provider approval       |
| **PR 3**  | Shop-scoped `brands`/`categories`, text `model`, JSONB `specifications`                         | Missing `global`/`shop`/`product` scope tables, reusable models, brand-model/compatible-model defs, attributes/units, promotion workflow                                                                          | Preserve existing master data as shop-specific            |
| **PR 4**  | Fixed `product-create.tsx`, `products-detail.tsx`, CSV v2                                       | Dynamic category/attribute form generation, inline master-data creation, product duplication                                                                                                                      | Depends on PR 3 schemas                                   |
| **PR 5**  | `quotation_requests`/`items`, D-08 transitions, Guest Profile & PDF share                       | Unlisted line items, partial auto-issue, `Price Awaited`, timeframe setting, immutable revisions, `Not Available` exclusion                                                                                       | Preserve historical quotation snapshots                   |
| **PR 6**  | Unit + Postgres integration suite, Render/Vercel free-tier baseline                             | Full multi-shop E2E fixtures (Mobile/Laptop/CCTV), responsive Chromium pass, DB quota/expiry/backup confirmation                                                                                                  | Final release gate before production                      |

Advanced OCR, inventory/ERP stock sync, paid notification gateways, subscription billing, custom domains, and dedicated cloud provisioning remain deferred outside SQ-15.

## Completion checks

Apply to each implementation task. Record results and reasons for unrun or inapplicable checks in [progress](IMPLEMENTATION_PROGRESS.md). A blocked required check remains open.

- Review scope, dependencies and diff. Add focused regression tests. Check permissions, privacy, compatibility, existing business rules and documentation.
- From the repository root use the Node and pnpm versions in [package.json](../package.json). Run applicable checks below. The current typecheck and test scripts each include a build.
- Use a fresh disposable local PostgreSQL database for the full suite. Verify TEST_DATABASE_URL and any database settings loaded from the environment before running it. Never use production. For schema changes test fresh install, upgrades, repeat migrations and synthetic historical records. Unit-only results cannot establish database safety.

```sh
pnpm install --frozen-lockfile
pnpm check:workspace
pnpm check:governance
pnpm format:check
pnpm lint --max-warnings 0
pnpm typecheck
pnpm test
pnpm audit --audit-level high
```

For UI changes test relevant apps at representative phone, landscape, tablet and desktop sizes. Suggested widths and heights are 320×568, 375×667, 390×844, 667×375, 768×1024, 1280×800 and 1440×900 pending D-16. Record actual browser, viewport, mocks and limitations. Include slow responses, keyboard navigation and state restoration. Never claim physical device coverage from emulation.
