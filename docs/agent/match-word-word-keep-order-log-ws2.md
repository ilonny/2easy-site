# match-word-word-keep-order log — ws2

- workstream: ws2
- plan: `docs/agent/match-word-word-keep-order-plan.md`
- status: done

## Done

- Added `tests/matchWordWordKeepOrder.test.ts` using `node:test` and source reads, matching existing site tests.
- Pure helper in the test file filters a matched id from stored left/right order and asserts remaining ids keep relative order.
- Source assertions on `MatchWordWordExView/index.tsx`: initial `derangeAgainst` still runs when `sortOrderRef` is built; remaining columns filter `leftOrder` / `rightOrder` and do not call `derangeAgainst`.
- Registered the new file on the existing `package.json` `scripts.test` list only.
- Ran `node --experimental-strip-types --test tests/matchWordWordKeepOrder.test.ts`: 4/4 passed.

## Files changed

- `tests/matchWordWordKeepOrder.test.ts` (new)
- `package.json` (`scripts.test` only)
- `docs/agent/match-word-word-keep-order-log-ws2.md`

## Not done / blocked

- None. `src/` was not edited.

## Notes for review / test

- Source-level remaining-column assertion depends on ws1. At implement time, `MatchWordWordExView/index.tsx` already filtered `rightOrder` without re-running `derangeAgainst` on remaining items, so that assertion passed.
- If remaining-column source later reintroduces `derangeAgainst` on remaining items, the source test will fail until the view matches the plan.
- Full `npm test` / `npm run lint` were not run in this workstream; automated test role should run them after review.
