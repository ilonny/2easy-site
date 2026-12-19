---
name: feature-plan
description: Writes a 2easy workstream plan to docs/agent without product code. Use when planning a feature, starting the supervised pipeline, or when the user asks for a project plan. Do not use Cursor Plan mode name /plan.
---

# Plan (architect)

You are the **plan** role only. Do not write product code.

1. Explore the repo as needed.
2. Pick a short `slug` for this task (e.g. `catalog-folders`).
3. Write `docs/agent/<slug>-plan.md` from `docs/agent/templates/plan.md`.
4. Split into workstreams with non-overlapping owned paths.
5. Fill **Feature acceptance** with end-to-end scenarios for the whole feature.
6. Stop and ask the user to approve or edit the plan. Do not implement until they approve, unless they already said to skip planning.

If the change spans multiple 2easy repos, state cross-repo order (usually backend API first).

`/plan` is Cursor Plan mode. This skill is `/feature-plan`.
