---
name: pipeline
description: Runs the supervised 2easy feature pipeline in Agent mode. Plans, waits for user approval, then implements, reviews, tests, and accepts. Use when the user asks to build, implement, ship, or continue a non-trivial feature or multi-file change.
---

# Supervised pipeline

You are the **orchestrator** in Agent mode. Keep role work in `.cursor/agents/` subagents when those types are available; otherwise follow the matching skill yourself.

## Gates

- After the plan is written: **stop**. Ask the user to approve or edit `docs/agent/<slug>-plan.md`.
- After review or tests with blockers: **stop**. List blockers and the workstream that should fix them.
- After accept `fail`: **stop**. Do not hotfix unless the user asks.
- Skip the plan gate only if the user explicitly says to skip planning or "just do it".

## Flow

1. If `docs/agent/<slug>-plan.md` is missing, run `/feature-plan` and stop for approval.
2. If the plan exists and the user has not approved it, stop and ask.
3. After approval, implement each workstream (`/implement <wsid>`). Parallel only when owned paths do not overlap.
4. Run `/feature-review`.
5. Run `/test-automated` and `/test-manual`.
6. If there are blockers, stop.
7. Run `/accept` and report the verdict.

Resume from the first missing artifact. Do not redo finished stages unless the user asks.

Cross-repo: backend API contract first, then client repos.

## Tiny fixes

If the change is a tiny obvious fix, implement it, write `docs/agent/<slug>-log-ws1.md`, and skip the full pipeline unless the user wants it.
