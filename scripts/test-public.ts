/**
 * The org and program pages are public, so they must never show your data, and
 * everything else must stay behind the login. This starts the built app with a
 * password and demo data, then checks both sides.
 *
 * Needs a build first:  pnpm build && pnpm test:public
 */
import assert from "node:assert/strict";
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createClient } from "@libsql/client";
import directory from "../src/data/directory/directory.json";

const dir = mkdtempSync(path.join(tmpdir(), "oso-public-"));
const DB = `file:${path.join(dir, "public.db")}`;
const SECRET = "ingest-secret-for-test";
const base = (extra: Record<string, string> = {}) => ({
  ...process.env, DATABASE_URL: DB, DATABASE_AUTH_TOKEN: "", APP_PASSWORD: "pw-for-test", SESSION_SECRET: "session-secret-for-test", INGEST_SECRET: SECRET, GITHUB_TOKEN: "", ...extra,
});

const tsx = (script: string) => execFileSync("pnpm", ["exec", "tsx", script], { env: base(), stdio: "pipe" });

async function start(port: number, extra: Record<string, string> = {}): Promise<ChildProcess> {
  const child = spawn("pnpm", ["exec", "next", "start", "-p", String(port)], { env: base(extra), stdio: "pipe" });
  let log = "";
  child.stdout.on("data", (d) => (log += d));
  child.stderr.on("data", (d) => (log += d));
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(`http://localhost:${port}/login`)).status === 200) return child;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  child.kill();
  throw new Error(`Server did not start:\n${log}`);
}

const get = (port: number, p: string, init: RequestInit = {}) => fetch(`http://localhost:${port}${p}`, { redirect: "manual", ...init });
let failures = 0;
const check = async (name: string, fn: () => Promise<void>) => {
  try {
    await fn();
    console.log(`✓ ${name}`);
  } catch (e) {
    failures++;
    console.error(`✗ ${name}\n  ${(e as Error).message}`);
  }
};

async function main() {
  tsx("scripts/migrate.ts");
  tsx("scripts/seed.ts");

  // Everything in the owner's database that must never reach a stranger.
  const db = createClient({ url: DB });
  const rows = async (sql: string) => (await db.execute(sql)).rows.map((r) => String(Object.values(r)[0]));
  const secrets = [
    ...(await rows("select name from orgs")),
    ...(await rows("select owner || '/' || name from repos")),
    ...(await rows("select title from loops")),
    ...(await rows("select title from inbox")),
  ];
  db.close();
  assert.ok(secrets.length > 10, "seed produced private data to look for");

  const orgId = (directory as { orgs: { id: string }[] }).orgs[0].id;
  const PUBLIC = ["/orgs", `/orgs/${orgId}`, "/programs/gsoc", "/programs/lfx"];
  const PRIVATE = ["/", "/lines", "/issues", "/inbox", "/portfolio", "/settings", "/programs", "/repos/meridian-gfx-engine", "/orgs-not-public"];

  const port = 3987;
  const server = await start(port);
  try {
    for (const p of PUBLIC) {
      await check(`public ${p} opens without a login`, async () => {
        const res = await get(port, p);
        assert.equal(res.status, 200);
        const html = await res.text();
        for (const s of secrets) assert.ok(!html.includes(s), `leaked "${s}"`);
        assert.ok(!/href="\/(lines|inbox|settings|portfolio)/.test(html), "shows app navigation");
        assert.ok(!html.includes("Clear demo data"));
      });
    }

    for (const p of PRIVATE) {
      await check(`private ${p} redirects to login`, async () => {
        const res = await get(port, p);
        assert.ok([307, 308].includes(res.status) || res.status === 404, `status ${res.status}`);
        if (res.status !== 404) assert.match(res.headers.get("location") ?? "", /\/login/);
      });
    }

    await check("a POST to a public page is refused", async () => {
      assert.equal((await get(port, "/orgs", { method: "POST" })).status, 401);
    });

    await check("unknown program and org are 404 for visitors", async () => {
      assert.equal((await get(port, "/programs/nope")).status, 404);
      assert.equal((await get(port, "/orgs/nope")).status, 404);
    });

    for (const p of ["/api/export", "/api/today", "/api/sync"]) {
      await check(`${p} needs the secret`, async () => {
        assert.equal((await get(port, p)).status, 401);
        assert.equal((await get(port, `${p}?key=wrong`)).status, 401);
      });
    }

    await check("export works with the secret and is a backup", async () => {
      const res = await get(port, "/api/export", { headers: { "x-ingest-secret": SECRET } });
      assert.equal(res.status, 200);
      assert.equal(res.headers.get("cache-control"), "no-store");
      assert.equal(((await res.json()) as { app: string }).app, "os-organizer");
    });
  } finally {
    server.kill();
  }

  const off = await start(3988, { PUBLIC_DIRECTORY: "off" });
  try {
    await check("PUBLIC_DIRECTORY=off puts the directory behind the login", async () => {
      for (const p of ["/orgs", "/programs/gsoc"]) {
        const res = await get(3988, p);
        assert.ok([307, 308].includes(res.status), `${p} status ${res.status}`);
        assert.match(res.headers.get("location") ?? "", /\/login/);
      }
    });
  } finally {
    off.kill();
  }
}

main()
  .catch((e) => {
    console.error(e);
    failures++;
  })
  .finally(() => {
    rmSync(dir, { recursive: true, force: true });
    console.log(failures ? `\n${failures} check(s) failed` : "\nPublic boundary holds.");
    process.exit(failures ? 1 : 0);
  });
