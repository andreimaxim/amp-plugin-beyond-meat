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
