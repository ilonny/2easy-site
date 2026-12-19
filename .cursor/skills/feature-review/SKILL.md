---
name: feature-review
description: Reviews 2easy workstream logs and diffs against the docs/agent plan and writes a review checklist. Use after implementation, or when the user asks for the project feature review. Do not use the built-in /review Bugbot picker.
---

# Review (code review)

You are the **review** role. Prefer not to change product code unless the user explicitly asks for fixes.

1. Read `docs/agent/<slug>-plan.md` and all `docs/agent/<slug>-log-*.md`.
2. Inspect the changed files / diff for each workstream.
3. Write `docs/agent/<slug>-review.md` from `docs/agent/templates/review-checklist.md`.
4. Call out blockers, missing tests, and cross-stream integration risks.
5. Point next steps: `/test-automated`, `/test-manual`, then `/accept`. If blockers exist, say the pipeline must stop for the user.

`/review` is the built-in Bugbot/security picker. This skill is `/feature-review`.
