# match-word-word-keep-order log — ws1

- workstream: ws1
- plan: `docs/agent/match-word-word-keep-order-plan.md`
- status: done

## Done

- Kept `derangeAgainst` only when building the initial left/right order inside the `sortOrderRef` block (lesson-mode and constructor / non-lesson paths).
- After matches, remaining columns are filter-only from the stored orders:
  - `restLeft = leftOrder.filter((id) => restIdsSet.has(id))`
  - `restRight = rightOrder.filter((id) => restIdsSet.has(id))`
- Remaining path no longer calls `derangeAgainst`. Remaining left and right ids stay subsequences of the initial shuffled orders.
- `sortOrderRef` is still rebuilt only when `exerciseKey` changes (exercise identity), not when `correctIds` changes.
- Compaction / moving matched pairs to the bottom (`correctedMatches`) is unchanged.
- Shuffle, hash, and derange helpers were not extracted.

## Files changed

- `src/app/editor/components/view/MatchWordWordExView/index.tsx`
- `docs/agent/match-word-word-keep-order-log-ws1.md`

## Not done / blocked

- None for this workstream. Tests and `package.json` are owned by `ws2`.
- Did not log in, use credentials, or open private lessons.

## Notes for review / test

- After a correct pair, a remaining word and its definition may compact onto the same row. That is accepted: re-deranging remaining items caused the complaint.
- Manual checks should compare remaining relative order, not screen pixels, because unmatched cards still compact upward.
- `derangeAgainst` now appears in this file only at its definition and the two initial-order assignments inside the `sortOrderRef` block.
- Do not expect this workstream to run `npm test`; `ws2` registers the remaining-order test.
