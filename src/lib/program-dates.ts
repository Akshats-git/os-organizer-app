import file from "@/data/program-dates.json";

export type ProgramDateEvent = {
  programId: string;
  title: string;
  date: string; // YYYY-MM-DD
  kind: "open" | "deadline" | "announce" | "coding" | "result";
  estimated: boolean;
};

export type ProgramSeed = { id: string; name: string; url: string | null; summary: string };

/** Committed program dates, shared by every install. Your database may hold edits on top of these. */
export const PROGRAM_SEEDS = file.programs as ProgramSeed[];
export const PROGRAM_DATE_EVENTS = file.events as ProgramDateEvent[];

export const programSeed = (id: string) => PROGRAM_SEEDS.find((p) => p.id === id) ?? null;
export const programDateEvents = (id: string) => PROGRAM_DATE_EVENTS.filter((e) => e.programId === id).sort((a, b) => a.date.localeCompare(b.date));

/** A program as a signed-out visitor sees it: committed dates only, none of the owner's lines. */
export function getPublicProgram(id: string) {
  const seed = programSeed(id);
  if (!seed) return null;
  return {
    ...seed,
    events: programDateEvents(id).map((e, i) => ({ id: i, ...e })),
    repos: [] as { id: number; slug: string; code: string; colorIndex: number; name: string }[],
  };
}
