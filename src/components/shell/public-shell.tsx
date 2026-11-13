import Link from "next/link";
import type { ReactNode } from "react";
import { BrandMark, GitHubMark } from "@/components/icons";
import { REPO_URL } from "@/lib/site";
import { ThemeToggle } from "./theme-toggle";

const PROGRAMS = [
  { href: "/programs/gsoc", label: "GSoC" },
  { href: "/programs/lfx", label: "LFX" },
  { href: "/programs/sob", label: "Summer of Bitcoin" },
  { href: "/programs/outreachy", label: "Outreachy" },
];

/** What visitors who aren't signed in see around the public org and program pages. */
export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-md focus:bg-ink focus:px-3 focus:py-2 focus:text-page">
        Skip to content
      </a>
      <header className="border-b border-rule bg-panel">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6 lg:px-8">
          <Link href="/orgs" className="flex items-center gap-2.5">
            <BrandMark className="size-7" />
            <span className="type-display text-[1.375rem]">OS Organizer</span>
          </Link>
          <nav aria-label="Programs" className="order-3 flex w-full flex-wrap gap-x-5 gap-y-1 text-sm sm:order-none sm:w-auto sm:flex-1">
            <Link href="/orgs" className="link no-underline">All orgs</Link>
            {PROGRAMS.map((p) => (
              <Link key={p.href} href={p.href} className="link text-ink-2 no-underline hover:text-ink">{p.label}</Link>
            ))}
          </nav>
          <a href={REPO_URL} target="_blank" rel="noreferrer" className="btn btn-quiet ml-auto sm:ml-0">
            <GitHubMark className="size-4" /> Source
          </a>
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {children}
      </main>

      <footer className="border-t border-rule">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-5 text-sm text-ink-2 sm:px-6 lg:px-8">
          <p className="min-w-0 flex-1">
            Part of OS Organizer, a free tracker for open source program prep. Run your own copy from{" "}
            <a href={REPO_URL} target="_blank" rel="noreferrer" className="link">GitHub</a>.
          </p>
          <div className="w-full max-w-[220px] sm:w-auto"><ThemeToggle /></div>
        </div>
      </footer>
    </div>
  );
}
