# SmartQuote scope

Owner clarification, 2026-12-15. Start a new session with [progress](IMPLEMENTATION_PROGRESS.md). The [plan](IMPLEMENTATION_PLAN.md) describes proposed work. A task entry does not grant permission to implement it.

## Product boundaries

SmartQuote manages a product catalogue and customer quotations. Keep products, variants, optional catalogue codes, images, pricing, discounts, CSV import/export, public browsing, basket, quotation review, printing and delivery. Protect private pricing across public responses, client caches and logs.

- Quantity means the amount a customer requests. Validate the published product, variant ownership and requested quantity. Never check stock, reserve it, deduct it or trigger movements.
- Simple display copy such as “Available for quotation” may use existing catalogue information. Never imply a verified stock count. No new availability field is required.
- Exclude inventory, warehouses, balances, locations, reservations, inward/outward transactions, negative-stock rules, alerts and ERP management or synchronization. Phase 1B and D-04 are removed from this roadmap. Existing inventory and ERP modules require dependency review only until retirement is authorized. Preserve website REST integrations and WhatsApp delivery.
- Use existing product and variant UUIDs. Keep optional SKU data used by search, documents and legacy files. No mandatory SKU system, new code registry or native Excel dependency. Current uploads accept CSV, including CSV saved from Excel.
- Preserve quotation snapshots, existing pricing arithmetic, rounding and master data separation. Quotation edits must never modify master products or other quotations. Migration 0011 backfilled legacy descriptions from then-current records. Older descriptions cannot be reconstructed from that backfill.
- Approved D-08 transitions are submitted → draft, issued or rejected, draft → issued or rejected, issued → delivered. Delivered and rejected are terminal. Same-status requests are no-ops. Keep messaging delivery separate from commercial status.
- Use mobile-first layouts, reusable full-screen workflow dialogs with visible Close, mobile-only bottom-fixed page actions and contextual desktop actions. Preserve parent scroll, filters, selections, unsaved input and accessible keyboard operation.

## Existing architecture to preserve

| Location                                                  | Responsibility                                                                                                                   |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `apps/admin`, `apps/storefront`, `apps/web`               | Separate Next.js applications and route trees. Web combines public and admin routes.                                             |
| `packages/admin-features`, `packages/storefront-features` | Shared screens, hooks, orchestration and page state                                                                              |
| `packages/ui`                                             | Shared dialogs, form controls, activity, feedback and notifications                                                              |
| `packages/api-client`                                     | Shared transport and feature clients. Standalone storefront uses browser credential defaults. Combined web includes credentials. |
| `packages/contracts`                                      | Shared Zod requests, responses, DTOs, validation and pure rules. Keep React, storage and database logic outside.                 |
| `apps/api`, `packages/server-config`                      | Fastify, server authorization, request and response validation, configuration                                                    |
| `packages/persistence`                                    | Existing services, transactions, Drizzle and PostgreSQL repositories                                                             |

Keep the basket key `palnadu_quote_basket` and product/variant identity. Preserve per-client cache isolation, request deduplication, 30-second product list/detail caches, 60-second category/brand caches and uncached enquiry submissions and recommendations. See [current architecture](architecture/INITIAL_ARCHITECTURE.md#L1190).

## Governance and decisions

Before implementation read [repository instructions](../AGENTS.md), [engineering governance](standards/ENGINEERING_GOVERNANCE.md), [architecture](architecture/INITIAL_ARCHITECTURE.md) and [decision register](architecture/DECISION_REGISTER.md). Follow local instructions in any IDE. Work off main, preserve existing changes and avoid speculative packages, abstractions, dependencies and infrastructure. No production data, deployment or publishing.

The repository instructions still describe Phase 2 only. The working tree contains later applications. This scope records the owner's direction without rewriting historical approvals. Resolve any conflicting authorization before affected work. Record decisions and deferrals under the [approval process](architecture/DECISION_REGISTER.md#L450). Do not infer approval from a recommendation.

| Decision   | Open boundary                                                                                                                            |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| D-15       | Import identity fallback, blank fields, partial commits, size, version compatibility and private export permissions                      |
| D-01, D-02 | Tax, discount and rounding policy changes                                                                                                |
| D-07       | Automated messaging, consent and resend policy                                                                                           |
| D-08       | Editing, overrides, revisions, expiry, reissue and document policy beyond [approved transitions](architecture/DECISION_REGISTER.md#L466) |
| D-09       | Discovery providers and rights evidence                                                                                                  |
| D-16       | Supported browsers, accessibility evidence and performance budgets                                                                       |

## Active Release Gates

- **PR 2E (Email verification & password recovery):** Public shop-owner self-registration remains disabled until an owner-approved email provider and credentials are configured.
- **Cloud hosting verification:** Confirm managed PostgreSQL (`render.yaml` / Prisma Postgres) storage quotas, snapshot backups, and expiry terms in cloud dashboards prior to production release.
- **Retired modules:** Legacy inventory and ERP integration HTTP plugins remain disabled by default (`LEGACY_INVENTORY_ENABLED=false`, `LEGACY_INTEGRATIONS_ENABLED=false`) while historical migrations and schema tables remain intact.

Treat retirement of existing interfaces and destructive migrations as separate decisions. Historical migrations remain intact.
