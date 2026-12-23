# match-word-word-keep-order test notes

- kind: automated
- workstream: (optional)
- plan: `docs/agent/match-word-word-keep-order-plan.md`

## Commands / checks run

```
npm run lint
npm test
npx next lint --file src/app/editor/components/view/MatchWordWordExView/index.tsx
npx eslint src/app/editor/components/view/MatchWordWordExView/index.tsx
git show HEAD:src/app/editor/components/view/MatchWordWordExView/index.tsx | npx eslint --stdin --stdin-filename src/app/editor/components/view/MatchWordWordExView/index.tsx
npx eslint tests/matchWordWordKeepOrder.test.ts --ext .ts
```

Repo: `/Users/hq-x7qgmyk0j6/projects/2easy-site`  
Date: 2026-12-23  
Review: `docs/agent/match-word-word-keep-order-review.md` (`ready_for_test`, blockers none)  
Logs: `docs/agent/match-word-word-keep-order-log-ws1.md`, `docs/agent/match-word-word-keep-order-log-ws2.md`

Review test gaps were coverage notes (source-level tests, duplicated remaining-id filter helper, exact-string remaining-column assertions). They were not blockers. No tests were added or tightened. No product code was changed.

## Results

- pass

### `npm test`

- exit 0
- 111/111 pass, 0 fail, 0 cancelled, 0 skipped
- `package.json` `scripts.test` includes `tests/matchWordWordKeepOrder.test.ts`
- Those four tests ran in this suite:
  - remaining ids keep relative order after filtering a matched id
  - further correct matches keep remaining ids as stored-order subsequences
  - initial `derangeAgainst` still runs when `sortOrderRef` is built
  - remaining-column construction filters stored order without re-deranging
- Non-feature suite still included: tables, catalog, marathons, tariffs, create-student, sentry tunnel, `reportClientError`, otel, ResizeObserver, student-account status, board too-large toast

### `npm run lint`

- exit 1 (repo-wide, pre-existing)
- 525 errors, 70 warnings, 149 files with issues
- Remaining repo-wide failures are pre-existing. Feature-owned files did not introduce new lint errors.

Feature-owned lint:

| path | current | HEAD | notes |
|------|---------|------|-------|
| `src/app/editor/components/view/MatchWordWordExView/index.tsx` | 6 errors, 0 warnings | same 6 findings, same lines | ws1 remaining-column change is lines 220–221; lint findings stay on 90–147 |
| `tests/matchWordWordKeepOrder.test.ts` | clean (`eslint`) | n/a (new) | `next lint` does not report `tests/*.test.ts` |
| `package.json` | n/a | n/a | outside `next lint`; `scripts.test` only appends the new file |

Pre-existing owned-file findings (same source as HEAD):

- `MatchWordWordExView`: `(map: Record<string, any>)`, `id as any`, `raw as Record<string, any>`, unused `_isPreview`, `Record<string, any>` on `incorrectIdsMap` and `persist`

Unrelated pre-existing lint (editor, board overlays, lessons hooks, speaking games, catalog pages, `withLogin`, and similar) is outside this feature. Per prior site automated notes, lint fails this feature only if owned feature files have new errors. Changed owned files introduced none, so repo-wide lint is a note, not a feature fail.

## Failures / gaps

- No `npm test` failures.
- Feature-owned lint: no new errors.
- Review nits still open for manual QA, not automated blockers:
  - tests do not mount the React view
  - remaining-order helper reimplements remaining-id filtering
  - source checks are exact-string and would fail on a harmless reformat of those two filter lines
  - start shuffle, remaining relative order after one and further correct pairs, lesson-mode stability, constructor preview, incorrect-pair flash, teacher hint, match-word-image remaining chips, and guest catalog browse belong to `/test-manual`
  - compare remaining relative order, not screen pixels, because unmatched cards still compact upward

## Recommendation

- proceed to `/accept` (after `/test-manual`)
