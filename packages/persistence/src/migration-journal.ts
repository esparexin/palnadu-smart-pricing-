import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { is } from 'drizzle-orm';
import { getTableConfig, PgTable } from 'drizzle-orm/pg-core';
import * as schema from './schema.js';

export interface LocalMigrationEntry {
  idx: number;
  tag: string;
  when: number;
  hash: string;
  sqlPath: string;
}

export interface SchemaColumnExpectation {
  name: string;
  udtName: string;
  notNull: boolean;
}

export interface SchemaTableExpectation {
  name: string;
  columns: SchemaColumnExpectation[];
}

interface RawJournalEntry {
  idx?: unknown;
  tag?: unknown;
  when?: unknown;
}

export function normalizeSqlTypeToUdtName(sqlType: string): string {
  const base = sqlType
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .trim();
  const mapped: Record<string, string> = {
    'double precision': 'float8',
    integer: 'int4',
    bigint: 'int8',
    smallint: 'int2',
    boolean: 'bool',
    'timestamp with time zone': 'timestamptz',
    'timestamp without time zone': 'timestamp',
    'character varying': 'varchar',
    serial: 'int4',
    bigserial: 'int8',
  };
  return mapped[base] ?? base;
}

/** Resolves the Drizzle migrations directory relative to `@palnadu/persistence`. */
export function resolveDefaultMigrationsFolder(): string {
  return resolve(dirname(fileURLToPath(import.meta.url)), '../drizzle');
}

/** Reads `_journal.json` and computes exact Drizzle SHA-256 hashes for each migration file. */
export function readLocalMigrationJournal(
  migrationsFolder = resolveDefaultMigrationsFolder(),
): LocalMigrationEntry[] {
  const journalPath = resolve(migrationsFolder, 'meta/_journal.json');
  if (!existsSync(journalPath)) {
    throw new Error(`Drizzle migration journal not found: ${journalPath}`);
  }
  const parsed = JSON.parse(readFileSync(journalPath, 'utf8')) as { entries?: unknown };
  if (!Array.isArray(parsed.entries)) {
    throw new Error(`Invalid Drizzle migration journal entries in ${journalPath}`);
  }

  const seenTags = new Set<string>();
  let previousWhen = -Infinity;
  return parsed.entries.map((raw, index) => {
    const entry = raw as RawJournalEntry;
    if (
      typeof entry.tag !== 'string' ||
      entry.tag.length === 0 ||
      typeof entry.when !== 'number' ||
      !Number.isFinite(entry.when)
    ) {
      throw new Error(`Malformed journal entry at index ${index} in ${journalPath}`);
    }
    if (seenTags.has(entry.tag)) {
      throw new Error(`Duplicate migration tag "${entry.tag}" in ${journalPath}`);
    }
    if (entry.when <= previousWhen) {
      throw new Error(`Non-monotonic migration timestamp for "${entry.tag}" in ${journalPath}`);
    }
    seenTags.add(entry.tag);
    previousWhen = entry.when;

    const sqlPath = resolve(migrationsFolder, `${entry.tag}.sql`);
    if (!existsSync(sqlPath)) {
      throw new Error(`Missing migration SQL file for "${entry.tag}": ${sqlPath}`);
    }
    const content = readFileSync(sqlPath, 'utf8');
    const hash = createHash('sha256').update(content).digest('hex');
    return {
      idx: typeof entry.idx === 'number' ? entry.idx : index,
      tag: entry.tag,
      when: entry.when,
      hash,
      sqlPath,
    };
  });
}

/** Derives expected PostgreSQL tables, column types, and nullability from Drizzle `schema.ts`. */
export function collectSchemaExpectations(): SchemaTableExpectation[] {
  const byName = new Map<string, SchemaColumnExpectation[]>();
  for (const value of Object.values(schema)) {
    if (!is(value, PgTable)) continue;
    const config = getTableConfig(value);
    if (!byName.has(config.name)) {
      byName.set(
        config.name,
        config.columns.map((column) => ({
          name: column.name,
          udtName: normalizeSqlTypeToUdtName(column.getSQLType()),
          notNull: Boolean(column.notNull),
        })),
      );
    }
  }
  return [...byName.entries()]
    .map(([name, columns]) => ({ name, columns }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
