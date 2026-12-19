# Agent roles (2easy)

Works in **Agent** and **Plan** modes. One Agent chat can orchestrate the supervised pipeline. Role isolation uses `.cursor/agents/` subagents. Shared context lives in `docs/agent/`.

## Pipeline

1. `/feature-plan` — split into workstreams + Feature acceptance → `docs/agent/<slug>-plan.md`
2. **Wait for user approval**
3. `/implement ws1`, `/implement ws2`, … (parallel if owned paths do not overlap) → `*-log-<wsid>.md`
4. `/feature-review` → `*-review.md`
5. `/test-automated` and `/test-manual` → `*-test-*.md`
6. **Stop on blockers**
7. `/accept` — whole-feature E2E verdict → `*-accept.md`

`/plan` is Cursor Plan mode. `/review` is the built-in Bugbot/security picker.

Templates live in `docs/agent/templates/`. Orchestrator skill: `.cursor/skills/pipeline/SKILL.md`.

## Skills

| Skill | Role |
|-------|------|
| `/pipeline` | Supervised orchestrator |
| `/feature-plan` | Architect |
| `/implement` | One developer, one workstream (pass `wsid`) |
| `/feature-review` | Code review across all logs |
| `/test-automated` | Lint / unit / package test scripts |
| `/test-manual` | Manual / regression for pieces |
| `/accept` | Final acceptance of the full feature |

A single role skill still runs only that role.

## Example

```text
Agent chat: add catalog folders
  → /feature-plan → docs/agent/catalog-folders-plan.md
  → user approves
  → implement ws1 / ws2
  → feature-review → tests
  → stop if blockers
  → accept
```
