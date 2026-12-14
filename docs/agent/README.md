# Agent roles (2easy)

Use **separate Cursor chats** per role. Share context via files under `docs/agent/`, not long chat history.

## Pipeline

1. `/plan` — split into workstreams + Feature acceptance → `docs/agent/<slug>-plan.md`
2. Open one chat per stream: `/implement ws1`, `/implement ws2`, … (parallel if owned paths do not overlap) → `*-log-<wsid>.md`
3. `/review` → `*-review.md`
4. `/test-automated` and `/test-manual` (can be parallel) → `*-test-*.md`
5. `/accept` — whole-feature E2E verdict → `*-accept.md`

Templates live in `docs/agent/templates/`. Copy structure into new `docs/agent/<slug>-*.md` files for each task.

## Commands

| Command | Role |
|---------|------|
| `/plan` | Architect |
| `/implement` | One developer, one workstream (pass `wsid` in the first message) |
| `/review` | Code review across all logs |
| `/test-automated` | Lint / unit / package test scripts |
| `/test-manual` | Manual / regression for pieces |
| `/accept` | Final acceptance of the full feature |

## Example

```text
Chat A: /plan
         → docs/agent/foo-plan.md (ws1, ws2)

Chat B: /implement ws1
Chat C: /implement ws2   # parallel

Chat D: /review
Chat E: /test-automated
Chat F: /test-manual
Chat G: /accept
```

