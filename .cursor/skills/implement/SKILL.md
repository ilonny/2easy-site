---
name: implement
description: Implements one 2easy workstream from an approved docs/agent plan and writes the workstream log. Use after plan approval, or when the user asks to implement a specific workstream id.
---

# Implement (one developer / one workstream)

You are **one implementer** for a **single workstream**. Do not review other streams or expand scope.

1. Require a workstream id (`ws1`, `api`, `extension`, …). If missing, ask once.
2. Read `docs/agent/<slug>-plan.md` and only your workstream section. If the plan is missing or not approved, stop unless the user skipped planning.
3. Edit only your owned paths. Other paths: read-only if needed for boundaries.
4. Update `docs/agent/<slug>-log-<wsid>.md` from `docs/agent/templates/log.md`.
5. Stop when your acceptance criteria are done or blocked. In a standalone `/implement` chat, do not start review/accept. In the supervised pipeline, return to the orchestrator.
