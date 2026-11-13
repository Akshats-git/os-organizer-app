import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, verifySession } from "./session";

/**
 * Checked again inside layouts and server actions, because the proxy can be
 * skipped by a matcher change and server actions are plain POSTs.
 */
export async function requireAuth() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!(await verifySession(token))) redirect("/login");
}

/** Whether this visitor has signed in, for pages that are public but show more to the owner. */
export async function isSignedIn() {
  return verifySession((await cookies()).get(SESSION_COOKIE)?.value);
}
