# match-word-word-keep-order test notes

- kind: manual
- workstream: ws1 / ws2
- plan: `docs/agent/match-word-word-keep-order-plan.md`

## Commands / checks run

```
Browser: http://localhost:3001
Session: existing teacher session (no credentials entered)
Lessons used: /editor/53015, /lessons/53015, /lessons/93
Forbidden private lessons 41136, 42126, 45646 were not opened

Checks (relative remaining order, not pixels):
- match-word-word start shuffle; word and definition not on the same row
- after one correct pair, remaining left items keep relative order
- after that match, remaining definition items keep relative order
- further correct matches keep remaining relative order; matched pairs move to the bottom list
- lesson-mode order stays stable across language re-render and reload
- constructor preview remaining order after a correct pair
- non-regressions: incorrect pair flash, teacher hint, match-word-image remaining chips, catalog browse
```

Review: `docs/agent/match-word-word-keep-order-review.md` (`ready_for_test`, blockers none)  
Logs: `docs/agent/match-word-word-keep-order-log-ws1.md`, `docs/agent/match-word-word-keep-order-log-ws2.md`  
Automated: `docs/agent/match-word-word-keep-order-test-automated.md` (`pass`)

Compared remaining relative order after compaction. Cards still compact upward; matched pairs still leave the top list.

## Results

- pass

### Start shuffle / same-row

Lesson mode `/lessons/53015` start order was identical on two loads:

- Left: el abuelo, la abuela, el padre, la hermana, la madre, el hermano, el primo, la prima
- Right: male cousin, mother, sister, brother, female cousin, grandmother, grandfather, father
- No word and its definition shared a row.

Editor `/editor/53015` start (constructor shuffle, not lesson seed):

- Left: el primo, el hermano, el padre, el abuelo, la prima, la hermana, la madre, la abuela
- Right: brother, sister, female cousin, grandmother, mother, male cousin, father, grandfather
- No same-row pairs.

Constructor preview start:

- Left: el padre, el primo, la abuela, el abuelo, el hermano, la hermana, la prima, la madre
- Right: female cousin, sister, male cousin, brother, grandfather, father, mother, grandmother
- No same-row pairs.

### Remaining order after matches

Lesson mode, first correct pair `el abuelo` / `grandfather`:

- Remaining left: la abuela, el padre, la hermana, la madre, el hermano, el primo, la prima
- Remaining right: male cousin, mother, sister, brother, female cousin, grandmother, father
- Bottom list: el abuelo / grandfather
- After compaction, `la hermana` and `sister` landed on the same row; remaining definition order stayed a subsequence of the start order.

Lesson mode, second correct pair `la madre` / `mother`:

- Remaining left: la abuela, el padre, la hermana, el hermano, el primo, la prima
- Remaining right: male cousin, sister, brother, female cousin, grandmother, father
- Bottom list also kept the earlier correct pair.

Editor, first correct pair `la madre` / `mother`:

- Remaining left: el primo, el hermano, el padre, el abuelo, la prima, la hermana, la abuela
- Remaining right: brother, sister, female cousin, grandmother, male cousin, father, grandfather

Editor, second correct pair `el primo` / `male cousin`:

- Remaining left: el hermano, el padre, el abuelo, la prima, la hermana, la abuela
- Remaining right: brother, sister, female cousin, grandmother, father, grandfather
- Bottom list: la madre / mother and el primo / male cousin

Constructor preview, correct pair `la madre` / `mother`:

- Remaining left: el padre, el primo, la abuela, el abuelo, el hermano, la hermana, la prima
- Remaining right: female cousin, sister, male cousin, brother, grandfather, father, grandmother
- Bottom list: la madre / mother
- Closed without Save.

### Lesson-mode stability

After the two lesson-mode matches, switching UI language to English left remaining order unchanged. Reloading `/lessons/53015` restored the same seeded start order.

### Non-regressions

- Incorrect pair: `la hermana` / `brother` was recorded in the pink bottom list. `la madre` / `brother` flashed pink with a red border (`#FBE6E5` / `rgb(164, 41, 41)`). Remaining unmatched order did not reshuffle.
- Teacher hint: selecting a left card highlighted the matching definition (`mother` for `la madre`, `male cousin` for `el primo`) in lesson/editor view.
- Match-word-image on `/lessons/93`: start chips were Baggy jeans, Choker necklace, Low-rise jeans, Crop top, Flared pants, Cardigan, Short (mini) skirt. After dropping Cardigan, remaining chips stayed Baggy jeans, Choker necklace, Low-rise jeans, Crop top, Flared pants, Short (mini) skirt.
- Catalog: `/lesson_plans` listed 2EASY lessons. `B1 - B2+` filtered the list (GLOW UP IN 2027 and other B1 cards). Search `GLOW UP` left GLOW UP IN 2027. Unauthenticated `GET /lesson_plans` returned 200.

## Failures / gaps

- No product failures observed.
- Dedicated student-account play was not executed. Teacher lesson view asked to select a student to see answers; matching still worked on that teacher view.
- Logged-out guest catalog browse in the browser was not executed. Logout would have required forbidden credentials to restore the session. Logged-in catalog browse, level filter, and search were checked instead.
- Forbidden private lessons were not opened.

## Recommendation

- proceed to `/accept`
