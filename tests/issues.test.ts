import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { findIssues, issueQuery } from "../src/lib/issues";

const repo = { id: 1, owner: "acme", name: "widgets" };
const reply = (status: number, body: unknown = {}) => async () => new Response(JSON.stringify(body), { status });

const item = (number: number, extra: Record<string, unknown> = {}) => ({
  number, title: `Issue ${number}`, html_url: `https://github.com/acme/widgets/issues/${number}`, created_at: "2027-03-01T00:00:00Z", comments: 0, labels: [{ name: "good first issue" }], ...extra,
});

describe("issue search", () => {
  it("asks for unassigned, unlinked issues in the repo", () => {
    const q = issueQuery("acme", "widgets");
    for (const part of ["repo:acme/widgets", "is:issue", "is:open", "no:assignee", "-linked:pr", '"good first issue"', '"help wanted"']) assert.ok(q.includes(part), part);
  });

  it("sends your token and the repo query", async () => {
    let seen: { url: string; auth?: string } | undefined;
    await findIssues([repo], [], {
      token: "t0k",
      fetcher: async (url, init) => {
        seen = { url, auth: (init.headers as Record<string, string>).authorization };
        return new Response(JSON.stringify({ items: [] }));
      },
    });
    assert.equal(seen?.auth, "Bearer t0k");
    assert.match(decodeURIComponent(seen!.url), /repo:acme\/widgets/);
  });

  it("maps results, drops pull requests and marks issues you already track", async () => {
    const [r] = await findIssues([repo], [{ repoId: 1, issueNumber: 2 }, { repoId: 9, issueNumber: 3 }], {
      fetcher: reply(200, { items: [item(1, { comments: 4 }), item(2), item(3, { pull_request: {} }), item(4, { labels: ["help wanted"] })] }),
    });
    assert.deepEqual(r.issues.map((i) => i.number), [1, 2, 4]);
    assert.equal(r.issues[0].comments, 4);
    assert.deepEqual(r.issues.map((i) => i.tracked), [false, true, false]);
    assert.deepEqual(r.issues[2].labels, ["help wanted"]);
  });

  it("explains rate limits and bad repos instead of throwing", async () => {
    assert.match((await findIssues([repo], [], { fetcher: reply(403) }))[0].error!, /rate limit/);
    assert.match((await findIssues([repo], [], { fetcher: reply(422) }))[0].error!, /Check the repo name/);
    assert.match((await findIssues([repo], [], { fetcher: reply(500) }))[0].error!, /500/);
    const down = await findIssues([repo], [], { fetcher: async () => { throw new Error("offline"); } });
    assert.equal(down[0].error, "offline");
  });

  it("keeps one repo's failure from hiding the others", async () => {
    const out = await findIssues([repo, { id: 2, owner: "acme", name: "gone" }], [], {
      fetcher: async (url) => (url.includes("gone") ? new Response("", { status: 404 }) : new Response(JSON.stringify({ items: [item(1)] }))),
    });
    assert.equal(out[0].issues.length, 1);
    assert.ok(out[1].error);
  });
});
