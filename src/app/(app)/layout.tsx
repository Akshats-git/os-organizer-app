import { connection } from "next/server";
import { AppFrame } from "@/components/shell/app-frame";
import { requireAuth } from "@/lib/require-auth";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  await connection();
  await requireAuth();
  return <AppFrame>{children}</AppFrame>;
}
