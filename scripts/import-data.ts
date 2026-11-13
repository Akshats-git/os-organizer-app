/**
 * Restores a backup made by `pnpm db:export` (or the Settings download).
 *
 *   pnpm db:import data/backup-2027-03-01.json
 *   pnpm db:import backup.json --replace      # wipe what's there first
 *
 * Runs migrations first, and refuses to touch a database that already has rows
 * unless you pass --replace.
 */
import "dotenv/config";
import { mkdirSync, readFileSync } from "node:fs";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { importBackup, parseBackup } from "../src/lib/backup";

const file = process.argv.slice(2).find((a) => !a.startsWith("--"));
if (!file) {
  console.error("Usage: pnpm db:import <backup.json> [--replace]");
  process.exit(1);
}

const url = process.env.DATABASE_URL ?? "file:./data/os-organizer.db";
if (url.startsWith("file:")) mkdirSync("data", { recursive: true });
const db = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN });

async function main() {
  const backup = parseBackup(readFileSync(file!, "utf8"));
  await migrate(drizzle(db), { migrationsFolder: "./drizzle" });
  const counts = await importBackup(db, backup, { replace: process.argv.includes("--replace") });
  for (const [t, n] of Object.entries(counts)) console.log(`  ${t.padEnd(16)} ${n}`);
  console.log(`Restored from ${file}.`);
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => db.close());
