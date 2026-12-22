import type { LocalMigrationEntry, SchemaTableExpectation } from './migration-journal.js';

export type MigrationCompatibilityStatus =
  | 'compatible'
  | 'ahead_compatible'
  | 'incompatible_ahead'
  | 'behind'
  | 'uninitialized'
  | 'corrupted';

export interface AppliedMigrationRow {
  id: number;
  hash: string;
  created_at: string | number | null;
}

export interface LiveColumnMetadata {
  columnName: string;
  udtName: string;
  isNullable: boolean;
  hasDefault: boolean;
}

export interface MigrationHashMismatch {
  tag: string;
  expectedHash: string;
  actualHash: string;
  appliedId: number;
}

export interface DatabaseMigrationReport {
  status: MigrationCompatibilityStatus;
  compatible: boolean;
  appliedCount: number;
  expectedCount: number;
  pendingTags: string[];
  aheadCount: number;
  hashMismatches: MigrationHashMismatch[];
  orderViolations: string[];
  missingTables: string[];
  missingColumns: string[];
  incompatibleSchemaChanges: string[];
}

function parseTimestamp(value: string | number | null): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function collectOrderViolations(sortedApplied: AppliedMigrationRow[]): string[] {
  const violations: string[] = [];
  let prevCreatedAt = -Infinity;
  for (const row of sortedApplied) {
    const ts = parseTimestamp(row.created_at);
    if (ts === null) {
      violations.push(`Applied migration id=${row.id} has missing created_at timestamp.`);
    } else if (ts <= prevCreatedAt) {
      violations.push(
        `Applied migration id=${row.id} has non-monotonic timestamp ${ts} (<= ${prevCreatedAt}).`,
      );
    }
    if (ts !== null) prevCreatedAt = ts;
  }
  return violations;
}

function compareAppliedPrefix(
  sortedApplied: AppliedMigrationRow[],
  localEntries: LocalMigrationEntry[],
): { hashMismatches: MigrationHashMismatch[]; orderViolations: string[] } {
  const hashMismatches: MigrationHashMismatch[] = [];
  const orderViolations: string[] = [];
  const compareCount = Math.min(sortedApplied.length, localEntries.length);

  for (let i = 0; i < compareCount; i += 1) {
    const applied = sortedApplied[i]!;
    const expected = localEntries[i]!;
    if (applied.hash !== expected.hash) {
      const laterMatch = localEntries.slice(i + 1).find((item) => item.hash === applied.hash);
      if (laterMatch) {
        orderViolations.push(
          `Expected "${expected.tag}" at position ${i + 1}, but found "${laterMatch.tag}" (skipped migration).`,
        );
      } else {
        hashMismatches.push({
          tag: expected.tag,
          expectedHash: expected.hash,
          actualHash: applied.hash,
          appliedId: applied.id,
        });
      }
      continue;
    }
    if (parseTimestamp(applied.created_at) !== expected.when) {
      orderViolations.push(
        `Migration "${expected.tag}" timestamp mismatch: expected ${expected.when}, found ${String(applied.created_at)}.`,
      );
    }
  }
  return { hashMismatches, orderViolations };
}

function inspectTableColumns(
  table: SchemaTableExpectation,
  liveCols: Map<string, LiveColumnMetadata>,
): { missingColumns: string[]; incompatibleSchemaChanges: string[] } {
  const missingColumns: string[] = [];
  const incompatibleSchemaChanges: string[] = [];
  const expectedNames = new Set(table.columns.map((c) => c.name));

  for (const col of table.columns) {
    const actual = liveCols.get(col.name);
    if (!actual) {
      missingColumns.push(`${table.name}.${col.name}`);
      continue;
    }
    if (actual.udtName !== col.udtName) {
      incompatibleSchemaChanges.push(
        `Type mismatch on ${table.name}.${col.name}: expected ${col.udtName}, found ${actual.udtName}.`,
      );
    }
    if (!col.notNull && !actual.isNullable && !actual.hasDefault) {
      incompatibleSchemaChanges.push(
        `Nullability tightened on ${table.name}.${col.name}: nullable in code but NOT NULL without default in DB.`,
      );
    }
  }

  // Unrecognized columns added by future migrations must be nullable or have defaults for backward compatibility.
  for (const [colName, actual] of liveCols.entries()) {
    if (!expectedNames.has(colName) && !actual.isNullable && !actual.hasDefault) {
      incompatibleSchemaChanges.push(
        `Unsupported extra column ${table.name}.${colName}: NOT NULL without default breaks writes from this app version.`,
      );
    }
  }

  return { missingColumns, incompatibleSchemaChanges };
}

function collectSchemaDiffs(
  expectedSchema: SchemaTableExpectation[],
  existingColumns?: Map<string, Map<string, LiveColumnMetadata>>,
): {
  missingTables: string[];
  missingColumns: string[];
  incompatibleSchemaChanges: string[];
} {
  if (!existingColumns) {
    return { missingTables: [], missingColumns: [], incompatibleSchemaChanges: [] };
  }
  const missingTables: string[] = [];
  const missingColumns: string[] = [];
  const incompatibleSchemaChanges: string[] = [];
  for (const table of expectedSchema) {
    const liveCols = existingColumns.get(table.name);
    if (!liveCols) {
      missingTables.push(table.name);
      continue;
    }
    const diff = inspectTableColumns(table, liveCols);
    missingColumns.push(...diff.missingColumns);
    incompatibleSchemaChanges.push(...diff.incompatibleSchemaChanges);
  }
  return { missingTables, missingColumns, incompatibleSchemaChanges };
}

function resolveCompatibilityStatus(params: {
  hasCorruption: boolean;
  appliedCount: number;
  expectedCount: number;
  pendingCount: number;
  aheadCount: number;
  schemaBroken: boolean;
}): MigrationCompatibilityStatus {
  if (params.hasCorruption) return 'corrupted';
  if (params.appliedCount === 0 && params.expectedCount > 0) return 'uninitialized';
  if (params.pendingCount > 0) return 'behind';
  if (params.aheadCount > 0) {
    return params.schemaBroken ? 'incompatible_ahead' : 'ahead_compatible';
  }
  if (params.schemaBroken) return 'corrupted';
  return 'compatible';
}

/** Evaluates applied migrations and live schema metadata against the Drizzle journal & schema SSOT. */
export function evaluateMigrationCompatibility(params: {
  localEntries: LocalMigrationEntry[];
  appliedRows: AppliedMigrationRow[];
  existingColumns?: Map<string, Map<string, LiveColumnMetadata>>;
  expectedSchema?: SchemaTableExpectation[];
}): DatabaseMigrationReport {
  const { localEntries, appliedRows, existingColumns, expectedSchema = [] } = params;
  const sortedApplied = [...appliedRows].sort((a, b) => Number(a.id) - Number(b.id));
  const orderViolations = collectOrderViolations(sortedApplied);
  const prefix = compareAppliedPrefix(sortedApplied, localEntries);
  orderViolations.push(...prefix.orderViolations);

  const lastLocalWhen = localEntries[localEntries.length - 1]?.when ?? -Infinity;
  const aheadRows = sortedApplied.slice(localEntries.length);
  for (const extra of aheadRows) {
    const ts = parseTimestamp(extra.created_at);
    if (ts === null || ts <= lastLocalWhen) {
      orderViolations.push(
        `Unexpected applied migration id=${extra.id} at timestamp ${String(extra.created_at)} <= ${lastLocalWhen}.`,
      );
    }
    if (!/^[a-f0-9]{64}$/i.test(extra.hash)) {
      orderViolations.push(
        `Applied future migration id=${extra.id} has invalid SHA-256 hash format.`,
      );
    }
  }

  const pendingTags =
    sortedApplied.length < localEntries.length
      ? localEntries.slice(sortedApplied.length).map((entry) => entry.tag)
      : [];
  const diffs = collectSchemaDiffs(expectedSchema, existingColumns);
  const schemaBroken =
    diffs.missingTables.length > 0 ||
    diffs.missingColumns.length > 0 ||
    diffs.incompatibleSchemaChanges.length > 0;
  const status = resolveCompatibilityStatus({
    hasCorruption: prefix.hashMismatches.length > 0 || orderViolations.length > 0,
    appliedCount: sortedApplied.length,
    expectedCount: localEntries.length,
    pendingCount: pendingTags.length,
    aheadCount: aheadRows.length,
    schemaBroken,
  });

  return {
    status,
    compatible: (status === 'compatible' || status === 'ahead_compatible') && !schemaBroken,
    appliedCount: sortedApplied.length,
    expectedCount: localEntries.length,
    pendingTags,
    aheadCount: status === 'ahead_compatible' ? aheadRows.length : 0,
    hashMismatches: prefix.hashMismatches,
    orderViolations,
    ...diffs,
  };
}
