import type { ReactNode } from "react";
import { getNetwork } from "@/lib/data";
import { AppShell } from "./app-shell";

/** The signed-in shell: rail, palette and mobile tabs, fed with the owner's lines. */
export async function AppFrame({ children }: { children: ReactNode }) {
  const { groups, inboxCount } = await getNetwork();
  // The rail and the palette list repos under the program each one is aimed at.
  const lineGroups = groups.map((g) => ({
    key: g.key,
    label: g.label,
    repos: g.items.map((l) => ({ id: l.repo.id, slug: l.repo.slug, code: l.repo.code, colorIndex: l.repo.colorIndex, name: l.repo.name, owner: l.repo.owner })),
  }));

  return (
    <AppShell groups={lineGroups} inboxCount={inboxCount}>
      {children}
    </AppShell>
  );
}
