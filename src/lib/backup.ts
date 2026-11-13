import type { Client, InStatement } from "@libsql/client";

/** A full copy of your data as plain JSON: every table, every row. */
export type Backup = {
  app: "os-organizer";
  version: 1;
  exportedAt: string;
  tables: Record<string, Record<string, unknown>[]>;
};

type Row = Record<string, unknown>;

/** App tables, parents before children, so foreign keys hold while inserting. */
export async function tablesInOrder(db: Client) {
  const names = (
    await db.execute("select name from sqlite_master where type = 'table' and name not like 'sqlite_%' and name != '__drizzle_migrations'")
  ).rows.map((r) => String(r.name));
  const parents = new Map<string, string[]>();
  for (const name of names) {
    const fks = await db.execute(`pragma foreign_key_list("${name}")`);
    parents.set(name, fks.rows.map((r) => String(r.table)).filter((t) => t !== name));
  }
  const ordered: string[] = [];
  const visit = (name: string) => {
    if (ordered.includes(name)) return;
    for (const p of parents.get(name) ?? []) visit(p);
    ordered.push(name);
  };
  names.sort().forEach(visit);
  return ordered;
}

async function columnsOf(db: Client, table: string) {
  return (await db.execute(`pragma table_info("${table}")`)).rows.map((r) => String(r.name));
}

export async function exportBackup(db: Client): Promise<Backup> {
  const tables: Backup["tables"] = {};
  for (const t of await tablesInOrder(db)) {
    const { columns, rows } = await db.execute(`select * from "${t}"`);
    tables[t] = rows.map((row) => Object.fromEntries(columns.map((c) => [c, row[c] as unknown])));
  }
  return { app: "os-organizer", version: 1, exportedAt: new Date().toISOString(), tables };
}

export function parseBackup(text: string): Backup {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("That file is not valid JSON.");
  }
  const b = data as Partial<Backup> | null;
  if (!b || b.app !== "os-organizer" || typeof b.tables !== "object" || b.tables === null) throw new Error("That file is not an OS Organizer backup.");
  if (b.version !== 1) throw new Error(`This backup is version ${String(b.version)}, but this app reads version 1.`);
  return b as Backup;
}

/**
 * Restore a backup into an already-migrated database, in one transaction.
 * Table and column names come from the file, so each is checked against the
 * real schema before it is ever placed in a statement.
 */
export async function importBackup(db: Client, backup: Backup, opts: { replace?: boolean } = {}) {
  const known = await tablesInOrder(db);
  const unknown = Object.keys(backup.tables).filter((t) => !known.includes(t));
  if (unknown.length) throw new Error(`The backup has tables this database doesn't: ${unknown.join(", ")}. Update the app and run pnpm db:migrate first.`);

  let existing = 0;
  for (const t of known) existing += Number((await db.execute(`select count(*) as n from "${t}"`)).rows[0].n);
  if (existing > 0 && !opts.replace) throw new Error(`This database already has ${existing} rows. Re-run with --replace to wipe them and restore the backup.`);

  const statements: InStatement[] = [];
  if (opts.replace) for (const t of [...known].reverse()) statements.push(`delete from "${t}"`);

  const counts: Record<string, number> = {};
  for (const t of known) {
    const rows = (backup.tables[t] ?? []) as Row[];
    counts[t] = rows.length;
    if (!rows.length) continue;
    const valid = new Set(await columnsOf(db, t));
    for (const row of rows) {
      const cols = Object.keys(row);
      const bad = cols.filter((c) => !valid.has(c));
      if (bad.length) throw new Error(`Table ${t} has unknown columns: ${bad.join(", ")}.`);
      statements.push({
        sql: `insert into "${t}" (${cols.map((c) => `"${c}"`).join(", ")}) values (${cols.map(() => "?").join(", ")})`,
        args: cols.map((c) => row[c] as never),
      });
    }
  }

  await db.batch(statements, "write");
  return counts;
}
