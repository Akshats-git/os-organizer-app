import { notFound } from "next/navigation";
import { connection } from "next/server";
import { AppFrame } from "@/components/shell/app-frame";
import { PublicShell } from "@/components/shell/public-shell";
import { isSignedIn } from "@/lib/require-auth";
import { publicDirectoryEnabled } from "@/lib/site";

/**
 * The org and program pages hold no private data, so they open to anyone.
 * The owner still gets the full app shell; everyone else gets a bare one
 * with no rail, because the rail lists the owner's repos.
 */
export default async function DirectoryLayout({ children }: LayoutProps<"/">) {
  await connection();
  if (await isSignedIn()) return <AppFrame>{children}</AppFrame>;
  if (!publicDirectoryEnabled()) notFound();
  return <PublicShell>{children}</PublicShell>;
}
