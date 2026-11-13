import type { Loop, Repo } from "@/db/schema";

const API = process.env.GITHUB_API_URL ?? "https://api.github.com";

export type OpenIssue = {
  number: number;
  title: string;
  url: string;
  createdAt: string;
  comments: number;
  labels: string[];
  /** Already one of your loops in this repo. */
  tracked: boolean;
};

export type RepoIssues = { repoId: number; issues: OpenIssue[]; error?: string };

type SearchItem = {
  number: number;
  title: string;
  html_url: string;
  created_at: string;
  comments: number;
  labels: ({ name?: string } | string)[];
  pull_request?: unknown;
};

/**
 * Unassigned issues with no linked PR that a newcomer could take: labelled
 * "good first issue" or "help wanted". The search runs as you, so it only sees
 * what you can see.
 */
export const issueQuery = (owner: string, name: string) =>
  `repo:${owner}/${name} is:issue is:open no:assignee -linked:pr label:"good first issue","help wanted"`;

type Fetcher = (url: string, init: RequestInit) => Promise<Response>;

export async function findIssues(
  repos: Pick<Repo, "id" | "owner" | "name">[],
  loops: Pick<Loop, "repoId" | "issueNumber">[],
  opts: { token?: string; fetcher?: Fetcher; limit?: number } = {},
): Promise<RepoIssues[]> {
  const token = opts.token ?? process.env.GITHUB_TOKEN;
  const fetcher: Fetcher = opts.fetcher ?? ((url, init) => fetch(url, { ...init, next: { revalidate: 900 } } as RequestInit));
  const limit = opts.limit ?? 12;

  return Promise.all(
    repos.map(async (repo): Promise<RepoIssues> => {
      const url = `${API}/search/issues?${new URLSearchParams({ q: issueQuery(repo.owner, repo.name), sort: "created", order: "desc", per_page: String(limit) })}`;
      try {
        const res = await fetcher(url, { headers: { accept: "application/vnd.github+json", ...(token ? { authorization: `Bearer ${token}` } : {}) } });
        if (res.status === 403 || res.status === 429) return { repoId: repo.id, issues: [], error: "GitHub's search rate limit was reached. Try again in a minute." };
        if (res.status === 422 || res.status === 404) return { repoId: repo.id, issues: [], error: `GitHub couldn't search ${repo.owner}/${repo.name}. Check the repo name.` };
        if (!res.ok) return { repoId: repo.id, issues: [], error: `GitHub returned ${res.status}.` };

        const body = (await res.json()) as { items?: SearchItem[] };
        const mine = new Set(loops.filter((l) => l.repoId === repo.id && l.issueNumber).map((l) => l.issueNumber));
        const issues = (body.items ?? [])
          .filter((i) => !i.pull_request)
          .map<OpenIssue>((i) => ({
            number: i.number,
            title: i.title,
            url: i.html_url,
            createdAt: i.created_at,
            comments: i.comments,
            labels: i.labels.map((l) => (typeof l === "string" ? l : l.name ?? "")).filter(Boolean),
            tracked: mine.has(i.number),
          }));
        return { repoId: repo.id, issues };
      } catch (err) {
        return { repoId: repo.id, issues: [], error: (err as Error).message };
      }
    }),
  );
}
