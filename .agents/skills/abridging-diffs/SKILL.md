---
name: abridging-diffs
description: "Explains and navigates code changes with the Abridged Diff compiler workflow. Use when asked to understand a change or when reviewing a large, heterogeneous diff that benefits from a compact reading index."
---

# Abridging Diffs

Use the `abridge_diff` and `abridge_diff_plan` workflow to orient readers in large changes without confusing a compressed view with complete review evidence.

## Choose the diff source

Match the tool input to the change being discussed:

| Change | `abridge_diff` input |
| --- | --- |
| Latest commit | `source: "head"` |
| Commit or range | `source: "revision"`, plus `revision` |
| Staged changes | `source: "staged"` |
| Unstaged tracked changes | `source: "worktree"` |

Use `paths` to focus on repository-relative files or directories. Prefer text output for reading and JSON only when structured `stats` are useful. `abridge_diff` starts a session and returns the numbered immutable diff; inspect it, then call `abridge_diff_plan` with the returned run ID and a complete plan. Use `action: "preview"` only when compiler feedback is useful and `action: "submit"` for the final plan.

## Decide whether abridging helps

Inventory the raw change first with the matching Git `--stat`, `--numstat`, and `--name-only` commands. Keep the original changed-file list for the coverage check.

Use these as rough decision thresholds, not correctness boundaries:

- For a small or medium diff—roughly under 400 added/deleted lines or under 30 KiB—read the raw diff. Do not call `abridge_diff` merely because it is available.
- If lockfiles, generated files, vendored code, or snapshots dominate, separate them with pathspecs and read the remaining source diff raw. Deterministic narrowing is safer than model-based omission.
- For a large, heterogeneous source diff that mixes important logic with substantial repetition, call `abridge_diff` once as a navigation index. Then inspect selected hunks and files in the raw diff and source.

For change explanation rather than review, an abridged reading diff can be the primary orientation view, but verify details against source before presenting them as facts.

## Review with raw evidence

When the task is code review:

1. Read the raw diff directly when it fits.
2. If the change qualifies for abridging, call `abridge_diff` once, submit a plan through `abridge_diff_plan`, and use the retained files and hunks to prioritize raw reads.
3. Cross-check the original changed-file list against the abridged file sections. A file can disappear when all of its changed lines are omitted; aggregate counts such as `3/5 files` do not identify it.
4. Treat removed and folded regions, and files absent from the reading diff, as unreviewed until their raw diff or source has been read.
5. Ground every finding in raw diff or source. Before saying there are no issues, obtain raw coverage for every in-scope region or explicitly state the index-only coverage that remains.

The output is source-grounded because displayed code comes from the original diff. It is not complete: omission is a model judgment, and repeated field copies, call-site migrations, test cases, assertion batches, and setup are intentionally likely to be compressed.

## Escalate high-stakes reviews on raw input

For authentication or security, concurrency, persistence or migrations, money movement, or public API compatibility, ask Oracle to review the raw diff and relevant source regardless of diff size. An abridged result may accompany the request as orientation, but must never be Oracle's only evidence.

## Expect bounded latency

The tools perform only Git reads and deterministic compilation; they do not start nested model calls. Keep gaps between preview and submission under the session's four-minute inactivity limit. If the session expires without a valid fallback or fails, do not restart it during the same review; narrow deterministically or continue with raw diff and targeted source reads.

## Avoid these failure modes

- Do not treat the reading diff or its one-line summary as verified review evidence.
- Do not abridge small diffs.
- Do not feed Oracle only an abridged diff.
- Do not use abridging as a context-limit workaround when pathspec narrowing gives the same reduction deterministically.
- Do not call `abridge_diff` repeatedly in one review; start one session and use `abridge_diff_plan` for its preview and submission steps.
- Do not report full review coverage when files or regions received only index-level coverage.
