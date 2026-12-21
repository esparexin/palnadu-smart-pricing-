import { describe, expect, it } from 'vitest';
import {
  collectSchemaExpectations,
  readLocalMigrationJournal,
  resolveDefaultMigrationsFolder,
} from './migration-journal.js';
import { evaluateMigrationCompatibility, type LiveColumnMetadata } from './migration-state.js';

describe('migration compatibility verification (SSOT)', () => {
  const localEntries = readLocalMigrationJournal(resolveDefaultMigrationsFolder());
  const expectedSchema = collectSchemaExpectations();

  function buildMatchingColumns(
    options: {
      omitColumn?: { table: string; column: string };
      omitTable?: string;
      overrideColumn?: { table: string; column: string; meta: Partial<LiveColumnMetadata> };
      extraColumn?: { table: string; meta: LiveColumnMetadata };
    } = {},
  ): Map<string, Map<string, LiveColumnMetadata>> {
    const map = new Map<string, Map<string, LiveColumnMetadata>>();
    for (const t of expectedSchema) {
      if (t.name === options.omitTable) continue;
      const cols = new Map<string, LiveColumnMetadata>();
      for (const c of t.columns) {
        if (options.omitColumn?.table === t.name && options.omitColumn.column === c.name) {
          continue;
        }
        const meta: LiveColumnMetadata = {
          columnName: c.name,
          udtName: c.udtName,
          isNullable: !c.notNull,
          hasDefault: false,
          ...(options.overrideColumn?.table === t.name && options.overrideColumn.column === c.name
            ? options.overrideColumn.meta
            : {}),
        };
        cols.set(c.name, meta);
      }
      if (options.extraColumn?.table === t.name) {
        cols.set(options.extraColumn.meta.columnName, options.extraColumn.meta);
      }
      map.set(t.name, cols);
    }
    return map;
  }

  function buildApplied(count = localEntries.length) {
    return localEntries.slice(0, count).map((e, index) => ({
      id: index + 1,
      hash: e.hash,
      created_at: String(e.when),
    }));
  }

  it('passes when all local migrations and schema columns/types match in exact order', () => {
    const report = evaluateMigrationCompatibility({
      localEntries,
      appliedRows: buildApplied(),
      existingColumns: buildMatchingColumns(),
      expectedSchema,
    });
    expect(report.compatible).toBe(true);
    expect(report.status).toBe('compatible');
    expect(report.pendingTags).toEqual([]);
    expect(report.hashMismatches).toEqual([]);
    expect(report.orderViolations).toEqual([]);
    expect(report.incompatibleSchemaChanges).toEqual([]);
  });

  it('allows truly additive ahead_compatible migrations with nullable or defaulted extra columns', () => {
    const report = evaluateMigrationCompatibility({
      localEntries,
      appliedRows: [
        ...buildApplied(),
        {
          id: localEntries.length + 1,
          hash: 'a'.repeat(64),
          created_at: String(localEntries[localEntries.length - 1]!.when + 10_000),
        },
      ],
      existingColumns: buildMatchingColumns({
        extraColumn: {
          table: 'products',
          meta: {
            columnName: 'future_notes',
            udtName: 'text',
            isNullable: true,
            hasDefault: false,
          },
        },
      }),
      expectedSchema,
    });
    expect(report.compatible).toBe(true);
    expect(report.status).toBe('ahead_compatible');
    expect(report.aheadCount).toBe(1);
  });

  it('rejects unsupported ahead schemas that add NOT NULL extra columns without default or alter types', () => {
    const extraNotNull = evaluateMigrationCompatibility({
      localEntries,
      appliedRows: [
        ...buildApplied(),
        {
          id: localEntries.length + 1,
          hash: 'b'.repeat(64),
          created_at: String(localEntries[localEntries.length - 1]!.when + 10_000),
        },
      ],
      existingColumns: buildMatchingColumns({
        extraColumn: {
          table: 'quotation_requests',
          meta: {
            columnName: 'breaking_required_col',
            udtName: 'text',
            isNullable: false,
            hasDefault: false,
          },
        },
      }),
      expectedSchema,
    });
    expect(extraNotNull.compatible).toBe(false);
    expect(extraNotNull.status).toBe('incompatible_ahead');
    expect(extraNotNull.incompatibleSchemaChanges[0]).toContain('breaking_required_col');

    const typeDrift = evaluateMigrationCompatibility({
      localEntries,
      appliedRows: [
        ...buildApplied(),
        {
          id: localEntries.length + 1,
          hash: 'c'.repeat(64),
          created_at: String(localEntries[localEntries.length - 1]!.when + 20_000),
        },
      ],
      existingColumns: buildMatchingColumns({
        overrideColumn: {
          table: 'products',
          column: 'name',
          meta: { udtName: 'int4' },
        },
      }),
      expectedSchema,
    });
    expect(typeDrift.compatible).toBe(false);
    expect(typeDrift.status).toBe('incompatible_ahead');
    expect(typeDrift.incompatibleSchemaChanges[0]).toContain('Type mismatch on products.name');
  });

  it('rejects ahead rows with invalid non-SHA256 hash format', () => {
    const report = evaluateMigrationCompatibility({
      localEntries,
      appliedRows: [
        ...buildApplied(),
        {
          id: localEntries.length + 1,
          hash: 'not-a-sha256',
          created_at: String(localEntries[localEntries.length - 1]!.when + 10_000),
        },
      ],
      existingColumns: buildMatchingColumns(),
      expectedSchema,
    });
    expect(report.compatible).toBe(false);
    expect(report.status).toBe('corrupted');
    expect(report.orderViolations.some((v) => v.includes('SHA-256'))).toBe(true);
  });

  it('fails as behind when pending migrations exist (e.g. 28/32 applied)', () => {
    const report = evaluateMigrationCompatibility({
      localEntries,
      appliedRows: buildApplied(Math.max(1, localEntries.length - 4)),
      existingColumns: buildMatchingColumns({
        omitColumn: { table: 'products', column: 'product_role' },
      }),
      expectedSchema,
    });
    expect(report.compatible).toBe(false);
    expect(report.status).toBe('behind');
    expect(report.pendingTags).toHaveLength(4);
  });

  it('fails as uninitialized when zero migrations exist', () => {
    const report = evaluateMigrationCompatibility({
      localEntries,
      appliedRows: [],
      existingColumns: new Map(),
      expectedSchema,
    });
    expect(report.compatible).toBe(false);
    expect(report.status).toBe('uninitialized');
    expect(report.pendingTags).toHaveLength(localEntries.length);
  });

  it('detects hash mismatch, skipped out-of-order entries, and missing tables/columns', () => {
    const appliedBadHash = buildApplied();
    appliedBadHash[2] = { ...appliedBadHash[2]!, hash: 'tampered-hash-value' };
    const hashReport = evaluateMigrationCompatibility({
      localEntries,
      appliedRows: appliedBadHash,
      existingColumns: buildMatchingColumns(),
      expectedSchema,
    });
    expect(hashReport.compatible).toBe(false);
    expect(hashReport.status).toBe('corrupted');
    expect(hashReport.hashMismatches[0]?.tag).toBe(localEntries[2]?.tag);

    const appliedSkipped = buildApplied();
    appliedSkipped[1] = {
      id: 2,
      hash: localEntries[2]!.hash,
      created_at: String(localEntries[2]!.when),
    };
    const skipReport = evaluateMigrationCompatibility({
      localEntries,
      appliedRows: appliedSkipped,
      existingColumns: buildMatchingColumns(),
      expectedSchema,
    });
    expect(skipReport.status).toBe('corrupted');
    expect(skipReport.orderViolations.some((v) => v.includes('skipped migration'))).toBe(true);

    const missingCol = evaluateMigrationCompatibility({
      localEntries,
      appliedRows: buildApplied(),
      existingColumns: buildMatchingColumns({
        omitColumn: { table: 'products', column: 'product_role' },
      }),
      expectedSchema,
    });
    expect(missingCol.status).toBe('corrupted');
    expect(missingCol.missingColumns).toContain('products.product_role');

    const missingTbl = evaluateMigrationCompatibility({
      localEntries,
      appliedRows: buildApplied(),
      existingColumns: buildMatchingColumns({ omitTable: 'shop_enabled_categories' }),
      expectedSchema,
    });
    expect(missingTbl.status).toBe('corrupted');
    expect(missingTbl.missingTables).toContain('shop_enabled_categories');
  });
});
