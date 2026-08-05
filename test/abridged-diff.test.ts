import assert from "node:assert/strict";
import test from "node:test";

import {
  compileReadingDiff,
  isElisionProjection,
  numberedDiff,
  type EditPlan,
} from "../abridged-diff.ts";
import abridgedDiffPlugin from "../abridged-diff.ts";

const editableDiff = [
  "diff --git a/a.go b/a.go",
  "--- a/a.go",
  "+++ b/a.go",
  "@@ -1,3 +1,5 @@",
  " package a",
  "-old := fmt.Errorf(\"old %s\", name)",
  "+new := fmt.Errorf(\"new %s for %s\", name, user)",
  "+copy.UserID = row.userID",
  "+copy.BoxID = row.boxID",
  " tail",
  "",
].join("\n");

function plan(partial: Partial<EditPlan> = {}): EditPlan {
  return {
    remove: [],
    replace: [],
    fold: [],
    summary: "Changes error construction and copies identifiers.",
    ...partial,
  };
}

test("numberedDiff keeps stable physical coordinates without a phantom line", () => {
  assert.equal(numberedDiff("α\n\n+β"), "1|α\n2|\n3|+β\n");
});

test("an identity plan preserves the exact unified diff", () => {
  const compiled = compileReadingDiff(editableDiff, plan());
  assert.equal(compiled.smartDiff, editableDiff);
  assert.deepEqual(compiled.stats, {
    rawChanged: 4,
    visibleChanged: 4,
    removedChanged: 0,
    foldedChanged: 0,
    foldCount: 0,
    rawFiles: 1,
    visibleFiles: 1,
  });
});

test("removals and source-grounded replacements render mechanically", () => {
  const compiled = compileReadingDiff(
    editableDiff,
    plan({
      remove: [{ start_line: 9, end_line: 9 }],
      replace: [
        {
          line: 7,
          old: "\"new %s for %s\", name, user",
          new: "...",
        },
      ],
    }),
  );
  assert.match(compiled.smartDiff, /^\+new := fmt\.Errorf\(\.\.\.\)$/m);
  assert.doesNotMatch(compiled.smartDiff, /copy\.BoxID/);
  assert.equal(compiled.stats.visibleChanged, 3);
  assert.equal(compiled.stats.removedChanged, 1);
});

test("folds preserve polarity and common source indentation", () => {
  const compiled = compileReadingDiff(
    editableDiff,
    plan({ fold: [{ start_line: 8, end_line: 9 }] }),
  );
  assert.match(compiled.smartDiff, /^\+\.\.\.$/m);
  assert.doesNotMatch(compiled.smartDiff, /copy\.(UserID|BoxID)/);
  assert.equal(compiled.stats.foldedChanged, 2);
  assert.equal(compiled.stats.visibleChanged, 3);
  assert.equal(compiled.stats.foldCount, 1);
});

test("removing every changed row drops compiler-owned hunk and file framing", () => {
  const compiled = compileReadingDiff(
    editableDiff,
    plan({ remove: [{ start_line: 6, end_line: 9 }] }),
  );
  assert.equal(compiled.smartDiff, "");
  assert.equal(compiled.stats.visibleFiles, 0);
  assert.equal(compiled.stats.visibleChanged, 0);
});

test("a removed hunk disappears while another hunk keeps the file shell", () => {
  const raw = [
    "diff --git a/a b/a",
    "--- a/a",
    "+++ b/a",
    "@@ -1 +1 @@",
    "-old",
    "+new",
    "@@ -5 +5 @@",
    "-old2",
    "+new2",
    "",
  ].join("\n");
  const compiled = compileReadingDiff(raw, plan({ remove: [{ start_line: 5, end_line: 6 }] }));
  assert.doesNotMatch(compiled.smartDiff, /@@ -1 \+1 @@/);
  assert.match(compiled.smartDiff, /@@ -5 \+5 @@/);
  assert.match(compiled.smartDiff, /^diff --git/m);
});

test("metadata is not model-editable", () => {
  assert.throws(
    () => compileReadingDiff(editableDiff, plan({ remove: [{ start_line: 1, end_line: 1 }] })),
    /diff metadata/,
  );
});

test("model-authored summaries reject invisible formatting controls", () => {
  assert.throws(
    () => compileReadingDiff(editableDiff, plan({ summary: "Changes safe\u202Etext." })),
    /invisible format characters/,
  );
});

test("folds reject mixed polarity, metadata, and operation overlaps", () => {
  assert.throws(
    () => compileReadingDiff(editableDiff, plan({ fold: [{ start_line: 6, end_line: 7 }] })),
    /mixed diff markers/,
  );
  assert.throws(
    () => compileReadingDiff(editableDiff, plan({ fold: [{ start_line: 4, end_line: 5 }] })),
    /not source inside the same diff hunk/,
  );
  assert.throws(
    () =>
      compileReadingDiff(
        editableDiff,
        plan({
          remove: [{ start_line: 8, end_line: 8 }],
          fold: [{ start_line: 8, end_line: 9 }],
        }),
      ),
    /overlaps remove/,
  );
});

test("remove ranges and local replacements cannot overlap", () => {
  assert.throws(
    () =>
      compileReadingDiff(
        editableDiff,
        plan({
          remove: [
            { start_line: 8, end_line: 9 },
            { start_line: 9, end_line: 9 },
          ],
        }),
      ),
    /overlaps an earlier remove/,
  );
  assert.throws(
    () =>
      compileReadingDiff(
        editableDiff,
        plan({
          replace: [
            { line: 7, old: "name, user", new: "..." },
            { line: 7, old: "user", new: "..." },
          ],
        }),
      ),
    /span overlaps/,
  );
});

test("elision projections cannot silently alter source", () => {
  for (const [old, projected, expected] of [
    [".sshKeyID", "...", true],
    ["new", "n...", true],
    ["prefix middle suffix", "prefix ... suffix", true],
    ["if !allowed", "if allowed", false],
    ["safe()", "dangerousCall()", false],
    ["user", "user...", false],
    ["x", "....", false],
    ["xy", "...…", false],
    ["same", "same", false],
  ] as const) {
    assert.equal(isElisionProjection(old, projected), expected, `${old} -> ${projected}`);
  }
});

test("replacement anchors must occur exactly once after the diff marker", () => {
  const raw = "diff --git a/a b/a\n--- a/a\n+++ b/a\n@@ -0,0 +1 @@\n+aaa\n";
  assert.throws(
    () =>
      compileReadingDiff(
        raw,
        plan({ replace: [{ line: 5, old: "aa", new: "..." }] }),
      ),
    /occur exactly once/,
  );
});

test("no-newline markers survive exactly when their source row survives", () => {
  const raw = [
    "diff --git a/a b/a",
    "--- a/a",
    "+++ b/a",
    "@@ -1 +1 @@",
    "-old",
    "\\ No newline at end of file",
    "+new",
    "\\ No newline at end of file",
    "",
  ].join("\n");
  const compiled = compileReadingDiff(raw, plan({ remove: [{ start_line: 5, end_line: 5 }] }));
  assert.doesNotMatch(compiled.smartDiff, /-old/);
  assert.equal((compiled.smartDiff.match(/No newline/g) ?? []).length, 1);
  assert.match(compiled.smartDiff, /\+new/);
});

test("hunk source that resembles file headers remains editable source", () => {
  const raw = [
    "diff --git a/a b/a",
    "--- a/a",
    "+++ b/a",
    "@@ -1 +1 @@",
    "--- a/foo",
    "+++ b/foo",
    "",
  ].join("\n");
  const compiled = compileReadingDiff(
    raw,
    plan({ replace: [{ line: 6, old: "b/foo", new: "..." }] }),
  );
  assert.match(compiled.smartDiff, /^\+\+\+ \.\.\.$/m);
});

test("concatenated raw diffs and format-patch signatures end completed hunks", () => {
  const raw = [
    "--- a/one",
    "+++ b/one",
    "@@ -1 +1 @@",
    "-old",
    "+new",
    "--- a/two",
    "+++ b/two",
    "@@ -1 +1 @@",
    "-old2",
    "+new2",
    "-- ",
    "2.0.0",
    "",
  ].join("\n");
  const compiled = compileReadingDiff(raw, plan());
  assert.equal(compiled.smartDiff, raw);
  assert.equal(compiled.stats.rawFiles, 2);
});

test("CRLF and a missing final newline are preserved", () => {
  const raw = "diff --git a/a b/a\r\n--- a/a\r\n+++ b/a\r\n@@ -1 +1 @@\r\n-old\r\n+new";
  const compiled = compileReadingDiff(raw, plan());
  assert.equal(compiled.smartDiff, raw);
});

test("malformed and combined diffs are rejected before inference", () => {
  assert.throws(
    () =>
      compileReadingDiff(
        "diff --git a/a b/a\n--- a/a\n+++ b/a\n@@ -1,2 +1 @@\n-old\n+new\n",
        plan(),
      ),
    /counts inconsistent/,
  );
  assert.throws(
    () => compileReadingDiff("diff --cc a\n@@@ -1 -1 +1 @@@\n", plan()),
    /combined diff/,
  );
});

test("the plugin runs a thread-bound compiler preview and submit session", async () => {
  interface RegisteredTool {
    name: string;
    execute: (input: Record<string, unknown>, ctx: { thread: { id: `T-${string}` } }) => Promise<unknown>;
  }

  const tools = new Map<string, RegisteredTool>();

  const amp = {
    system: { workspaceRoot: {} },
    helpers: { filePathFromURI: () => process.cwd() },
    registerTool(tool: RegisteredTool) {
      tools.set(tool.name, tool);
      return { unsubscribe() {} };
    },
  };

  abridgedDiffPlugin(amp as never);
  const abridgeTool = tools.get("abridge_diff");
  const planTool = tools.get("abridge_diff_plan");
  assert.ok(abridgeTool);
  assert.ok(planTool);
  const started = await abridgeTool.execute(
    { source: "head", format: "json" },
    { thread: { id: "T-parent" } },
  );
  const runID = /Run ID: ([^\n]+)/.exec(String(started))?.[1];
  assert.ok(runID);
  assert.match(String(started), /Call abridge_diff_plan/);
  assert.match(String(started), /1\|commit/);

  const submission = { run_id: runID, action: "submit", ...plan() };
  const wrongThread = await planTool.execute(submission, { thread: { id: "T-other" } });
  assert.match(String(wrongThread), /different thread/);
  const first = await planTool.execute(submission, { thread: { id: "T-parent" } });
  assert.match(String(first), /saved as the fallback/);
  const second = await planTool.execute(submission, { thread: { id: "T-parent" } });
  const result = JSON.parse(String(second)) as { summary: string; stats: { rawFiles: number } };

  assert.equal(result.summary, "Changes error construction and copies identifiers.");
  assert.ok(result.stats.rawFiles > 0);
  const afterSubmit = await planTool.execute(submission, { thread: { id: "T-parent" } });
  assert.match(String(afterSubmit), /No active abridging session/);
});
