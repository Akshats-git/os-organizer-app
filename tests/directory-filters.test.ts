import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MAX_TECH_FILTERS, techList, toggleTech } from "../src/lib/directory-shared";

describe("tech filters", () => {
  it("reads a comma separated list, ignoring blanks and repeats", () => {
    assert.deepEqual(techList("python, go,,python"), ["python", "go"]);
    assert.deepEqual(techList(undefined), []);
    assert.deepEqual(techList(""), []);
  });

  it("adds and removes a technology", () => {
    assert.equal(toggleTech(undefined, "python"), "python");
    assert.equal(toggleTech("python", "go"), "python,go");
    assert.equal(toggleTech("python,go", "python"), "go");
    assert.equal(toggleTech("go", "go"), undefined);
  });

  it("caps how many can be picked, dropping the oldest", () => {
    const many = Array.from({ length: MAX_TECH_FILTERS }, (_, i) => `t${i}`).join(",");
    const next = techList(toggleTech(many, "new"));
    assert.equal(next.length, MAX_TECH_FILTERS);
    assert.equal(next.at(-1), "new");
    assert.ok(!next.includes("t0"));
  });
});
