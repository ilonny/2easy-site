# match-word-word-keep-order plan

**Slug:** `match-word-word-keep-order`

**Repo:** `2easy-site`

**Cross-repo:** site only. Backend API does not change. Mobile `MatchWordWordExView` already keeps a stable `rightOrder` and only filters remaining items; no mobile workstream.

## Goal

In site match-definitions (`match-word-word`), after a correct pair the remaining words and remaining definitions keep the same relative order. A student can still find pairs they already spotted visually. Initial shuffle stays: a word and its definition must not start on the same row.

## Verified current behavior

Checked in this repo (do not treat the support notes as source of truth):

- `src/app/editor/components/view/MatchWordWordExView/index.tsx` stores the first shuffle in `sortOrderRef` (`leftOrder`, `rightOrder`, `exerciseKey`). Lesson mode seeds that shuffle from `lesson_id` + `ex_id`; constructor / non-lesson mode uses random seeds. `derangeAgainst` runs when that initial order is built so a pair does not start on the same row.
- After each correct match, remaining left ids are filtered from the stored left order. Remaining right ids are filtered from the stored right order, then `derangeAgainst(restLeft, filteredRight)` runs **again** (lines 220–224). Whenever a remaining pair would land on the same visual row after compacting, the whole remaining definition column is rotated or swapped.
- That remaining-column derange is the reported bug. Matched pairs also move to a separate list at the bottom (`correctedMatches`), so remaining cards compact upward. Compaction is milder than a true reshuffle and matches the current UI, not the complaint.
- Site `MatchWordImageExView` already keeps one shuffled order for the exercise lifetime and only filters matched chips.
- Site `MatchWordColumnExView` still does `.sort(() => 0.5 - Math.random())` when `correctChips.length` changes. Teacher wording is match definitions / connecting pairs, so this stays out of scope.
- Mobile `src/features/lesson-player/ui/views/MatchWordWordExView.tsx` builds `rightOrder` once and filters remaining right items. It has no `derangeAgainst`.
- Site tests live in `tests/*.test.ts`. `npm test` lists files explicitly in `package.json`. Existing tests use `node:test` and often read source as text; they cannot import the React view.
- Support named private lessons 41136, 42126, 45646. Do not log in and do not use any credentials to open them.

## Scope

Site only:

- Stop re-running `derangeAgainst` on remaining right-column items after a correct match
- After matches, filter remaining ids from the stored `leftOrder` / `rightOrder`
- Keep initial `derangeAgainst` when the exercise order is first built
- Keep compaction: unmatched remaining cards still move up; matched pairs still go to the bottom list
- Small unit test covering remaining-order stability after filtering, plus `package.json` so `npm test` runs it
- `npm run lint` and `npm test`

## Out of scope

- Leaving matched pairs in their original slots instead of moving them to the bottom
- `MatchWordColumnExView` remaining-chip reshuffle
- Mobile app
- Backend / API / saved-answer shape
- Opening private lessons 41136, 42126, 45646, logging in, or using credentials
- Rewriting shuffle, seed, or initial derange behavior
- Drive-by refactors of other match views
- Guest catalog / login wall
- `.env*`, secrets, `node_modules`

## Chosen fix

In `MatchWordWordExView`, keep `derangeAgainst` only when building the initial left/right order inside the `sortOrderRef` block.

After matches, remaining columns are filter-only:

```ts
const restLeft = leftOrder.filter((id) => restIdsSet.has(id));
const restRight = rightOrder.filter((id) => restIdsSet.has(id));
```

Do not call `derangeAgainst` on remaining items. Remaining left order and remaining right order then stay subsequences of the stored initial orders.

Initial derange at exercise start stays: word and its definition should not start on the same row.

Do not extract shuffle / hash / derange helpers unless a focused remaining-order helper is clearly smaller than a source-level test. If extraction stays inside this view folder and is only the remaining-id filter, that is acceptable. Do not expand into a refactor.

## Risks

- After a match, a remaining word and its definition may compact onto the same row. That is the pre-bug layout and is accepted. Re-deranging remaining items to avoid same-row pairs is what caused the complaint.
- Compaction still moves unmatched cards upward when a pair leaves the top list. Manual checks must compare relative order of remaining items, not screen pixels.
- Lesson-mode seeded order must stay identical for teacher and student. The fix must not rebuild `sortOrderRef` on `correctIds` changes.
- Constructor preview uses the same view. Remaining order must stay stable there too.
- Guest catalog browse is untouched; opening a private lesson still needs an existing session. Manual QA uses a locally available match-word-word exercise, not the named private lessons.

## Workstreams

Owned paths do not overlap. Implement after this plan is approved. `ws1` and `ws2` may run in parallel. `ws2` registers the new test file even if `ws1` has not landed yet; automated tests that assert remaining-column behavior wait for `ws1`.

| id | Goal | Owned paths | Depends on | Acceptance |
|----|------|-------------|------------|------------|
| ws1 | Keep remaining match-word-word order after a correct pair | `src/app/editor/components/view/MatchWordWordExView/**` | — | Initial derange still runs when `sortOrderRef` is built; remaining left and right ids are only filtered from stored order; remaining path does not call `derangeAgainst` |
| ws2 | Cover remaining-order stability and register the test | `tests/matchWordWordKeepOrder.test.ts`, `package.json` | — | New test file exists, `npm test` includes it; tests assert remaining ids keep relative order after filtering a matched id, and (after ws1) that remaining-column construction no longer re-deranges |

`package.json` is owned only by `ws2`. `ws1` may add a tiny helper under `MatchWordWordExView/` if that is needed for the test; it must not edit `package.json` or `tests/`.

## Feature acceptance

End-to-end checks for the **whole** feature (used by `/accept`):

- [ ] Match-word-word starts with shuffled columns; a word and its definition are not on the same row at start
- [ ] Student view: match one correct pair; remaining left items keep the same relative order
- [ ] Student view: after that match, remaining right (definition) items keep the same relative order
- [ ] Further correct matches keep remaining relative order; matched pairs still appear in the bottom correct list
- [ ] Lesson-mode order stays stable across re-renders until the exercise identity changes (reset / new matches)
- [ ] Constructor preview of the same exercise also keeps remaining order after a correct pair
- [ ] `npm run lint` and `npm test` pass
- [ ] Non-regressions: incorrect pair still flashes and records the wrong answer; teacher hint on the matching card still works; match-word-image remaining chips still keep lifetime order; guest catalog browse is unchanged

## Next

- Wait for user approval of this plan
- Then continue in the same Agent chat: `/implement <wsid>` (parallel if paths do not overlap)
- `/feature-review`
- `/test-automated` + `/test-manual`
- Stop on blockers
- `/accept`
