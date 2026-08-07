# Abridged Diff for Amp

An [Amp](https://ampcode.com) plugin that turns a Git diff into a compact, source-grounded reading diff for code review.

## How it works

The plugin mirrors Meat's agent loop with two tools. `abridge_diff` reads a diff from the current workspace and returns an immutable numbered view plus a short-lived run ID. The calling Amp agent sends complete plans to `abridge_diff_plan` for compiler feedback and final submission. A deterministic compiler applies the accepted plan to the original diff, so the resulting view can omit or fold repetitive lines but cannot invent replacement code.

The plugin performs no nested inference: the Amp agent already handling the review is the abridging agent. Sessions expire after four minutes of inactivity and accept at most 24 plan calls. A valid draft is retained as a fallback if the optional refinement pass reaches either bound.

The start tool supports:

- the latest commit (`head`);
- a commit or revision range (`revision`);
- staged changes (`staged`);
- unstaged worktree changes (`worktree`);
- optional repository-relative path filters;
- readable text or structured JSON output.

Diffs are limited to 300 KiB. The output is intended for reading and review, not for use with `git apply`.

## Other agents

This plugin pairs a deliberately small tool surface with a focused skill. Keeping both harness-specific makes the review workflow easy for each user to customize without adding a separate service or broad integration.

Pass this prompt to an agent harness such as Claude Code or Codex:

```text
Build a native plugin for your agent harness equivalent to this Amp Abridged Diff plugin:

https://github.com/andreimaxim/amp-plugin-abridged-diff

Read its source code, README, tests, and `abridging-diffs` skill. Reimplement it using your harness's native plugin conventions, including the two-tool compiler-backed workflow and the accompanying skill.

For context, Amp plugins are TypeScript modules that register tools through `amp.registerTool(...)`. This plugin also uses the current thread identity to isolate short-lived sessions, Amp's workspace APIs to locate the repository, and Bun to execute Git. Translate those mechanisms into the closest native equivalents offered by your harness. The detailed Amp plugin API is documented at https://ampcode.com/manual/plugin-api.

Preserve the deterministic, source-grounded behavior: the model proposes removals, folds, and local elisions against immutable numbered source lines, while the compiler validates and renders the result without allowing invented code. Preserve the supported Git diff sources, limits, session isolation and expiry, fallback behavior, output formats, and skill guidance. Add concise setup documentation, port the tests, and validate it using your harness's native plugin workflow.
```

## Installation

Run:

```sh
./install.sh
```

The installer copies:

- `abridged-diff.ts` to `~/.config/amp/plugins/abridged-diff.ts`;
- the `abridging-diffs` Agent Skill to `~/.config/agents/skills/abridging-diffs/`.

Reload plugins and skills in Amp after installation. The skill teaches Amp to use the reading diff selectively: raw diffs remain the default for review, while `abridge_diff` serves as a navigation index for large, heterogeneous changes.

## Tests

Run:

```sh
bun test
```
