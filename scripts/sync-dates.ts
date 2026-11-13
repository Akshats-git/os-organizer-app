import "dotenv/config";
import { and, eq } from "drizzle-orm";
import { db, schema } from "../src/db";
import { PROGRAM_DATE_EVENTS, PROGRAM_SEEDS } from "../src/lib/program-dates";

const { programs, programEvents } = schema;

/**
 * Merge src/data/program-dates.json into your database.
 *  - Adds programs and dates you don't have yet.
 *  - Moves a date only while you still have it marked "estimated".
 *    A date you confirmed or typed yourself is never touched.
 */
async function main() {
  const dry = process.argv.includes("--dry-run");
  let added = 0;
  let moved = 0;

  for (const p of PROGRAM_SEEDS) {
    const have = await db.query.programs.findFirst({ where: eq(programs.id, p.id) });
    if (!have) {
      if (!dry) await db.insert(programs).values(p);
      console.log(`+ program ${p.id}`);
    } else if (!have.summary || !have.url) {
      if (!dry) await db.update(programs).set({ url: have.url ?? p.url, summary: have.summary ?? p.summary }).where(eq(programs.id, p.id));
    }
  }

  for (const e of PROGRAM_DATE_EVENTS) {
    const have = await db.query.programEvents.findFirst({
      where: and(eq(programEvents.programId, e.programId), eq(programEvents.title, e.title)),
    });
    if (!have) {
      if (!dry) await db.insert(programEvents).values(e);
      console.log(`+ ${e.programId}: ${e.title} on ${e.date}`);
      added++;
    } else if (have.estimated && (have.date !== e.date || have.kind !== e.kind || have.estimated !== e.estimated)) {
      if (!dry) await db.update(programEvents).set({ date: e.date, kind: e.kind, estimated: e.estimated }).where(eq(programEvents.id, have.id));
      console.log(`~ ${e.programId}: ${e.title} ${have.date} -> ${e.date}${e.estimated ? "" : " (confirmed)"}`);
      moved++;
    }
  }

  console.log(`${dry ? "Would add" : "Added"} ${added} date${added === 1 ? "" : "s"}, ${dry ? "would move" : "moved"} ${moved}.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
