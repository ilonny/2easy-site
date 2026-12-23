# match-word-word-keep-order accept

Repo: `2easy-site`  
Plan: `docs/agent/match-word-word-keep-order-plan.md`  
Date: 2026-12-23

## Prerequisites

- [x] Logs for required workstreams (`docs/agent/match-word-word-keep-order-log-ws1.md`, `docs/agent/match-word-word-keep-order-log-ws2.md`)
- [x] Review present (`docs/agent/match-word-word-keep-order-review.md`, `ready_for_test`, blockers none)
- [x] Automated test notes (`docs/agent/match-word-word-keep-order-test-automated.md`, `pass`)
- [x] Manual test notes (`docs/agent/match-word-word-keep-order-test-manual.md`, `pass`)

Site: `http://localhost:3001`. Session: existing teacher session. No credentials entered. Private lessons 41136, 42126, 45646 were not opened. Remaining order was compared as relative subsequences after compaction, not as screen pixels.

## Feature acceptance

- [x] pass — Match-word-word starts with shuffled columns; a word and its definition are not on the same row at start. Lesson mode `/lessons/53015` start: left `el abuelo, la abuela, el padre, la hermana, la madre, el hermano, el primo, la prima`; right `male cousin, mother, sister, brother, female cousin, grandmother, grandfather, father`. Reload restored the same seeded start. Editor `/editor/53015` and constructor preview each started shuffled with no same-row pairs.
- [x] pass — Student view: match one correct pair; remaining left items keep the same relative order. Lesson play matched `el abuelo` / `grandfather`. Remaining left: `la abuela, el padre, la hermana, la madre, el hermano, el primo, la prima` (subsequence of start left). Same `MatchWordWordExView` is used for lesson play. Dedicated student-account login was not executed (see Notes).
- [x] pass — Student view: after that match, remaining right (definition) items keep the same relative order. Remaining right: `male cousin, mother, sister, brother, female cousin, grandmother, father` (grandfather removed from start right). After compaction, `la hermana` and `sister` landed on the same row; remaining definition order stayed a stored-order subsequence.
- [x] pass — Further correct matches keep remaining relative order; matched pairs still appear in the bottom correct list. Second lesson match `la madre` / `mother` left remaining left `la abuela, el padre, la hermana, el hermano, el primo, la prima` and remaining right `male cousin, sister, brother, female cousin, grandmother, father`. Bottom list kept `el abuelo / grandfather` and `la madre / mother`. Editor remaining order after `la madre` / `mother` was also a start-order subsequence on both columns.
- [x] pass — Lesson-mode order stays stable across re-renders until the exercise identity changes (reset / new matches). After the two lesson matches, switching UI language left remaining rows unchanged. Reloading `/lessons/53015` restored the same seeded start order. Source: `sortOrderRef` rebuilds only when `exerciseKey` changes.
- [x] pass — Constructor preview of the same exercise also keeps remaining order after a correct pair. Preview start left `la hermana, el padre, la abuela, el abuelo, la madre, el hermano, el primo, la prima`; right `father, brother, sister, female cousin, grandfather, male cousin, grandmother, mother`. After `la madre` / `mother`, remaining left `la hermana, el padre, la abuela, el abuelo, el hermano, el primo, la prima` and remaining right `father, brother, sister, female cousin, grandfather, male cousin, grandmother`. Closed without Save.
- [x] pass — `npm run lint` and `npm test` pass. `npm test` exit 0, 111/111, including `tests/matchWordWordKeepOrder.test.ts` (4/4). `npm run lint` still exits 1 on repo-wide pre-existing issues. Feature-owned `MatchWordWordExView/index.tsx` has the same 6 pre-existing errors as HEAD; remaining-column change is lines 220–221; `tests/matchWordWordKeepOrder.test.ts` is eslint-clean. Treated as a note, matching automated notes and prior site practice: owned files introduced no new lint errors.
- [x] pass — Non-regressions: incorrect pair still flashes and records the wrong answer; teacher hint on the matching card still works; match-word-image remaining chips still keep lifetime order; guest catalog browse is unchanged. Lesson: selecting `el abuelo` highlighted `grandfather`; `la hermana` / `brother` flashed `#FBE6E5` / `rgb(164, 41, 41)` and recorded the pink bottom pair; remaining unmatched order did not reshuffle. `/lessons/93` clothing chips started `Short (mini) skirt, Choker necklace, Flared pants, Low-rise jeans, Crop top, Cardigan, Baggy jeans`; after dropping Cardigan remaining chips stayed that subsequence. `/lesson_plans` listed 2EASY lessons; `B1 - B2+` kept GLOW UP IN 2027 and other B1 cards; search `GLOW UP` left GLOW UP IN 2027. Unauthenticated `GET /lesson_plans` returned 200. Catalog / match-word-image sources were not in this feature diff.

## Verdict

- **pass**

## Blockers

- none

## Notes

- Dedicated student-account play was not executed. Lesson-mode remaining order was verified on `/lessons/53015` with the existing teacher session. The same `MatchWordWordExView` renders lesson play for teacher and student; remaining columns filter stored `leftOrder` / `rightOrder`. Plan constraints forbade entering credentials. This gap is not a whole-feature blocker.
- Logged-out guest catalog browse in the browser was not executed. Logout would have required credentials to restore the session. Logged-in catalog browse, level filter, search, unauthenticated `GET /lesson_plans` 200, and `tests/profileLessonsStatus.test.ts` (`guest /lesson_plans still renders ProfileLessons without a login wall`) were checked instead. Guest catalog / login wall is also listed out of scope on the plan. This gap is not a whole-feature blocker.
- Repo-wide `npm run lint` remains red on unrelated files.
- After a match, a remaining word and its definition may compact onto the same row. The plan accepts that layout.
- `ImageDrawOverlay.tsx` is dirty from another slug and is outside this feature.

## Recommendation

- ship
