import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";
import { createClient } from "@libsql/client";
import { exportBackup } from "../src/lib/backup";

const dir = mkdtempSync(path.join(tmpdir(), "oso-backup-"));
after(() => rmSync(dir, { recursive: true, force: true }));

const dbUrl = (name: string) => `file:${path.join(dir, name)}`;
const script = (name: string, env: string, ...args: string[]) =>
  execFileSync("pnpm", ["exec", "tsx", `scripts/${name}.ts`, ...args], { env: { ...process.env, DATABASE_URL: env, DATABASE_AUTH_TOKEN: "" }, encoding: "utf8", stdio: "pipe" });
const fails = (name: string, env: string, ...args: string[]) => {
  try {
    script(name, env, ...args);
  } catch (e) {
    return String((e as { stderr?: string }).stderr ?? e);
  }
  assert.fail("expected the command to fail");
};
const counts = async (url: string) => {
  const db = createClient({ url });
  const b = await exportBackup(db);
  db.close();
  return Object.fromEntries(Object.entries(b.tables).map(([t, rows]) => [t, rows.length]));
};

describe("backup", () => {
  const source = dbUrl("source.db");
  const file = path.join(dir, "backup.json");

  it("exports a seeded database and restores it into a fresh one", async () => {
    script("migrate", source);
    script("seed", source);
    script("export-data", source, file);

    const target = dbUrl("target.db");
    script("import-data", target, file);

    const before = await counts(source);
    const after = await counts(target);
    assert.deepEqual(after, before);
    assert.ok(after.repos >= 5 && after.loops >= 5 && after.events > 20, "seed data made it across");
  });

  it("writes JSON with no secrets in it", () => {
    const text = readFileSync(file, "utf8");
    assert.equal(JSON.parse(text).app, "os-organizer");
    assert.doesNotMatch(text, /ghp_|github_pat_|APP_PASSWORD|SESSION_SECRET/);
  });

  it("refuses to restore over existing data unless told to", async () => {
    const target = dbUrl("target.db");
    assert.match(fails("import-data", target, file), /already has \d+ rows/);
    script("import-data", target, file, "--replace");
    assert.deepEqual(await counts(target), await counts(source));
  });

  it("rejects files that are not backups, and unknown columns", () => {
    const junk = path.join(dir, "junk.json");
    writeFileSync(junk, "not json");
    assert.match(fails("import-data", dbUrl("a.db"), junk), /not valid JSON/);

    writeFileSync(junk, JSON.stringify({ hello: "world" }));
    assert.match(fails("import-data", dbUrl("b.db"), junk), /not an OS Organizer backup/);

    const evil = JSON.parse(readFileSync(file, "utf8"));
    evil.tables.programs[0] = { id: "x", name: "x", 'name") values (1); drop table repos; --': "x" };
    writeFileSync(junk, JSON.stringify(evil));
    assert.match(fails("import-data", dbUrl("c.db"), junk), /unknown columns/);
  });
});
