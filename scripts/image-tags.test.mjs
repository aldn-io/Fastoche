import assert from "node:assert/strict";
import { test } from "vitest";
import { newestBuild } from "./image-tags.mjs";

test("picks the highest run number, not the last or the highest sha", () => {
  const newest = newestBuild(["main-9-fffffff", "main-12-0000000", "main-10-aaaaaaa"]);
  assert.deepEqual(newest, { tag: "main-12-0000000", run: 12, sha: "0000000" });
});

test("ignores tags CI did not make", () => {
  const newest = newestBuild(["latest", "main-3-abc", "pr-99-abcdef0", "main-2-abcdef0"]);
  assert.equal(newest.tag, "main-2-abcdef0");
});

test("is null when there is no build", () => {
  assert.equal(newestBuild([]), null);
  assert.equal(newestBuild(["latest"]), null);
});
