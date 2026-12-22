export type Row = Record<string, string | number | null>

const quote = (value: string | number | null) =>
  typeof value === 'string' ? `'${value.replaceAll("'", "''")}'` : String(value)

// Logins, attempts and the migration list are made again after a restore, so they stay out.
const skipped = /^(sqlite_|_cf_|d1_migrations$|owner_users$|sessions$|attempts$)/

export const isSaved = (table: string) => !skipped.test(table)

// Clears each table first, so setup rows never clash with the saved ones.
export const toSql = (tables: { name: string; rows: Row[] }[]) =>
  [
    'PRAGMA defer_foreign_keys = on;',
    ...tables.map(({ name }) => `DELETE FROM ${name};`),
    ...tables.flatMap(({ name, rows }) =>
      rows.map(
        (row) => `INSERT INTO ${name} (${Object.keys(row).join(', ')}) VALUES (${Object.values(row).map(quote).join(', ')});`,
      ),
    ),
    '',
  ].join('\n')
