# Beyond Meat for Amp

An [Amp](https://ampcode.com) plugin that turns a Git diff into a compact, source-grounded reading diff for code review.

## How it works

The plugin registers one tool, `abridge_diff`. It reads a diff from the current workspace and asks `openai/gpt-5.6-sol` for a constrained edit plan. A deterministic compiler applies that plan to the original diff, so the resulting view can omit or fold repetitive lines but cannot invent replacement code.

The tool supports:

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

- `beyond-meat.ts` to `~/.config/amp/plugins/beyond-meat.ts`;
- the `abridging-diffs` Agent Skill to `~/.config/agents/skills/abridging-diffs/`.

Reload plugins and skills in Amp after installation. The skill teaches Amp to use the reading diff selectively: raw diffs remain the default for review, while `abridge_diff` serves as a navigation index for large, heterogeneous changes.

## Tests

Run:

```sh
bun test
```
