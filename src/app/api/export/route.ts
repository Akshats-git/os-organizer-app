import { client } from "@/db";
import { authorized } from "@/lib/auth";
import { exportBackup } from "@/lib/backup";
import { isSignedIn } from "@/lib/require-auth";

/** Everything you have, as one JSON file. For you (signed in) or a script holding INGEST_SECRET. */
export async function GET(req: Request) {
  if (!(await isSignedIn()) && !authorized(req)) {
    return Response.json({ error: "Sign in, or send INGEST_SECRET in the x-ingest-secret header." }, { status: 401 });
  }
  const backup = await exportBackup(client);
  return new Response(JSON.stringify(backup, null, 2), {
    headers: {
      "content-type": "application/json",
      "content-disposition": `attachment; filename="os-organizer-backup-${backup.exportedAt.slice(0, 10)}.json"`,
      "cache-control": "no-store",
    },
  });
}
