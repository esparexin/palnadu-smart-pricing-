# Palnadu Smart Pricing – Operational System Runbook

## 1. System Architecture & Hosting Topology

Palnadu Smart Pricing is architected as an independent, modular monorepo deployed across cloud services according to the approved topology:

```
[ Customer / Guest Browser ]              [ Admin Client Browser ]
              │                                        │
              ▼                                        ▼
  [ apps/storefront (Vercel) ]             [ apps/admin (Vercel) ]
              │                                        │
              └───────────────┬────────────────────────┘
                              │ (HTTPS REST API / Webhooks)
                              ▼
                    [ apps/api (Render) ]
                       │              │
                  (Drizzle ORM)  (Cloudinary SDK)
                       ▼              ▼
           [ Prisma Postgres DB ]  [ Cloudinary CDN ]
```

- **`apps/storefront`**: Next.js 15 customer presentation layer deployed to **Vercel**. Provides the public product catalogue with hidden prices/discounts, responsive Quote Cart, and quotation request submission.
- **`apps/admin`**: Next.js 15 administrative application deployed to **Vercel**. Provides catalogue management, price/discount rule configuration, quotation review & WhatsApp delivery tracking, and system integration settings.
- **`apps/api`**: Fastify 5 REST API deployed to **Render**. Handles authentication, RBAC, pricing calculations, quotation persistence, and automated Meta WhatsApp Cloud API messaging.
- **`apps/web`**: Combined Next.js 15 application serving both public storefront (`/s/<shopSlug>`) and admin (`/admin`) routes.
- **`packages/persistence`**: Data access layer built with Drizzle ORM and `postgres.js` driver. Single source of truth for database schemas and migrations.
- **`packages/contracts`**: Shared Zod schemas and TypeScript contracts consumed by all applications.
- **`packages/server-config`**: Centralized, validated environment configuration schema.

---

## 2. Database Architecture & Staging Configuration

### 2.1 Managed PostgreSQL with Prisma Postgres

Palnadu Smart Pricing uses managed PostgreSQL (Prisma Postgres staging instance `palnadu-smart-pricing-staging` in `ap-southeast-1` or equivalent standard PostgreSQL 16+ instance).

- **Preservation of Drizzle ORM**: The repository strictly uses Drizzle ORM and `postgres.js`. Prisma ORM is **not** installed and no Prisma schema files are introduced. Drizzle ORM remains the single source of truth.
- **Dual-URL Connection Strategy**:
  1. **Pooled Runtime Connection (`DATABASE_URL`)**:
     - Connects via PgBouncer / Prisma connection pooler.
     - Used by the API server at runtime.
     - Enforces connection pooling (`DB_POOL_MAX=5`) to prevent connection exhaustion.
  2. **Direct Migration Connection (`DATABASE_DIRECT_URL`)**:
     - Direct connection to PostgreSQL port bypassing the connection pooler.
     - Used by `drizzle-kit` during schema migrations (`pnpm db:migrate`) to permit transactional DDL statements.
- **SSL / TLS Enforcement**:
  - In production and cloud environments, SSL is enforced (`DB_SSL=require`).
  - Connections to cloud providers (`*.prisma.io`, `*.render.com`, etc.) automatically require SSL.
  - Local development and test environments default to unencrypted connections (`127.0.0.1:5432`).
- **Test Database Isolation**:
  - Automated tests require a separate disposable database (`TEST_DATABASE_URL`).
  - Automated unit tests (`pnpm test:unit`) run without PostgreSQL.
  - Tests never connect to or mutate staging or production databases.

---

## 3. Environment Variables & Secret Management

All sensitive secrets must be configured via cloud environment variables (e.g., Render Dashboard Secret Management) and **never** committed to version control.

### 3.1 API Service (`apps/api` — Render)

| Variable                | Type   | Default       | Description                                                   |
| ----------------------- | ------ | ------------- | ------------------------------------------------------------- |
| `NODE_ENV`              | String | `development` | Set to `production` in production environments                |
| `HOST`                  | String | `127.0.0.1`   | Network interface (`0.0.0.0` on Render)                       |
| `PORT`                  | Number | `3001`        | HTTP port for Fastify server                                  |
| `LOG_LEVEL`             | String | `info`        | Logging verbosity (`fatal`, `error`, `warn`, `info`, `debug`) |
| `DATABASE_URL`          | String | _Required_    | PostgreSQL connection URL (pooled)                            |
| `DATABASE_DIRECT_URL`   | String | _Optional_    | PostgreSQL direct connection URL (for migrations)             |
| `DB_POOL_MAX`           | Number | `5`           | Maximum pooled database connections                           |
| `DB_SSL`                | String | `require`     | SSL mode (`require`, `prefer`, `disable`)                     |
| `SESSION_SECRET`        | String | _Required_    | High-entropy session secret (`>= 32` characters)              |
| `SESSION_TTL_HOURS`     | Number | `12`          | Admin session cookie lifespan                                 |
| `ALLOWED_ORIGINS`       | String | _Optional_    | Comma-separated allowed frontend origins for CORS/CSRF        |
| `STORAGE_DRIVER`        | String | `cloudinary`  | Media storage driver (`memory`, `disk`, or `cloudinary`)      |
| `CLOUDINARY_CLOUD_NAME` | String | _Optional_    | Cloudinary cloud name for product media storage               |
| `CLOUDINARY_API_KEY`    | String | _Optional_    | Cloudinary API key                                            |
| `CLOUDINARY_API_SECRET` | String | _Optional_    | Cloudinary API secret                                         |

### 3.2 Frontend Services (`apps/storefront` & `apps/admin` — Vercel)

| Variable              | Type   | Default                 | Description                                    |
| --------------------- | ------ | ----------------------- | ---------------------------------------------- |
| `NODE_ENV`            | String | `development`           | Set to `production` in production environments |
| `PORT`                | Number | `3000`                  | HTTP port for Next.js server                   |
| `API_INTERNAL_URL`    | String | `http://127.0.0.1:3001` | Private internal API URL for SSR proxying      |
| `NEXT_PUBLIC_API_URL` | String | _Optional_              | Public API URL pointing to Render backend API  |

---

## 4. Database Migrations & Schema Deployment

### 4.1 Running Controlled Migrations

To verify database readiness and execute pending Drizzle migrations (without rebuilding Next.js frontends):

```bash
# Verify DB connectivity, Drizzle journal hashes/ordering, and schema compatibility
pnpm db:ready

# Execute preflight, advisory-lock, timeout-enforced direct migration, and post-flight verification
pnpm db:migrate
```

Controlled migration invariants (`packages/persistence/src/migration-runner.ts` + `scripts/db-migrate.ts`):

- **Direct URL required in production:** Requires `DATABASE_DIRECT_URL` (never pooled `DATABASE_URL`). Migrations refuse pooled endpoints (`isPooledDatabaseUrl`).
- **Explicit session timeouts (not `PGOPTIONS`):** Connects via `postgres.js` `connection: { lock_timeout, statement_timeout }` (default `5000ms` / `60000ms`, tunable via `DB_LOCK_TIMEOUT_MS` / `DB_STATEMENT_TIMEOUT_MS`) and verifies `SHOW` / `current_setting(...)` values at runtime before running DDL. (`PGOPTIONS` is ignored by `postgres.js`.)
- **Concurrency protection:** Acquires PostgreSQL session advisory lock (`749182041` via `pg_try_advisory_lock`) before pre-flight/migration and always unlocks in `finally`.
- **Failure & rollback safety:** Refuses to advance when applied migration hashes or timestamps mismatch `meta/_journal.json`; Drizzle runs pending migrations inside a transaction so partial SQL errors roll back atomically without advancing `__drizzle_migrations`.

### 4.2 Verifying Migration Status

```bash
pnpm --filter @palnadu/persistence db:check
```

### 4.3 Safe Migration Rules

- All schema migrations must be strictly additive and backward-compatible with running API services (`182f897`-style additive forward compatibility; older compatible builds accept `ahead_compatible` schemas).
- Never drop columns or tables in the same release as application code changes.
- Pre-deploy migrations always run inside a write-frozen maintenance window before new application containers take traffic.

---

## 5. Backup, Restore, and Disaster Recovery

### 5.1 Automated Snapshots

- Prisma Postgres and Render PostgreSQL provide daily automated backups with point-in-time recovery (PITR) retained for 7 days on standard plans.

### 5.2 PostgreSQL 17 Manual Backup & Isolated Restore Rehearsal

Install/verify PostgreSQL 17 client tooling (`postgresql@17` `pg_dump`, `pg_restore`, `psql`) matching production PostgreSQL `17.2`:

```bash
# 1. Export custom-format PostgreSQL 17 dump over direct connection
pg_dump --format=custom --no-owner --no-acl --verbose "$DATABASE_DIRECT_URL" > palnadu_backup_$(date +%Y%m%d_%H%M%S).dump

# 2. Rehearse restore into an isolated disposable PG 17 database (never production!)
createdb -h 127.0.0.1 -U postgres palnadu_restore_rehearsal
pg_restore --clean --if-exists --no-owner --no-acl -d "$REHEARSAL_DIRECT_URL" palnadu_backup_YYYYMMDD_HHMMSS.dump
```

> Never assume restoring an older dump overwrites harmlessly: freeze writes before backup + migration, and do not overwrite post-backup production writes without an explicit data-reconciliation plan.

### 5.3 Database Restore Procedure

In the event of database corruption or catastrophic failure:

```bash
# 1. Freeze API writes / enter maintenance mode immediately
# 2. Rehearse/validate the target dump against a disposable PG 17 database first
# 3. Restore database from verified snapshot
pg_restore --clean --if-exists --no-owner --no-acl --verbose -d "$DATABASE_DIRECT_URL" palnadu_backup_YYYYMMDD_HHMMSS.dump
# 4. Verify schema/data integrity (pnpm db:ready)
# 5. Resume application traffic only after smoke verification passes
```

---

## 6. Health Probes, Monitoring, & Observability

### 6.1 Probes

- **Liveness Probe**: `GET /api/v1/health`
  - Responds with HTTP `200 OK` `{ "status": "ok" }`.
  - Verifies that the Fastify Node.js event loop is alive and responding to requests.
- **Schema-Aware Readiness Probe**: `GET /api/v1/ready`
  - Responds with HTTP `200 OK` `{ "status": "ready" }` **only when**:
    1. `SELECT 1` succeeds on PostgreSQL, AND
    2. `verifySchemaCompatibility()` confirms Drizzle `_journal.json` hashes/ordering and required `schema.ts` tables/columns are compatible (`compatible` or `ahead_compatible`).
  - Returns HTTP `503 Service Unavailable` (`{ error: { code: "SERVICE_UNAVAILABLE", message: "Service is not ready", requestId } }`) if PostgreSQL is unreachable OR migrations are uninitialized, behind, or corrupted — logging detailed counts privately without leaking schema internals publicly.

### 6.2 Monitoring & Alert Thresholds

- **5xx Error Rate**: Alert when 5xx errors exceed 1% over a 5-minute rolling window.
- **Latency**: Alert when P95 response time exceeds 800ms over a 10-minute period.
- **Memory Usage**: Alert when container memory utilization exceeds 85%.
- **Database Connection Utilization**: Alert when active pool connections exceed 80% of `DB_POOL_MAX`.

### 6.3 Edge Caching, Cold-Start Prevention & Observability

To guarantee consistently fast public storefront performance (< 50ms) regardless of backend container dormancy:

1. **Render Production Hosting Configuration**:
   - `palnadu-api` web service must be configured with `plan: starter` (or higher) with persistent instances in the Singapore region (`singapore`).
   - Starter and higher instances do not spin down after 15 minutes of inactivity (zero-sleep guarantee).
   - Fastify pre-warms the database connection pool on boot before listening on the port, eliminating initial TLS 1.3 handshake latency.
   - Artificial health pingers are strictly prohibited per engineering governance.

2. **Vercel CDN Edge Caching & Stale-While-Revalidate (SWR)**:
   - Public catalogue endpoints (`/categories`, `/brands`, `/products`, `/products/:slug`, recommendations) emit:
     `Cache-Control: public, max-age=60, s-maxage=86400, stale-while-revalidate=604800`
   - Vercel's global CDN caches responses for 24 hours (`s-maxage=86400`) and serves stale content instantly (< 50ms) for up to 7 days while asynchronously revalidating with Render.
   - Fastify generates HTTP `ETag` (SHA-1 weak tag) and supports conditional `If-None-Match` requests returning `304 Not Modified` with zero payload body.

3. **Strict Separation of Caching Policies**:
   - **Public Catalogue Data**: Edge-cached with SWR for maximum speed.
   - **Quotations & Basket**: Strictly `Cache-Control: private, no-cache, no-store, must-revalidate`.
   - **Inventory & Stock**: Strictly `Cache-Control: private, no-cache, no-store, must-revalidate`.
   - **Admin & Auth**: Strictly `Cache-Control: private, no-cache, no-store, must-revalidate`.

4. **Cache Invalidation & On-Demand Revalidation**:
   - Fastify maintains a monotonic `catalogueRevision` updated on all administrative mutations.
   - Responses include `X-Catalogue-Revision: <revision>`.
   - On-demand edge cache invalidation endpoint: `POST /api/revalidate` with `x-revalidate-secret` purges Vercel's cache tags and paths on demand.
   - `StorefrontClient` includes in-memory deduplication and cache clearing (`clearCache()`).

5. **Production Observability**:
   - Fastify injects `Server-Timing: app;dur=...` into all responses.
   - Inspect `x-vercel-cache: HIT | MISS | STALE` in browser devtools or Vercel Edge logs.
   - Any request exceeding 1000ms triggers a `Slow route detected` warning log.

---

## 7. Coordinated Production Release Gate & Rollback Strategy

Automatic production deployments remain **paused** on both Render (`autoDeploy: false` / `no`) and Vercel (`commandForIgnoringBuildStep`) so code merges on `main` never activate incompatible application releases against an unmigrated database.

### 7.1 Nine-Stage Manual Release Gate

1. **Code Quality Gates**: Confirm `main` passed `check:workspace`, `check:governance`, `check:knip`, `check:jscpd`, `lint`, `typecheck`, `test`, and `audit`.
2. **Manual Write Freeze Enforcement (Platform Boundary)**:
   - _Manual step required:_ Suspend Render web service/workers/scheduled jobs (or enable edge maintenance blocking all mutating API/Vercel endpoints) **before** taking the final pre-migration backup.
   - `release:gate` automatically queries PostgreSQL `pg_stat_activity` & `pg_locks` to reject preflight if active writers, idle-in-transaction sessions, or conflicting exclusive locks exist, AND requires `--maintenance-window=<id>` + `--traffic-paused-by=<operator>`. DB idle inspection alone cannot prove upstream HTTP traffic is paused; operators must enforce the Render/edge suspension manually.
3. **Database Preflight + Cryptographic Backup & Isolated Restore Parity**:
   - Capture PG 17 `pg_dump --format=custom` over `DATABASE_DIRECT_URL` and restore into a **distinct disposable PG 17 database** (`--restore-db-url`).
   - Run `pnpm release:gate -- --phase=preflight --require-direct --backup-file=<dump> --restore-db-url=<disposable-url> --maintenance-window=<id> --traffic-paused-by=<operator>`.
   - The gate refuses pooled targets and self-restores, validates the archive TOC with `pg_restore --list`, hashes the dump (SHA-256), and verifies exact `__drizzle_migrations` + core row-count parity (`shops`, `categories`, `brands`, `products`, `quotation_requests`) between target DB and isolated restore DB.
4. **Controlled Migration Execution**: Run `pnpm db:migrate` (and `pnpm --filter @palnadu/persistence db:migrate`, which delegates to `scripts/db-migrate.ts`) over `DATABASE_DIRECT_URL` with live-verified `lock_timeout` / `statement_timeout` and PostgreSQL session advisory lock `749182041`.
5. **Post-Migration Verification**: Confirm zero pending migrations, matching journal hashes/ordering, full column/type/nullability parity against `schema.ts`, and preserved row counts.
6. **Backend Deployment & Schema-Aware Readiness**: Trigger manual Render deploy; Render probes `GET /api/v1/ready` (`healthCheckPath`) and blocks cutover on `503 SERVICE_UNAVAILABLE` until compatibility succeeds (`200`). Incompatible future schemas (`incompatible_ahead`) fail readiness explicitly rather than assuming forward migrations are backward-safe.
7. **Frontend Deployment & Compatibility Verification**: Deploy `apps/storefront` and `apps/admin` on Vercel pointing to the verified API release.
8. **Production Smoke Tests & Safe Reopening**: Run `pnpm release:gate -- --phase=verify --api-url=... --storefront-url=... --admin-url=... --writes-reopened`, confirm `200` on `/api/v1/health`, `/api/v1/ready`, public APIs, Storefront, and Admin `/login`, then reopen Render/customer traffic.

### 7.2 Immediate Rollback & Recovery Procedure

If readiness probes (`503`), release-gate checks, or smoke tests fail:

1. **Contain & Pause**: Keep automatic deployments paused on Render and Vercel; keep write freeze active if a restore is needed.
2. **Application Rollback**:
   - Roll back Render (`palnadu-api`) and Vercel (`apps/storefront`, `apps/admin`) to the previous compatible deployment.
   - Additive schema migrations preserve `ahead_compatible` readiness for the prior compatible release when no column drops occurred.
3. **Database Recovery**:
   - Only restore the pre-migration PG 17 backup (Section 5.3) under a write freeze after accounting for or preserving any writes created after the backup timestamp.
