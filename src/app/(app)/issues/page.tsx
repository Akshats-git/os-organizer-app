import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { LineBullet } from "@/components/line-bullet";
import { TrackIssueButton } from "@/components/track-issue-button";
import { getIssueFeed } from "@/lib/data";
import { age } from "@/lib/time";

export const metadata: Metadata = { title: "Issues" };

export default async function IssuesPage() {
  await connection();
  const feed = await getIssueFeed();
  const total = feed.sections.reduce((n, s) => n + s.issues.length, 0);

  return (
    <>
      <header className="mb-8 lg:mb-10">
        <h1 className="type-display text-[2.5rem] leading-none sm:text-[3rem]">Issues</h1>
        <p className="mt-2 max-w-[62ch] text-ink-2">
          Open issues across your lines that nobody has claimed: no assignee and no linked PR, labelled “good first issue” or “help wanted”.
          {total > 0 && ` ${total} found.`} Read the thread before you comment, because someone may have claimed it in a reply.
        </p>
      </header>

      {!feed.hasToken && (
        <p className="mb-6 rounded-[var(--radius-control)] bg-soon-bg px-4 py-3 text-sm text-soon">
          Add a <code className="rounded bg-panel-2 px-1">GITHUB_TOKEN</code> in Settings to avoid GitHub&apos;s low limit for anonymous searches.
        </p>
      )}

      {feed.sections.length === 0 ? (
        <div className="panel px-6 py-10 text-center">
          <p className="type-display text-2xl">{feed.demoOnly ? "Demo repos aren’t on GitHub" : "No lines yet"}</p>
          <p className="mx-auto mt-2 max-w-[48ch] text-ink-2">
            {feed.demoOnly ? "Clear the demo data and add a real repo, and its open issues appear here." : "Add a repo and its open issues appear here."}
          </p>
          <Link href="/lines?add=1" className="btn btn-primary mt-4">Add a repo</Link>
        </div>
      ) : (
        <div className="space-y-10">
          {feed.sections.map(({ repo, org, issues, error }) => (
            <section key={repo.id} id={repo.slug} aria-labelledby={`h-${repo.slug}`} className="scroll-mt-6">
              <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                <LineBullet code={repo.code} colorIndex={repo.colorIndex} size="md" />
                <h2 id={`h-${repo.slug}`} className="type-display text-xl">
                  <Link href={`/repos/${repo.slug}`} className="hover:underline hover:decoration-rule-strong hover:underline-offset-4">{repo.owner}/{repo.name}</Link>
                </h2>
                <span className="text-sm text-ink-3">{org.name}</span>
                <a
                  href={`https://github.com/${repo.owner}/${repo.name}/issues`}
                  target="_blank"
                  rel="noreferrer"
                  className="link ml-auto inline-flex items-center gap-1 text-xs text-ink-2"
                >
                  All issues <ExternalLink className="size-3" />
                </a>
              </div>

              {error ? (
                <p className="rounded-[var(--radius-control)] bg-soon-bg px-4 py-3 text-sm text-soon">{error}</p>
              ) : issues.length === 0 ? (
                <p className="panel px-4 py-4 text-sm text-ink-2">Nothing unclaimed right now. Check back after the next batch of issues, or ask a maintainer what needs doing.</p>
              ) : (
                <ul className="panel divide-y divide-rule">
                  {issues.map((i) => (
                    <li key={i.number} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center">
                      <div className="min-w-0 flex-1">
                        <a href={i.url} target="_blank" rel="noreferrer" className="font-semibold hover:underline hover:decoration-rule-strong hover:underline-offset-4">
                          {i.title}
                        </a>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-3">
                          <span className="numerals">#{i.number}</span>
                          <span>opened {age(i.createdAt)} ago</span>
                          <span>{i.comments === 0 ? "no comments" : `${i.comments} comment${i.comments === 1 ? "" : "s"}`}</span>
                          {i.labels.slice(0, 3).map((l) => (
                            <span key={l} className="chip border border-rule text-ink-2">{l}</span>
                          ))}
                        </p>
                      </div>
                      {i.tracked ? (
                        <span className="chip bg-ok-bg text-ok">Tracking</span>
                      ) : (
                        <TrackIssueButton repoId={repo.id} title={i.title} url={i.url} />
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}
    </>
  );
}
