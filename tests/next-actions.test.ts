import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Contact, Event, Loop, Repo } from "../src/db/schema";
import { computeActions } from "../src/lib/next-actions";
import { DEFAULT_TEMPLATES, fillTemplate } from "../src/lib/templates";

const NOW = Date.parse("2027-03-10T12:00:00Z");
const ago = (days: number) => new Date(NOW - days * 86_400_000).toISOString();

const repo = (over: Partial<Repo> = {}): Repo => ({
  id: 1, orgId: 1, programId: "gsoc", owner: "acme", name: "widgets", slug: "acme-widgets", code: "AW", colorIndex: 0,
  workflow: "ask-first", staleDays: 5, claimDays: 7, discordChannelUrl: null, rules: null, setupNotes: null,
  medianReviewHours: null, lastSyncedAt: null, archived: false, createdAt: ago(60), ...over,
});

const loop = (over: Partial<Loop> = {}): Loop => ({
  id: 10, repoId: 1, title: "Fix tokenizer crash", stage: "pr", status: "active", askUrl: null, askedAt: null,
  approvedBy: null, approvalUrl: null, approvedAt: null, issueNumber: null, issueAt: null, prNumber: 12, prAt: ago(1),
  reviewState: "waiting", ciState: "success", hasConflict: false, lastMaintainerAt: null, checked: null, collisionUrl: null,
  mergedAt: null, createdAt: ago(10), updatedAt: ago(1), ...over,
});

const recentEvent = (): Event => ({ id: 1, repoId: 1, loopId: null, kind: "note", title: "x", url: null, actor: null, source: "manual", externalId: null, occurredAt: ago(1) });

const run = (loops: Loop[], opts: { repos?: Repo[]; contacts?: Contact[]; templates?: Parameters<typeof computeActions>[6] } = {}) =>
  computeActions(opts.repos ?? [repo()], loops, [recentEvent()], [], NOW, opts.contacts ?? [], opts.templates);

const ids = (r: ReturnType<typeof run>) => r.actions.map((a) => a.id);

describe("pull requests", () => {
  it("asks you to respond when changes are requested", () => {
    const { actions } = run([loop({ reviewState: "changes_requested", lastMaintainerAt: ago(1) })]);
    assert.equal(actions[0].id, "review-10");
    assert.equal(actions[0].tone, "urgent");
  });

  it("flags failing checks, then conflicts, in that order of precedence", () => {
    assert.deepEqual(ids(run([loop({ ciState: "failure", hasConflict: true })])), ["ci-10"]);
    assert.deepEqual(ids(run([loop({ hasConflict: true })])), ["conflict-10"]);
  });

  it("keeps a fresh PR in the waiting list", () => {
    const r = run([loop({ prAt: ago(2) })]);
    assert.deepEqual(ids(r), []);
    assert.equal(r.waiting.length, 1);
  });

  it("suggests a ping once the repo's usual wait has passed", () => {
    const r = run([loop({ prAt: ago(6) })]);
    assert.equal(r.actions[0].id, "ping-pr-10");
    assert.match(r.actions[0].draft!, /#12/);
  });

  it("waits longer for slow repos (twice their median review time)", () => {
    const slow = repo({ medianReviewHours: 120 }); // 5 days median -> 10 day limit
    assert.deepEqual(ids(run([loop({ prAt: ago(8) })], { repos: [slow] })), []);
    assert.deepEqual(ids(run([loop({ prAt: ago(11) })], { repos: [slow] })), ["ping-pr-10"]);
  });

  it("measures the wait from the last maintainer reply when there is one", () => {
    assert.deepEqual(ids(run([loop({ prAt: ago(20), lastMaintainerAt: ago(1) })])), []);
  });
});

describe("asks and claims", () => {
  const ask = (days: number) => loop({ stage: "ask", prNumber: null, prAt: null, askedAt: ago(days), askUrl: "https://discord.com/channels/1/2/3" });

  it("waits two days before nudging an ask", () => {
    assert.equal(run([ask(1)]).waiting.length, 1);
    assert.equal(run([ask(3)]).actions[0].id, "ping-ask-10");
  });

  it("turns an approved claim urgent when two days are left", () => {
    const approved = (days: number) => loop({ stage: "approved", prNumber: null, prAt: null, approvedAt: ago(days) });
    assert.equal(run([approved(2)]).actions[0].tone, "soon");
    assert.equal(run([approved(5)]).actions[0].tone, "urgent");
    assert.match(run([approved(9)]).actions[0].detail, /past the usual window/);
  });

  it("flags a competing PR on the issue", () => {
    const r = run([loop({ collisionUrl: "https://github.com/acme/widgets/pull/99" })]);
    assert.ok(ids(r).includes("collision-10"));
  });

  it("ignores loops that are done or dropped", () => {
    assert.deepEqual(ids(run([loop({ status: "dropped", reviewState: "changes_requested" })])), ["cold-1"]);
  });
});

describe("quiet repos and people", () => {
  it("nudges a repo with nothing in motion, and skips archived ones", () => {
    assert.deepEqual(ids(run([])), ["cold-1"]);
    assert.deepEqual(ids(run([], { repos: [repo({ archived: true })] })), []);
  });

  it("surfaces a contact whose follow-up date has arrived", () => {
    const c = (followUpAt: string | null): Contact => ({ id: 5, orgId: 1, name: "Lena", handle: null, role: null, timezone: null, notes: null, lastContactAt: null, followUpAt, followUpNote: "Ask about the GSoC idea" });
    const due = run([loop()], { contacts: [c("2027-03-10")] });
    assert.ok(ids(due).includes("follow-5"));
    assert.equal(due.actions.find((a) => a.id === "follow-5")!.detail, "Ask about the GSoC idea");
    assert.ok(!ids(run([loop()], { contacts: [c("2027-03-11")] })).includes("follow-5"));
  });

  it("lists urgent items before soon ones", () => {
    const r = run([loop({ id: 1, prAt: ago(9) }), loop({ id: 2, prNumber: 13, ciState: "failure" })]);
    assert.deepEqual(r.actions.map((a) => a.tone), ["urgent", "soon"]);
  });
});

describe("message templates", () => {
  it("fills placeholders and leaves unknown ones alone", () => {
    assert.equal(fillTemplate("PR #{pr}: {title} {other}", { pr: 7, title: "Fix" }), "PR #7: Fix {other}");
  });

  it("uses your edited message for drafts", () => {
    const r = run([loop({ prAt: ago(6) })], { templates: { pr: "Ping on #{pr} please" } });
    assert.equal(r.actions[0].draft, "Ping on #12 please");
  });

  it("falls back to the default message", () => {
    const r = run([loop({ prAt: ago(6) })]);
    assert.equal(r.actions[0].draft, fillTemplate(DEFAULT_TEMPLATES.pr, { pr: 12, title: "Fix tokenizer crash" }));
  });
});
