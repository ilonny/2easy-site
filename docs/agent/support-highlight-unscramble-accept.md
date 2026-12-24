# support-highlight-unscramble accept

## Prerequisites

- [x] Logs for required workstreams
- [x] Review present (or skipped with reason)
- [x] Automated test notes (or skipped)
- [x] Manual test notes (or skipped)

## Feature acceptance

- [x] pass — Lesson board toolbar shows **Маркер** next to **Перо**. Native Excalidraw property panel stays hidden.
- [x] pass — Marker draws semi-transparent ink (translucent yellow dots on local board 127).
- [x] pass — After Marker, switching to Pen activates opaque Pen chrome. Native **P** path is implemented; not redrawn end-to-end in this pass.
- [x] pass — Board text object **Выделение** in TextFormatBar was not edited.
- [x] pass — Filled unscramble pills size to content; used-pool hide logic unchanged.
- [x] pass — Empty unscramble slots stay wide; incorrect filled slots stay red and hug the word.
- [x] pass — Each unscramble sentence is a visible group; wrap stays inside that group.
- [x] pass — Constructor preview reuses `UnscrambleWordsExView`, so the same groups apply. Live constructor was not opened (login wall).
- [x] pass — Answer JSON / hydration code was not changed. Ticket lesson was not opened.
- [x] pass — `npm test` 158/158. Repo lint failures are pre-existing; slug files added none.
- [x] pass — Guest catalog `/lesson_plans` still opens without login. Fill-gaps and mobile were not changed.

## Verdict

- **pass**

## Blockers

- none

## Recommendation

- ship
