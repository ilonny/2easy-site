# 2easy-site agents

Next.js + React + TanStack Query + NextUI. Follow `.cursor/rules/stack.mdc` and `.cursor/rules/agent-workflow.mdc`.

This file applies in **Agent** mode. Non-trivial work uses the supervised pipeline in `.cursor/skills/pipeline/SKILL.md`:

1. `/feature-plan` → wait for user approval
2. `/implement` → `/feature-review` → `/test-automated` + `/test-manual`
3. Stop on blockers
4. `/accept`

Artifacts: `docs/agent/`. Templates: `docs/agent/templates/`.

Do not use `/plan` for the project planner (that is Cursor Plan mode). Use `/feature-plan`.
Do not use `/review` for the project reviewer (that is the built-in review picker). Use `/feature-review`.

Tiny obvious fixes may skip planning; still write a short workstream log.
Questions and research do not start the pipeline.

Guest browse (catalog/search without login) must stay available unless the task says otherwise.
Verify UI changes in the browser before declaring the task complete.
