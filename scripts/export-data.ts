/**
 * Writes all your data to a JSON file.
 *
 *   pnpm db:export                 # data/backup-YYYY-MM-DD.json
 *   pnpm db:export my-backup.json
 */
import "dotenv/config";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";
import { exportBackup } from "../src/lib/backup";

const url = process.env.DATABASE_URL ?? "file:./data/os-organizer.db";
const out = process.argv[2] ?? `data/backup-${new Date().toISOString().slice(0, 10)}.json`;

const db = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN });
exportBackup(db)
  .then((backup) => {
    mkdirSync(path.dirname(out), { recursive: true });
    writeFileSync(out, JSON.stringify(backup, null, 2));
    const rows = Object.values(backup.tables).reduce((n, t) => n + t.length, 0);
    console.log(`Wrote ${rows} rows from ${Object.keys(backup.tables).length} tables to ${out}`);
  })
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => db.close());
