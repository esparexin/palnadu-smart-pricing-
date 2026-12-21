import type postgres from 'postgres';
import {
  collectSchemaExpectations,
  readLocalMigrationJournal,
  resolveDefaultMigrationsFolder,
  type SchemaTableExpectation,
} from './migration-journal.js';
import {
  evaluateMigrationCompatibility,
  type AppliedMigrationRow,
  type DatabaseMigrationReport,
  type LiveColumnMetadata,
} from './migration-state.js';

function isMissingRelationError(error: unknown): boolean {
  const pgCode =
    typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
  return pgCode === '42P01' || pgCode === '3F000';
}

/** Queries PostgreSQL migration journal and `information_schema.columns` to verify compatibility. */
export async function inspectDatabaseCompatibility(
  sql: postgres.Sql,
  options: { migrationsFolder?: string; skipSchemaCheck?: boolean } = {},
): Promise<DatabaseMigrationReport> {
  const localEntries = readLocalMigrationJournal(
    options.migrationsFolder ?? resolveDefaultMigrationsFolder(),
  );
  let appliedRows: AppliedMigrationRow[] = [];
  try {
    appliedRows = await sql<AppliedMigrationRow[]>`
      select id, hash, created_at from drizzle.__drizzle_migrations order by id asc
    `;
  } catch (error) {
    if (!isMissingRelationError(error)) throw error;
  }

  let existingColumns: Map<string, Map<string, LiveColumnMetadata>> | undefined;
  let expectedSchema: SchemaTableExpectation[] = [];
  if (!options.skipSchemaCheck) {
    expectedSchema = collectSchemaExpectations();
    const columnRows = await sql<
      {
        table_name: string;
        column_name: string;
        udt_name: string;
        is_nullable: string;
        column_default: string | null;
        is_identity: string;
        is_generated: string;
      }[]
    >`
      select
        table_name, column_name, udt_name, is_nullable, column_default, is_identity, is_generated
      from information_schema.columns
      where table_schema = 'public'
    `;
    existingColumns = new Map();
    for (const row of columnRows) {
      let cols = existingColumns.get(row.table_name);
      if (!cols) {
        cols = new Map();
        existingColumns.set(row.table_name, cols);
      }
      cols.set(row.column_name, {
        columnName: row.column_name,
        udtName: row.udt_name,
        isNullable: row.is_nullable === 'YES',
        hasDefault:
          row.column_default !== null || row.is_identity === 'YES' || row.is_generated !== 'NEVER',
      });
    }
  }

  return evaluateMigrationCompatibility({
    localEntries,
    appliedRows,
    existingColumns,
    expectedSchema,
  });
}
