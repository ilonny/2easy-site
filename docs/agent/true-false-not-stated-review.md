# true-false-not-stated review

Canonical review: `2easy-backend/docs/agent/true-false-not-stated-review.md`.

Site workstream: **ws2**. Product code was not changed in this review.

## Prerequisites

- [x] Workstream log present (`docs/agent/true-false-not-stated-log-ws2.md`)
- Plan: `docs/agent/true-false-not-stated-plan.md` (pointer to backend canonical plan)

## Per workstream

| ws | Summary | Blockers | Test gaps |
|----|---------|----------|-----------|
| ws2 | Editor checkbox, third correct-answer choice, player Not stated, persist `allowNotStated`, uncheck reset, locked i18n. `npm test` 169/169. | none | Helper + source-contract tests only; live constructor / play is for `/test-manual`. |

## Cross-stream / integration

- Follows the locked backend contract (`allowNotStated`, boolean True/False, `"not_stated"`).
- Save now persists `allowNotStated`; the old fixed payload dropped unknown top-level fields.
- Homework / marathon play reuse `TrueFalseExView` via `ExList`.
- Pre-existing `TrueFalseExView` `any` lint errors are unchanged. Not a feature blocker.

## Verdict

- ready_for_test

## Next

- `/test-automated`, `/test-manual`, then `/accept`
- Full findings live in the backend canonical review.
