# Palnadu.dev Smart Pricing — Architecture Decision Register

- **Status:** In progress; foundation direction for D-17, standalone D-03,
  D-06, and D-13 is approved. ERP-connected D-03 cases,
  D-13 private API authentication, and D-01–D-02, D-04–D-05,
  D-07–D-12, D-14–D-16, D-18–D-19 remain pending. Phase 2 database/backend
  foundation scope is separately authorized; no pending business decision is
  changed by that authorization.
- **Project:** Palnadu.dev Smart Pricing
- **Tracking:** [Issue #2](https://github.com/esparexin/palnadu-smart-pricing-/issues/2)
- **Related specification:** [INITIAL_ARCHITECTURE.md](./INITIAL_ARCHITECTURE.md)

This register is the authoritative record of owner decisions and pending
choices identified by the architecture review. Recommendations remain proposals
unless an owner decision is recorded below. Items marked as blocking must be
resolved before implementing their affected feature or production phase; they
do not authorize code or service provisioning.

## Frozen constraints (not open choices)

- Build a complete standalone product first. Each client installation owns its
  application data and credentials; there is no centralized multi-tenant runtime.
- Existing client websites can integrate without being rebuilt.
- Product management includes manual entry, Excel/CSV import and export, large
  catalogues, models/specifications/variants, and multiple product images.
- Inventory is optional. When Smart Pricing owns enabled stock, the default
  minimum threshold is 1 unit and global/product overrides are supported.
- Image discovery is hybrid and requires product-match and commercial-rights
  review. Google is a discovery source, not proof of commercial-use rights.
- Pricing and quotations are server-authoritative; public catalogue surfaces
  do not expose hidden prices; issued quotation values are immutable snapshots.
- Sales velocity uses actual invoice/dispatch data, not browsing or quotations.
- ERP, WhatsApp, and future business/messaging integrations use client-specific
  credentials and replaceable adapters. Do not expose local Tally ports.
- The proposed stack includes TypeScript, pnpm, Next.js, Node.js, Fastify,
  PostgreSQL, Drizzle, Zod, R2/S3-compatible storage, Sharp, and PostgreSQL jobs.
  Redis remains deferred until justified by measured need.

## Decision register

### D-01 — Launch market, currency, locale, and tax

- **Current understanding:** No launch jurisdiction, supported currencies,
  languages, tax model, tax-inclusive display policy, or legal invoice
  requirements are confirmed.
- **Options:** One launch jurisdiction/currency; a defined list of currencies
  and locales; or a broader configurable tax/currency framework.
- **Recommendation:** Launch with an explicitly named jurisdiction and currency
  set. Represent currency codes and tax rules explicitly; configure, do not
  hardcode, tax behavior. Obtain qualified review for local invoice/tax rules.
- **Business impact:** Customer-facing totals, legal documents, display language,
  and compliance obligations.
- **Technical impact:** Money precision, rounding, quote snapshot schema, tax
  configuration, localization, and timestamps.
- **Blocks implementation:** Yes — pricing, quotation, invoice/document
  generation, and launch-market copy; not neutral repository setup.
- **Required owner approval:** Project owner; tax/legal specialist where needed.

### D-02 — Discount calculation, caps, and rounding

- **Current understanding:** Fixed and percentage discounts are required;
  offer cannot be negative, discount cannot exceed MRP, and price calculations
  are server-authoritative. Whether the offer itself may exceed MRP, the
  discount base, and stacking order are not defined.
- **Options:** Allow or prohibit offer greater than MRP; apply discount to MRP
  or offer price; allow/disallow stacking; select priority, best-discount, or
  explicit per-quote selection; define currency/unit precision and line-vs-total
  rounding.
- **Recommendation:** Approve example-based rules for every combination,
  boundary, expiry, quantity, tax, and rounding case before choosing schema/API.
  Never infer precedence from row order.
- **Business impact:** Different choices produce materially different payable
  totals and customer expectations.
- **Technical impact:** Pricing engine, discount assignment, effective dates,
  validation, persistence constraints, and immutable quote lines.
- **Blocks implementation:** Yes — pricing engine and quotations.
- **Required owner approval:** Project owner with finance/tax reviewer.

### D-03 — Product master and field-level ERP ownership

- **Current understanding:** Every entity must have one authority. Smart
  Pricing is approved as product master for new standalone installations.
  Product/field ownership and sync direction for ERP-connected installations
  remain unconfirmed.
- **Options:** Smart Pricing master; ERP master; or field-by-field ownership
  with explicit synchronization direction and conflict rules.
- **Recommendation:** Start new installations with Smart Pricing as master only
  when approved; otherwise choose a single ERP product master. Persist mapping,
  version/cursor, direction, and conflict policy per provider/entity.
- **Business impact:** Prevents duplicated or overwritten catalogue records and
  clarifies which system staff should edit.
- **Technical impact:** Product CRUD permissions, external mappings, sync
  idempotency, conflict queues, and import/update behavior.
- **Blocks implementation:** Resolved for Smart Pricing-owned catalogue data
  in new standalone installations. ERP synchronization and any catalogue
  mutation that would conflict with an external master remain blocked.
- **Required owner approval:** Project owner and the client's system owner.
- **Owner decision:** Approved by the project owner on 2026-11-14: Smart
  Pricing is the product master for new standalone installations. For an
  installation connected to an ERP, product/field ownership and sync direction
  remain pending and must be approved before synchronization.

### D-04 — Inventory ownership, scope, and alert semantics

- **Current understanding:** Inventory can be disabled or owned by Smart Pricing
  or an ERP. The Smart Pricing-owned default minimum threshold is 1, with global
  and product overrides. Locations, reservation, negative stock, returns,
  critical thresholds, alert channels, and acknowledgement behavior are open.
- **Options:** Single stock location or multiple locations; quote-only
  availability or reservations; allow/disallow negative balances; separate
  critical threshold and notification policy.
- **Recommendation:** Keep inventory disabled unless selected. For local stock,
  begin with one explicitly scoped balance and immutable movements; configure
  low/critical thresholds and notification behavior. Do not reserve stock for
  quotations absent explicit approval.
- **Business impact:** Availability promises, stock alerts, staff workflow, and
  risk of overselling.
- **Technical impact:** Inventory location keys, movement ledger, concurrency,
  projections, event deduplication, and notification adapter.
- **Blocks implementation:** Yes — inventory/alerts and any quote behavior
  dependent on availability; not catalogue work while disabled.
- **Required owner approval:** Project owner and inventory/ERP owner.

### D-05 — Sales source and fast-/slow-moving definitions

- **Current understanding:** Sales analysis must use actual invoice/dispatch
  data; views, clicks, enquiries, and quotations are not sales. Accepted
  documents, returns, cancellations, periods, units, and thresholds are open.
- **Options:** Invoices, dispatch notes, or both; gross/net quantities; fixed
  rolling periods or configurable periods; owner-defined velocity bands.
- **Recommendation:** Agree eligible source documents, treatment of returns and
  cancellations, unit conversions, reporting period, and threshold examples
  before presenting rankings.
- **Business impact:** Incorrect analysis can misdirect purchases and pricing.
- **Technical impact:** ERP/CSV mappings, deduplication, sales facts, aggregation,
  and report freshness.
- **Blocks implementation:** Yes — fast-/slow-moving reports; not stock alerts
  or unrelated catalogue workflows.
- **Required owner approval:** Project owner and finance/sales-data owner.

### D-06 — Admin identity, roles, and recovery

- **Current understanding:** Local password accounts with server-side sessions
  are approved for the initial standalone installation. Owner-managed accounts,
  separate least-privilege permissions by work area, separately controlled
  exports, MFA for privileged users when supported, and documented secure
  recovery are approved directions. The exact action-level permission matrix,
  MFA handling, and recovery procedure will be documented during admin module
  implementation.
- **Options:** Local password + server session; approved OIDC/SSO; or a staged
  approach with one supported identity source and explicit recovery.
- **Recommendation:** For an initial standalone installation, use local
  password accounts with server-side sessions and a small least-privilege
  role/permission matrix. Consider client SSO only when a specific installation
  requires it. Require MFA for privileged users if supported; document secure
  recovery and audit sensitive actions.
- **Business impact:** Access separation for prices, inventory, customers,
  quotations, integrations, and data exports.
- **Technical impact:** Session store, password hashing/SSO, CSRF, permission
  checks, provisioning, and support operations.
- **Blocks implementation:** No unresolved owner decision. Document the
  detailed permission matrix and recovery behavior during admin module
  implementation, before protected APIs are enabled.
- **Required owner approval:** Project owner/security owner.
- **Owner decision:** Approved by the project owner on 2026-11-14: use local
  admin accounts with server-side sessions for the initial standalone
  installation; consider client SSO only when a specific installation needs it.
  The installation owner manages accounts; other administrators receive
  separate least-privilege permissions for catalogue/media, pricing,
  inventory, enquiries/quotations, or integrations, with exports separately
  controlled. MFA for privileged users when supported and documented secure
  recovery are approved directions. Document the detailed permission matrix,
  MFA handling, and recovery steps during admin module implementation; this
  approval does not grant blanket permissions.

### D-07 — WhatsApp enquiry identity, consent, and handoff

- **Current understanding:** Use each client's WhatsApp Business Cloud API
  assets; opening WhatsApp is not submission. A webhook signature authenticates
  provider origin, not customer identity or consent. Templates, service windows,
  sender matching, opt-out, human handoff, and direct web form scope are open.
- **Options:** WhatsApp-only verified inbound requests; WhatsApp plus explicit
  web form; manual/admin verification for ambiguous senders; approved
  phone-verification mechanism where justified.
- **Recommendation:** Treat the click as a handoff only. Use an expiring,
  single-use opaque reference for selected products; verify webhook origin,
  deduplicate events, validate sender/consent under an approved policy, and
  require admin review before issuing a quote. Define human handoff and opt-out.
- **Business impact:** Customer expectations, privacy, consent, and whether a
  request is actually received.
- **Technical impact:** Webhook security, state transitions, correlation,
  provider policy, message templates, and retention.
- **Blocks implementation:** Yes — WhatsApp integration and enquiry-to-quote
  automation.
- **Required owner approval:** Project owner and each client's WhatsApp account
  owner.

### D-08 — Quotation lifecycle and document policy

- **Current understanding:** Request and issued quote are distinct; quotes are
  multi-product, server-calculated, immutable after issue, and have validity.
  Numbering, status transitions, terms, tax display, branding, language, PDF
  generation, delivery, and expiry behavior need confirmation.
- **Options:** Sequential per-installation numbering or opaque IDs; configurable
  validity/terms; HTML-to-PDF or approved document library; signed expiring
  download vs approved messaging delivery.
- **Recommendation:** Approve sample quote documents and lifecycle transitions.
  Allocate unique numbers transactionally and render every document from the
  persisted snapshot; never reprice after issue.
- **Business impact:** Customer-facing terms, trust, legal requirements, and
  workflow responsibilities.
- **Technical impact:** Snapshot columns, numbering concurrency, PDF runtime,
  storage/download authorization, and retention.
- **Blocks implementation:** Yes — quotation issue and delivery.
- **Required owner approval:** Project owner with finance/legal review as needed.

### D-09 — Image discovery providers and commercial rights

- **Current understanding:** Manufacturer first, authorized distributor next,
  then sources with documented commercial rights; Google is discovery only.
  Provider, source terms, matching confidence, attribution, image-copy rights,
  review authority, and budget are not selected.
- **Options:** Manual source search; approved manufacturer/distributor feeds;
  commercial image APIs; or a staged combination.
- **Recommendation:** Approve providers and evidence requirements per source.
  Store candidates with brand/model/part match confidence and provenance; require
  admin approval and documented permission before publication or copying. Do
  not make new-customer discovery depend on Google Custom Search JSON API.
- **Business impact:** Product accuracy, copyright/commercial-use exposure, and
  operating expense.
- **Technical impact:** Search adapters, rate limits, rights metadata, candidate
  ranking, bulk jobs, retention, and object storage.
- **Blocks implementation:** Yes — automated discovery/publication; manual
  product image upload can proceed under existing rights policy.
- **Required owner approval:** Project owner and client media/brand owner.

### D-10 — TallyPrime and other ERP connector method

- **Current understanding:** Replaceable adapters and explicit source ownership
  are required. Supported Tally versions, local integration path, capabilities,
  connection owner, and sync direction are unknown.
- **Options:** Client-run outbound connector/agent; supported vendor/API gateway;
  scheduled file exchange; or manual CSV/XLSX fallback.
- **Recommendation:** Assess each supported version and data operation before
  promising support. Prefer an outbound, client-controlled local connector where
  required; never expose local Tally ports publicly.
- **Business impact:** Deployment effort, data freshness, supported workflows,
  and client operations burden.
- **Technical impact:** Network trust, secrets, connector upgrades, mapping,
  retries, reconciliation, and supportability.
- **Blocks implementation:** Yes — provider-specific sync; not provider-neutral
  interfaces or manual import/export.
- **Required owner approval:** Project owner, client IT/ERP owner, and security
  owner.

### D-11 — Hosting, runtime, database provider, and data residency

- **Current understanding:** One independent deployment/database per client is
  required. Provider, region, container model, domain, traffic profile, service
  limits, and cost are not selected.
- **Options:** Approved Node-compatible container/VM and managed PostgreSQL;
  client-hosted deployment; or another reviewed host that supports Next.js,
  Fastify, Sharp, long-lived workers, and database connectivity.
- **Recommendation:** Choose a supported Node container/VM with a private
  managed PostgreSQL service, separate worker, and per-installation storage/
  credentials. Avoid edge-only hosting unless all runtime/native/job
  compatibility is proven.
- **Business impact:** Client isolation, availability, geographic/data
  residency, and recurring cost.
- **Technical impact:** Deployment shape, connection pooling, network access,
  logging, scaling, backups, and native Sharp compatibility.
- **Blocks implementation:** Yes — production provisioning/deployment; not
  local architecture or tests.
- **Required owner approval:** Project owner and client/security/data-residency
  owner.

### D-12 — Backup, recovery, retention, and operational ownership

- **Current understanding:** Backups, restore, rollback, and monitoring are
  required. RPO/RTO, frequency, retention, region, key custody, restore testing,
  incident owner, and object-store recovery plan are undecided.
- **Options:** Managed PostgreSQL point-in-time recovery plus independent
  encrypted backups; client-managed backup; or a reviewed combination.
- **Recommendation:** Set per-installation RPO/RTO and retention, encrypt
  backups, separate backup credentials/keys, include required object metadata,
  and test restore in isolation before production.
- **Business impact:** Recoverability and customer-data retention obligations.
- **Technical impact:** Provider/service selection, object/database consistency,
  costs, restore runbooks, and operational alerts.
- **Blocks implementation:** Yes — production release; exact retention also
  blocks real customer-data onboarding.
- **Required owner approval:** Project owner and each client data/operations
  owner.

### D-13 — Existing-website integration and public API access

- **Current understanding:** Standalone Smart Pricing comes first, and
  existing client websites must integrate without rebuilding. A versioned
  REST API and server-side integration baseline are approved. A widget is
  deferred until a client need is identified; private API authentication is
  still open.
- **Options:** Public REST API consumed by client-rendered pages; documented
  server-side client/SDK; optional embeddable storefront; or a client-specific
  adapter that calls the same API.
- **Recommendation:** Make versioned REST + server-side client the supported
  baseline. Defer widget/native distribution until a real client requires it.
  Keep presentation in the client site and all business logic in Smart Pricing.
- **Business impact:** Integration effort, branding fit, and preserving
  clients' existing sites.
- **Technical impact:** API compatibility, authentication/CORS, rate limits,
  caching, content security, and support scope.
- **Blocks implementation:** Resolved for the versioned REST/server-side
  baseline. Private external API authentication remains pending; a widget is
  deferred until a client need is approved. Public-safe catalogue endpoints
  can be designed independently.
- **Required owner approval:** Project owner and first integrating client.
- **Owner decision:** Approved by the project owner on 2026-11-14: use a
  versioned REST API and server-side integration option; defer an embedded
  widget unless a client later needs one. Private API authentication details
  remain pending.

### D-14 — Google Search Console and GA4 scope

- **Current understanding:** Per-client integrations are required capabilities;
  launch timing, OAuth scopes, reports, consent policy, retention, and whether
  Smart Pricing only links out or synchronizes reports are open.
- **Options:** Document links only; read-only per-client connection and reports;
  or defer until requested by a client.
- **Recommendation:** Keep adapters optional and read-only initially. Use
  minimum scopes, client-owned properties, server-side secrets, and privacy
  controls. Never send PII, hidden prices, quote lines, or treat analytics as
  sales facts.
- **Business impact:** Search/marketing visibility and customer privacy.
- **Technical impact:** OAuth credentials, APIs/quotas, consent, sync jobs, data
  retention, and analytics accuracy.
- **Blocks implementation:** Yes — Google authorization/reporting; no — core
  catalogue or pricing.
- **Required owner approval:** Project owner and client property/data owner.

### D-15 — Import/export identity, size, partial commit, and field policy

- **Current understanding:** CSV/XLSX import/export, create-only and explicitly
  chosen updates, duplicate detection, previews, row errors, retries, history,
  and no accidental stock updates are required. Maximum file/row limits,
  identity matching, partial-commit semantics, template compatibility, and
  exportable sensitive fields are open.
- **Options:** Per-row commit after preview; all-or-nothing transaction per
  bounded batch; or staged batches with resumable chunks. Define explicit
  create/update identity and export role policy.
- **Recommendation:** Use bounded asynchronous batches with idempotent row
  results, explicit update mode, documented partial success, versioned
  templates, strict size limits, and separately authorized private-field export.
- **Business impact:** Catalogue maintenance scale and risk of unintended
  changes/data disclosure.
- **Technical impact:** Streaming parser choice, memory limits, transactions,
  idempotency, object storage, worker capacity, and audit history.
- **Blocks implementation:** Yes — import/export behavior and parser selection.
- **Required owner approval:** Project owner and catalogue-data owner.

### D-16 — Browser support, accessibility evidence, and performance budgets

- **Current understanding:** Mobile-first layout, six viewport classes, WCAG
  2.2 AA, Lighthouse targets, and actual browser validation are required.
  Supported browser/OS versions, network profile, and release thresholds for
  performance are not fixed.
- **Options:** Owner-approved current evergreen browser set; include supported
  older browsers; choose lab and/or field performance measurement.
- **Recommendation:** Approve browser/OS support and representative mobile
  network conditions before E2E gates; use the documented viewport sizes and
  treat governance Lighthouse scores as measured targets, not guarantees.
- **Business impact:** Reach, usability, accessibility, and support burden.
- **Technical impact:** Playwright projects, browser installation/runtime,
  polyfills, CI time, and performance variance.
- **Blocks implementation:** No — responsive implementation may proceed after
  design approval; yes — final UI/release acceptance.
- **Required owner approval:** Project owner and accessibility/product owner.

### D-17 — Runtime topology and supporting dependency selection

- **Current understanding:** TypeScript/pnpm, Next.js, Node/Fastify,
  PostgreSQL/Drizzle, Zod, R2/S3, Sharp, PostgreSQL jobs, Pino, Vitest,
  Playwright, and GitHub Actions are proposed. Required drivers, session store,
  Zod/OpenAPI adapter, parsers, PDF renderer, and test/coverage packages are not
  selected. No dependencies are installed.
- **Options:** Separate web/API/worker processes in one workspace; a unified
  Node deployment with separate process entry points; or a revised stack after
  a technical prototype.
- **Recommendation:** Keep one codebase/release train and separate runtime
  processes for web, API, and worker. Select minimal compatible dependencies
  only after boundaries and deployment target are approved. Reuse Fastify's
  Pino integration; do not add duplicate loggers.
- **Business impact:** Operational burden, reliability, delivery speed, and
  extensibility for websites/integrations.
- **Technical impact:** Build/deploy complexity, native dependencies,
  connection management, logging, API schema generation, and test runtime.
- **Blocks implementation:** Resolved for the approved package foundation;
  overall Issue #2 approval and the other applicable foundation decisions are
  still required before implementation.
- **Required owner approval:** Project owner/architecture reviewer.
- **Owner decision:** Approved by the project owner on 2026-11-14. Keep one
  codebase and release train, with web, API, and worker separately runnable.
  Select only minimal compatible dependencies after boundaries and deployment
  needs are approved; reuse Fastify's Pino integration and do not add a duplicate
  logger. No additional queue/cache technology is approved without measured
  need. This decision does not authorize implementation.

### D-18 — Per-installation operating budget and support ownership

- **Current understanding:** Independent deployments multiply baseline hosting,
  database, storage, messaging, discovery, CI, backup, monitoring, and upgrade
  costs. No budget or support/upgrade owner is named.
- **Options:** Palnadu-managed per-client operations; client-managed hosting;
  or a documented split with explicit service boundaries.
- **Recommendation:** Approve who owns credentials, patching, backups,
  incidents, provider invoices, and upgrade windows per client before choosing
  paid services or promising an SLA.
- **Business impact:** Total cost of ownership, client responsibilities, and
  service expectations.
- **Technical impact:** Account/project isolation, monitoring, support access,
  deployment automation, and backup ownership.
- **Blocks implementation:** Yes — paid production provisioning and launch
  commitments; not local development.
- **Required owner approval:** Project owner and each client operations owner.

### D-19 — Pricing and customer master ownership with connected ERP/CRM

- **Current understanding:** Each independent installation stores its own
  approved pricing, customers/enquiries, and quotations. The active MRP/offer
  and customer master source when connected to an external ERP/CRM is not
  specified. The pricing calculation itself must remain one Smart Pricing
  server-side service.
- **Options:** Smart Pricing is master for price and customer/enquiry records;
  ERP/CRM is master with a local operational mirror; or explicitly assigned
  field-level ownership and synchronization direction for each entity.
- **Recommendation:** Keep pricing rules/calculation and issued quotation
  snapshots authoritative in Smart Pricing. Require explicit owner approval
  before importing/updating price records from an ERP. Keep enquiry/quotation
  customer snapshots local; only synchronize customer fields with a CRM/ERP
  when a documented consent, field mapping, direction, and conflict policy is
  approved.
- **Business impact:** Prevents contradictory prices, duplicate customers, and
  loss of customer history while preserving each installation's data boundary.
- **Technical impact:** External mappings, permission boundaries, sync
  idempotency, privacy/consent, and quotation snapshot provenance.
- **Blocks implementation:** Yes — ERP/CRM price/customer synchronization; no
  — standalone Smart Pricing-owned pricing and enquiry workflows.
- **Required owner approval:** Project owner and the client's finance/CRM/ERP
  data owner.

## Approval record

Foundation direction for D-17, standalone D-03, D-06, and D-13 is approved as
recorded above. ERP-connected D-03 cases, D-13 private API authentication, and
D-01–D-02, D-04–D-05, D-07–D-12, D-14–D-16, and D-18–D-19 remain pending;
their recommendations are not approvals. Record each further decision and
any accepted deferral on issue #2 before its affected implementation phase
starts.

The project owner authorized Phase 2 database/backend foundation work under
Issues #4 and #5 on 2026-11-14. This scope approval does not resolve any
pending business decision and does not authorize Phase 3 authentication
implementation, product features, production provisioning, or deployment.
Keep issue #2 open until its acceptance criteria and approval evidence are
satisfied.

## Bounded quotation remediation approval — 2026-12-15

The owner authorized quotation integrity fixes and reuse of shared pricing logic,
retaining the existing application structure. D-08 transitions approved in chat:
submitted → draft/issued/rejected; draft → issued/rejected; issued → delivered.
Delivered and rejected are terminal; same-status requests are no-ops. Other
pending D-08 decisions remain pending. Existing pricing arithmetic is preserved.

Quotation lines now capture product name/slug and variant model/SKU at creation;
reads use stored descriptions rather than live master joins. Migration 0011 freezes
legacy descriptions from current master records: original historical descriptions
cannot be reconstructed. Apply the migration before deploying the new code, with
old writers stopped; it has not been applied to any database by this change.
Concurrent status updates use a previous-status predicate and return conflict.
UI consolidation and infrastructure changes are outside this remediation.

### Remediation validation — 2026-12-15

Validation used an ephemeral PostgreSQL 17 Alpine container bound only to
127.0.0.1:55439, with separate test and migration-validation databases and synthetic
data. No production connection or data was used. Migration 0011 was applied to
this disposable environment only. An upgrade from migrations 0000–0010 with
legacy quotation lines verified descriptive backfill, nullable variant fields,
unchanged monetary amounts, NOT NULL enforcement, and snapshot stability after
master product/variant edits. The normal migration runner also passed its repeat
application check in the PostgreSQL suite.

The full suite passed 477 tests across 80 files, including database tests. Frozen
installation, workspace checks, formatting, builds, and type checks passed. Lint
reported no errors and ten complexity warnings. Dependency audit findings
were resolved by pinning cross-spawn 7.1.1 and minimatch 11.0.10 in workspace
overrides and regenerating the lockfile. The audit reports no known vulnerabilities
under the existing configured exclusions; no exclusions were added or changed.

## SQ-15 owner decisions and phase scope — 2026-12-16

Approved baseline decisions governing SQ-15 implementation (one PR per phase):

- **Infrastructure & free-tier continuity:** Continue existing free-tier
  infrastructure and local testing wherever permitted by provider terms. Retain
  the existing PostgreSQL provider and confirm actual account limits, expiry,
  backups, and billing risks before recommending alternatives. Do not
  purchase, upgrade, migrate, or provision paid/dedicated services without
  owner approval.
- **Multi-shop storefront routing:** Use path-based routing (`/s/<shopSlug>`)
  for shared multi-shop deployment. Defer custom domains and separate
  customer-funded deployments until commercially required, while keeping the
  codebase configuration-driven.
- **Legacy Inventory & ERP Integrations hardening:** Disable unused Inventory
  and ERP Integration HTTP APIs by default (`LEGACY_INVENTORY_ENABLED=false`,
  `LEGACY_INTEGRATIONS_ENABLED=false`) and reject unconfigured integration
  webhooks (`403 WEBHOOK_SECRET_NOT_CONFIGURED`) while preserving existing
  database tables and historical migrations intact.
- **Centralized master data & models:** Support `global`, `shop-specific`, and
  `product-specific` scopes including categories, brands, reusable models,
  brand-model relationships, optional/compatible models, attributes, units, and
  options. Shop-created master data is private by default; explicit sharing
  supports Super Admin review, reuse, canonical linking, and promotion while
  preserving existing references and display labels. Authorized shop owners may
  create missing master data directly from product forms. Preserve existing
  master data as `shop-specific` on migration unless explicitly verified and
  approved for global promotion.
- **Centralized RBAC & tenant isolation:** Standardize canonical permission
  contracts and consistent server-side authorization with strict tenant
  isolation across queries, APIs, caches, and storage; grant no unrestricted
  cross-shop access.
- **Dedicated Smart Quotation Phase:** Support catalogue and manually added
  unlisted products (product name/model + quantity) within the same quotation
  basket. Allow optional auto-issuance for configured/authorized prices while
  retaining remaining items as `Price Awaited`, configurable shop response
  timeframe, subsequent price confirmation without changing previously quoted
  prices under the same quotation reference with immutable issued revision
  history, and `Not Available` item exclusion from totals—reusing Guest Profile,
  quotation documents, PDF download, and native sharing with no dummy product
  IDs, separate enquiry system, inventory logic, or paid notification services.
- **PR 2A–2E split and transitional security controls (approved 2026-12-16):**
  PR 2 is split sequentially into **PR 2A** (multi-shop database foundation,
  additive backfill, reserved slugs, terms acceptance, and authenticated shop
  management), **PR 2B** (strict server-side tenant isolation across all
  applicable resources), **PR 2C** (shop-scoped `/s/<shopSlug>` storefront
  routing, branding, and Get Quote links), **PR 2D** (authentication &
  password security hardening — evaluating runtime compatibility, parameters,
  memory, and concurrency before adopting Argon2id over scrypt), and **PR 2E**
  (email ownership verification and password recovery once an email provider is
  approved). Until PR 2E and PR 2B are completed: keep public self-registration
  disabled, keep external multi-shop exposure disabled, prevent newly created
  shops from accessing existing default-shop data, never fake email
  verification or expose tokens, and do not provision new email services or
  paid infrastructure without approval.

## Consolidated Multi-Business Catalogue Implementation Tracker — 2026-12-21

Authoritative tracker on branch `feat/multi-business-catalogue-phase1` (Phase 1 checkpoint commit `39b3b9cc3dd73fa6be40eb1c8990aee0c73d2950`).

| ID    | Workstream                                                          | Status                   | DB / Contracts                                                       | Backend / API Client                                                                          | Admin / Storefront UI                                                                    | Notes / Blockers                                                                                  |
| ----- | ------------------------------------------------------------------- | ------------------------ | -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| MB-01 | Centralized Multi-Business Architecture & `shop_enabled_categories` | Implemented and verified | `0029`, `0030`, `0031` (`shops.categories_configured`)               | `resolveEffectiveEnabledCategoryIds`, `shop_enabled_categories`, `catalogue-client`           | `/admin/categories` Active / Global Library / Archived + enablement                      | Unconfigured shops (`categoriesConfigured=false`) retain access without unexpected catalogue loss |
| MB-02 | Global Category Management & Safe Cross-Shop Dependencies           | Implemented and verified | `0031` (`description`, `image_url`, `display_order`, `status`)       | `super-master-data-mutations.routes.ts` (`super_admin:manage`), `inspectCategoryDependencies` | Tree UI, metadata/image upload, Super Admin Global edit/delete/fields                    | Shop owners remain restricted (`403`) on Global mutations                                         |
| MB-03 | Arbitrary-Depth Category Hierarchy & Public Visibility              | Implemented and verified | `category-hierarchy.ts`                                              | Recursive CTE descendant queries across public/facet/export paths                             | Tree expand/collapse, ancestor-preserving search, storefront category discovery          | Supports Global + Shop + Shop-under-Global nesting with cycle protection                          |
| MB-04 | Product Roles, Identifiers & 7 Relationship Types                   | Implemented and verified | `0029` (`product_role`, `mpn`, `barcode`, `gtin`, relationship enum) | `assertNoDependencyCycle`, `relationships.routes.ts`, partial MPN constraints                 | Product form classification, identifiers, relationships, storefront Add-to-Quote         | Leading zeros preserved for barcode & GTIN                                                        |
| MB-05 | Dynamic Master Attributes, Templates & Spec Review                  | Implemented and verified | `0029`, `0030`, `master-attributes.ts`                               | ReDoS regex guard, step alignment, circular rule 400 check                                    | Attribute constraints/visibility modal, dynamic form, `specReviewRequired` action        | Consolidated `category-attributes.ts` + `master-attributes.ts` SSOT                               |
| MB-06 | Brands, Aliases & Ambiguity Normalization                           | Implemented and verified | `0029` (`brands.aliases`)                                            | `brands.ts`, `import-metadata.ts` (`resolveBrandFromCatalog`)                                 | `BrandModal` & Brand list alias editor/display                                           | Never auto-merges cross-shop brands                                                               |
| MB-07 | JSONB `@>` Containment Filtering & PG Query Plans                   | Implemented and verified | `products_specifications_gin_idx` (`0029`)                           | `public-catalogue-filters.ts`, `isFilterable` enforcement                                     | Contextual filters (`?view=all`, category, brand, search)                                | 20k-row PG17 `EXPLAIN (ANALYZE, BUFFERS)`: `1.752 ms` GIN scan vs `4.603 ms` Seq Scan             |
| MB-08 | Discovery Storefront, Search, Sort & Profile Route                  | Implemented and verified | `public-catalogue.ts`                                                | `listPublicCategories`, `listPublicProducts`                                                  | Discovery homepage (`cat.imageUrl`), `/profile` route added in `apps/storefront`         | Discovery-first homepage preserves zero permanent filter bar                                      |
| MB-09 | Import / Export Global Joins & Round-Trip                           | Implemented and verified | `import-export.ts`                                                   | `export-service.ts`, `import-targets.ts` (`scopedReadFilter`)                                 | `/admin/imports` export + preview/commit                                                 | Preserves Global brand/category joins without cross-shop leakage                                  |
| MB-10 | Customer Quotation Address E2E & Immutable Snapshots                | Implemented and verified | `0031` (`customer_address`, `customer_address_snapshot`)             | `quotations.ts`, `quotation-revisions.ts`, `guest-quotations.ts`, `quotation-pdf.ts`          | `CustomerAddressFields`, Basket, Guest Profile, `QuotationBillTo`, Admin overview, Modal | Quotation/site address isolated from billing/shop address & snapshot-immutable                    |
| MB-11 | Media Integration & Product Image Discovery                         | Implemented and verified | `0014`+ image tables                                                 | `discovery.routes.ts` passes `mpn ?? barcode ?? gtin`                                         | `CategoryModal` media upload, `ProductImagesSection` Image Discovery modal               | Unrelated images are never auto-attached                                                          |
| MB-12 | Remote DB Migrations (`0028`–`0031`) & Production Deploy            | Explicitly deferred      | Tested locally (`0000`–`0031`) and pre-`0028` -> `0031` upgrade      | Local PG17 + `pg_dump`/`pg_restore` rehearsal verified                                        | —                                                                                        | Blocked pending separate explicit remote DB approval; do not run against remote PG without backup |

### Final Audit, E2E Browser Verification & Release Readiness — 2026-12-21

- **Audit remediation applied after `1ae7c2cc1a9c054fc2c6cfaa321328472ecdda22`:**
  - Wrapped `replaceCategoryAttributes` delete+insert steps in `db.transaction` (`packages/persistence/src/category-attributes.ts`) and added `SuccessResponseSchema.parse` in `super-master-data-mutations.routes.ts`.
  - Added PDF word-wrapping (`wrapPdfLine`) in `packages/persistence/src/quotation-pdf.ts` with decoded text assertions for long addresses, missing optional fields, and legacy quotations in `packages/persistence/src/quotation-pdf.test.ts`.
  - Eliminated all 15 ESLint complexity warnings across `admin-features`, `storefront-features`, `ui`, and `persistence` (`eslint .` exits 0 errors, 0 warnings).
- **Live browser-to-backend-to-PG17 E2E:** Verified real Chromium flows against Fastify + disposable PG17 (`palnadu_e2e_browser`) across Admin login (`/admin/login`), category creation + reload persistence, Global Library tab, Storefront discovery home (Shop A/B tenant isolation, no permanent filters/sorting), `?view=all` at `2560px`, relationship `Add to Quote`, Basket `375x812` multiline site quotation address submission (`ENQ-20261221-UDHA`), Admin issuance confirmation, real HTTP PDF download text checks, and Guest Profile `320x568` address update leaving the historical quotation snapshot untouched.
- **Migration & recovery readiness:** Rehearsed upgrading a pre-`0028` schema + seeded records through `0028`–`0031`, verified zero row loss / exact ID preservation / defaults (`categories_configured = false`, `categories.status = 'active'`), and verified `pg_dump -Fc` + `pg_restore`. Remote DB migrations remain unexecuted pending explicit owner approval.

### Final PR Review & Controlled Release Preparation — 2026-12-21

- **PDF width wrapping & Unicode/Telugu scope (`packages/persistence/src/quotation-pdf.ts`):** Upgraded `wrapPdfLine` from fixed character count (`84`) to Adobe Helvetica Type1 AFM proportional glyph-width wrapping (`<= 505pt` within A4 `595pt` content margins) so wide uppercase tokens and unbroken strings wrap cleanly without right-margin clipping. Added punctuation/currency (`₹` -> `Rs. `), smart-quote/dash, and Latin NFKD normalization plus explicit placeholder flagging when non-Latin Unicode scripts (such as Telugu) appear in binary Type1 Helvetica `.pdf` output (`[Telugu/non-Latin omitted - use Web/Print]`); web quotation documents (`QuotationDocument`) and browser Print/PDF continue to render Telugu/Unicode natively, while server-generated binary `.pdf` native Telugu glyph embedding remains deferred until a licensed TrueType font/CIDFont dependency is approved.
- **Customer quotation address label parity (`packages/ui/src/quotation-document-sections.tsx`):** Added explicit `Quotation / Site Address` heading in `QuotationBillTo` across desktop/print and mobile `<details>` views, matching `QuotationOverviewCard`, `GuestQuotationModal`, and `renderQuotationPdf`.
- **Storefront deep-link `?q=` preservation (`packages/storefront-features/src/screens/catalogue-filters.tsx`):** Fixed an initial-mount hydration/effect race where child `useCatalogueFilters` wiped `?q=` before parent `StorefrontSearchProvider` synced URL search params.
- **Full 9-workflow live browser E2E (`palnadu_e2e_browser` on PG17):** Completed the remaining two real-browser workflows alongside all prior flows (`ENQ-20261221-WWCU`): dynamic product creation on `/admin/products/new` (brand, category, loaded template attribute `focal-length-mm`, role, leading-zero barcode/GTIN, reload persistence, edit without spec loss, draft hiding vs published visibility) and CSV import/export round-trip on `/admin/imports` (upload, preview, commit, duplicate validation, batch history, Shop-isolated export with Global category and brand-alias resolution).
- **Read-only remote DB preflight (`pooled.db.prisma.io`, PG `17.2`, `11.77 MB`):** Verified `28/32` local migrations applied (matching `0000`–`0027` SHA-256 hashes; `0028`–`0031` pending), `2` shops, `28` categories (`19` Global), `25` brands, `289` products (`376 KB`), `3` quotations, `1` revision, `0` ungranted locks. Noted missing local `DATABASE_DIRECT_URL` and `pg_dump`/`pg_restore`/`psql` client tools as pre-migration prerequisites alongside a coordinated maintenance window + write freeze before executing `0028`–`0031`.
- **Revised Quotation PDF & Pricing Verification Scope (`2026-12-21`):** Preserved the existing zero-dependency downloadable PDF generator (`packages/persistence/src/quotation-pdf.ts`) without adding PDFKit, Fontkit, extra font assets, or browser Print changes; native Telugu/Unicode binary `.pdf` rendering remains a documented deferred enhancement. Aligned Admin Commercial Review formatting (`packages/admin-features/src/components/admin/quotation-overview-card.tsx`, `quotation-items-table.tsx`) to `maximumFractionDigits: 2` to match Printable Document, Revision History, WhatsApp text, and downloadable PDF output on fractional-paise calculations. Verified PostgreSQL -> `calculatePricing` / `resolveEffectivePricing` -> API -> Admin Quotation -> Revision Snapshot -> Downloadable PDF consistency (`7.5%` percentage rounding, variant overrides, accessories, unlisted resolution, strict `400` price-spoof rejection, `409` unissued PDF guard, historical snapshot immutability on post-issue catalogue edits, and `Quotation / Site Address` output) in `apps/api/src/consolidated-multi-business.db.test.ts`. External email (`EMAIL_PROVIDER=disabled`) and uncredentialed external image discovery remain safely disabled/manual-fallback.

### Permanent Governance, Category Line-Budget Lock & Quality Automation — 2026-12-21

- **Category line-budget enforcement & Zero-Baseline Permanent Lock:** Replaced the single `249`-line ceiling check and self-exemption in `scripts/check-governance.ts` with one modular policy (`scripts/governance-policy.ts`, `scripts/governance-ratchet.ts`, `scripts/governance-rules.ts`, `scripts/governance-baseline.json`, and thin CLI wrapper `check-line-budget.sh`) enforcing `pageShell <= 100`, `customHook <= 150`, `uiComponent <= 150`, `backendHandler <= 200`, and `defaultSource <= 249` with most-restrictive-limit precedence, anti-bypass path/content classification, zero exemptions, and a locked `0`-violation baseline (`ZERO_BASELINE_LOCKED = true`), verified by negative unit tests in `scripts/check-governance.test.ts` and `scripts/dangerfile.test.ts`.
- **Repo-wide modular remediation (`43 -> 0` violations):** Refactored `scripts/check-governance.ts`, `4` backend route handlers (`categories.routes.ts`, `variants.routes.ts`, `master-attributes.routes.ts`, `super-master-data-mutations.routes.ts`), `3` custom hooks, and `35` UI components into cohesive modules with zero new runtime dependencies and zero behavior regressions.
- **Explicit backend `Schema.parse(...)` symmetry & UX refinements:** Added explicit `ApproveCandidateResponseSchema` and `.parse(...)` calls across `discovery.routes.ts`, `media-product-upload.routes.ts`, `brands.routes.ts`, `products.routes.ts`, `images.routes.ts`, `variants.routes.ts`, `variants-read.routes.ts`, `images-read.routes.ts`, `brands-read.routes.ts`, `categories.routes.ts`, `relationships.routes.ts`, `master-models.routes.ts`, `master-units.routes.ts`, `super-master-data-create.routes.ts`, and `super-master-data-catalog-create.routes.ts`, plus OpenAPI `WhatsAppConfigSchema` response schemas in `whatsapp-admin.routes.ts` and rejection tests in `apps/api/src/contract-symmetry.test.ts`. Gated category list deferral on matched quick presets (`product-core-fields.tsx`) for non-CCTV shops and anchored mobile floating toasts below the top bar (`notification-banner.tsx`) to prevent `375px` form input overlap.
- **Knip, jscpd & DangerJS CI enforcement:** Integrated `knip`, `jscpd` (`threshold: 1.6%`, verified `1.50%`), and `dangerfile.ts` across root scripts and `.github/workflows/{ci,architecture}.yml` (`danger-pr-governance` fails PR checks on governance/lock violations and flags governance/CI config edits for independent `CODEOWNERS` review); removed unused workspace dependencies (`clsx`, `tailwind-merge`, `zod` in `apps/*`; obsolete `@types/sharp` in `@palnadu/persistence`), removed duplicate `GETTING_STARTED_STEPS` alias, and removed dead internal re-exports.
- **Final pre-push Gap 1–9 closure:** Scoped `useCatalogueMasters` and `listCategories(enabledOnly)` via `resolveEffectiveEnabledCategoryIds` (`ProductOverviewCard` retains disabled assigned categories), fixed the `listPublicBrands` PostgreSQL table-alias query (`public-catalogue-taxonomy.ts`), and passed all `609` unit/PG17 tests (`124` files), `408` UI checks, and all 9 live Fastify + PG17 real-browser workflows + PDF pricing parity.

### Post-Merge Verification & Controlled Production Release Readiness — 2026-12-21

- **Post-merge Git & CI (`main` @ `e371eb4f0570162a201e40b0580c4f7d9963893b`):** PR #86 squash-merged at `2026-12-21T15:56:40Z`; `origin/feat/multi-business-catalogue-phase1` deleted remotely and local `feat/multi-business-catalogue-phase1` (`e5d27d2`, `0` diff vs `origin/main`) and ancestor `feat/ui-phase1-tokens-primitives` (`c272fde`) deleted cleanly after syncing local `main`. All `4` GitHub Actions workflows on `main` (`Repository checks`, `Architecture & Engineering Governance`, `Security & Vulnerability Audit`, `UI/UX & Accessibility Standards`) succeeded; `DangerJS PR governance review` was skipped on `push` (PR-only) and is not yet listed in GitHub branch protection required contexts.
- **Active Production Code / Schema Mismatch (`NO-GO` until `0028`–`0031` applied or Render rolled back):** Auto-deploy on `main` pushed `e371eb4` live to Render (`palnadu-smart-pricing`, `dep-dckkoe8u01pc73fh77ug`) and Vercel (`palnadu-smart-pricing` `dpl_GzrfGD2kE1JYBaNEwCBXd92nRMuN` & `palnadu-smart-pricing-storefront` `dpl_7bKvC2uGa3A2vu6ETWuXQhmdZrR2`). Because production PostgreSQL (`pooled.db.prisma.io:5432/postgres`, PG `17.2`, `12 MB`) still sits at `28/32` applied migrations with `0028`–`0031` pending, `/api/v1/health` and `/api/v1/ready` return `200`, whereas `/api/v1/public/categories` and `/api/v1/public/products` currently return `500 INTERNAL_SERVER_ERROR`. Safe containment: either roll back Render deploy `dep-dckkoe8u01pc73fh77ug` -> `dep-dcjtfetbedkc738r46i0` (`182f897`) temporarily, or execute approved backup + `0028`–`0031` migrations with `DATABASE_DIRECT_URL` + timeouts during an immediate maintenance window.
- **Branch Protection & Release Prerequisites:** `main` currently requires 4 CI contexts + strict linear history with `enforce_admins: false`, `required_approving_review_count: 0`, `require_code_owner_reviews: false`, and a single repository admin (`esparexin`). Local `DATABASE_DIRECT_URL`, PostgreSQL client binaries (`pg_dump`/`pg_restore`/`psql`), and automatic `lock_timeout`/`statement_timeout` inside `drizzle.config.ts` remain prerequisites before executing `pnpm db:migrate`.

### Production Incident Containment & Release Governance Readiness — 2026-12-21

- **Safe Production Rollback & Auto-Deploy Pause (Executed on `182f897`):** Preserved `main` at `e371eb4f0570162a201e40b0580c4f7d9963893b`. Rolled back Render API `srv-dbtfm5u7bikc73ch3fd0` (`dep-dckkoe8u01pc73fh77ug`) via target `dep-dcjtfetbedkc738r46i0` to live rollback deploy `dep-dckkvuks728c73boako0` (`182f897f856493568dcaf0de75d80935e2bad194`) and set `autoDeploy: "no"`. Rolled back Vercel Admin (`palnadu-smart-pricing` -> `dpl_GXUjfBTBtrRvbsph9a5LKsKnMzAe`, `182f897`) and Storefront (`palnadu-smart-pricing-storefront` -> `dpl_JDnEyBK9rdTWkXY6sPNY71gXP56N`, `182f897`) and paused Git auto-deploys on both via `commandForIgnoringBuildStep`.
- **Non-Mutating Recovery & DB Integrity Verified:** Live API `/api/v1/health`, `/api/v1/ready`, `/api/v1/public/shop?shopSlug=palnadu-smart-pricing`, `/api/v1/public/categories?shopSlug=servicedunia`, and `/api/v1/public/products?shopSlug=servicedunia` return `200` with zero post-rollback Render `level:50` errors; admin quotation and guest PDF routes enforce `401`; Storefront (`/`, `/s/servicedunia`, `/s/servicedunia/products/16ch-smps`) and Admin `/login` render cleanly. Production PostgreSQL `17.2` (`12 MB`) remains unchanged at `28/32` applied migrations (`0028`–`0031` pending), `0` ungranted locks, `2` shops, `28` categories, `25` brands, `289` products, `3` quotations, and `1` revision (`DATABASE_DIRECT_URL` verified present on Render env; local `pg_dump`/`pg_restore`/`psql` unavailable).
- **Empirical Migration Timeout Finding (`postgres.js`):** Verified on local PG17 that `PGOPTIONS="-c lock_timeout=5000 -c statement_timeout=60000"` is ignored by `postgres.js` (`lock_timeout = '0'`, `statement_timeout = '0'`), whereas passing `connection: { lock_timeout, statement_timeout }` sets `5s` / `1min` as intended.
- **Targeted Permanent Release Governance (`chore/release-governance-gate`):**
  - Centralized Drizzle journal SHA-256, monotonic timestamp ordering, and `schema.ts`-derived column/type/nullability compatibility verification (`packages/persistence/src/migration-journal.ts`, `migration-state.ts`, `migration-inspect.ts`, `db-url.ts`). Rejects corrupted journals, uninitialized/behind schemas, and unsupported future schema drift (`incompatible_ahead`, e.g., type changes or unrecognized `NOT NULL` columns lacking defaults) instead of blindly assuming all forward migrations remain backward-safe.
  - Schema-aware `GET /api/v1/ready` (`apps/api/src/server.ts`) enforces `ping()` + `verifySchemaCompatibility()` and returns explicit `ApiErrorResponseSchema.parse(...)` `503 SERVICE_UNAVAILABLE` without leaking schema/SQL diagnostics.
  - Controlled direct-URL migration runner (`packages/persistence/src/migration-runner.ts`, `scripts/db-migrate.ts`, also delegating `@palnadu/persistence` `db:migrate` so workspace filter calls cannot bypass controls) verifies `pg_backend_pid()` identity, session `lock_timeout`/`statement_timeout` (passing `postgres.js` `connection` parameters, not ignored `PGOPTIONS`), and session advisory lock `749182041` in `pg_locks` before and after migration (`idle_timeout: 0`, `finally` unlock).
  - Nine-stage manual release gate (`scripts/release-gate.ts`, `release-gate-evidence.ts`, `release-gate-freeze.ts`), `render.yaml` (`autoDeploy: false`, `healthCheckPath: /api/v1/ready`), `dangerfile.ts` release-config invariant guards, and `docs/deployment/RUNBOOK.md` require `pg_restore --list` TOC + isolated PG17 restore row-count/journal parity (`--backup-file` + distinct `--restore-db-url`), live `pg_stat_activity`/`pg_locks` DB quiescence checks, and explicit documentation of manual Render/edge write-freeze enforcement.
  - Verified exact production-equivalent `28 -> 32` (`0028`–`0031`) PG17 backup/restore rehearsal (`503` pre-migrate → record/pricing/legacy-spec preservation → `200` post-migrate) using `postgresql@17` (`17.12`), leaving live production untouched at `182f897` (`28/32`) with auto-deploys paused.
