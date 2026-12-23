# match-word-word-keep-order review

Product code was not changed in this review. Inspected `docs/agent/match-word-word-keep-order-plan.md`, `docs/agent/match-word-word-keep-order-log-ws1.md`, `docs/agent/match-word-word-keep-order-log-ws2.md`, and the working-tree diff for:

- `src/app/editor/components/view/MatchWordWordExView/index.tsx`
- `tests/matchWordWordKeepOrder.test.ts`
- `package.json`

## Prerequisites

- [x] All required workstream logs present (`match-word-word-keep-order-log-ws1.md`, `match-word-word-keep-order-log-ws2.md`)
- Plan: `docs/agent/match-word-word-keep-order-plan.md`

## Per workstream

| ws | Summary | Blockers | Test gaps |
|----|---------|----------|-----------|
| ws1 | Remaining match-word-word columns now keep stored order after a correct pair. The only product change is replacing `restRight = derangeAgainst(restLeft, rightOrder.filter(...))` with `restRight = rightOrder.filter((id) => restIdsSet.has(id))`. Left remaining ids were already `leftOrder.filter((id) => restIdsSet.has(id))`. `derangeAgainst` remains on the initial `sortOrderRef` build for lesson-mode seeded shuffle and constructor / non-lesson shuffle. `exerciseKey` still ignores `correctIds`, so a match does not rebuild stored order. Compaction and the bottom `correctedMatches` list are unchanged. Shuffle, hash, and derange helpers were not extracted. Diff stays inside the ws1 owned path. | none | Helper extraction was correctly skipped, so remaining-order behavior is covered only by ws2 source assertions plus a duplicated filter helper. Manual QA must still compare remaining relative order after compaction. |
| ws2 | Added `tests/matchWordWordKeepOrder.test.ts` in the existing `node:test` + source-read style. Pure helper asserts remaining left/right ids stay subsequences of stored order after one and two matched ids. Source checks assert initial `derangeAgainst` still appears in the `sortOrderRef` build, remaining columns filter `leftOrder` / `rightOrder`, and the remaining-column block does not call `derangeAgainst`. `package.json` `scripts.test` appends the new file and keeps the previous list. Targeted run: 4/4 passed. Diff stays inside the ws2 owned paths. | none | Tests do not mount the React view. The filter helper reimplements remaining-id filtering. Source checks are exact-string and would fail on a harmless reformat of those two filter lines. Full `npm test` and `npm run lint` were deferred to `/test-automated`. |

## Cross-stream / integration

- Owned paths did not overlap. `ws1` changed only `MatchWordWordExView/index.tsx`. `ws2` added the test file and registered it in `package.json`.
- The same `MatchWordWordExView` is used by lesson play (`ExList` `match-word-word`) and constructor preview (`MatchWordWord` editor). Remaining-order filter therefore applies to both student/teacher lesson view and constructor preview without extra wiring.
- `sortOrderRef` still rebuilds only when `exerciseKey` changes (`data.id`, match ids, lesson vs non-lesson). Lesson-mode seed remains `hashSeed(`${lesson_id}:${ex_id}:mww`)`, so teacher and student keep the same initial order.
- After a match, a remaining word and its definition may compact onto the same row. The plan accepts that layout; re-deranging remaining items caused the complaint.
- Out of scope items are untouched: `MatchWordColumnExView` still reshuffles remaining chips on `correctChips.length`; `MatchWordImageExView` is unchanged; mobile, backend, and private lessons were not opened.
- `restIdsSet` still stores raw `m.id` values. That id-shape behavior is pre-existing and was not introduced by this fix.
- Source assertions depend on the current remaining-column strings from ws1. They currently match and pass. If remaining-column construction later reintroduces `derangeAgainst`, the source test fails until the view matches the plan.

## Verdict

- ready_for_test

## Next

- `/test-automated`, `/test-manual`, then `/accept`
- Automated: run `npm test` (must include `tests/matchWordWordKeepOrder.test.ts`) and `npm run lint`; record results in `docs/agent/match-word-word-keep-order-test-automated.md`.
- Manual: use a locally available match-word-word exercise. Confirm start shuffle keeps a word and its definition off the same row; after one correct pair remaining left and right items keep relative order; further correct matches keep remaining relative order and matched pairs still appear in the bottom list; lesson-mode order stays stable across re-renders until exercise identity changes; constructor preview keeps remaining order after a correct pair; incorrect pair flash, teacher hint, match-word-image remaining chips, and guest catalog browse stay unchanged. Compare remaining relative order, not screen pixels, because unmatched cards still compact upward. Do not log in to named private lessons 41136, 42126, 45646.
- Blockers: none. Pipeline may continue to tests.
