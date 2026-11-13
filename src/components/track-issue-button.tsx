"use client";

import { Plus } from "lucide-react";
import { startLoop } from "@/app/actions";
import { useAction } from "./use-action";

/** Starts a loop for an issue you found, at the repo's first station with the issue attached. */
export function TrackIssueButton({ repoId, title, url }: { repoId: number; title: string; url: string }) {
  const { run, pending } = useAction();
  return (
    <button disabled={pending} onClick={() => run(() => startLoop({ repoId, title, link: url, atStart: true }))} className="btn btn-quiet shrink-0">
      <Plus className="size-4" strokeWidth={2.5} /> Track
    </button>
  );
}
