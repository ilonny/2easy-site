# support-highlight-unscramble log — ws2

- workstream: ws2
- plan: `docs/agent/support-highlight-unscramble-plan.md`
- status: done

## Done

- Kept empty `.gapDrop` drop-target `min-width` (`min(96px, 29vw)` / `112px` at 640px).
- Reset `min-width` to `0` on `.gapDropFilled` and `.gapDropIncorrect` (including the 640px media query) so filled pills hug the word plus existing padding. Mint `#a7f3d0` and incorrect red stay. `.gapDrop` still has `max-width: 100%`.
- Turned `.sentenceBlock` into a light bordered group (radius, padding, small gap). Last group has no extra outer gap. Overflow stays visible for sticky pool chips.
- Left `index.tsx` unchanged: drag, scoring, shuffle, pool hide, answer JSON, and hydration are untouched. Constructor preview reuses this view.
- Added `tests/unscrambleFilledSlotWidth.test.ts` and registered it in `package.json` `npm test`.

## Files changed

- `src/app/editor/components/view/UnscrambleWordsExView/styles.module.css`
- `tests/unscrambleFilledSlotWidth.test.ts`
- `package.json`

## Not done / blocked

- None for this workstream. Visual check of a live lesson was not run here: no login, and private lesson 52731 was not opened.

## Notes for review / test

- Empty slots stay wide drop targets; only filled/incorrect pills shrink to content.
- Each sentence (pool + slots) is one `.sentenceBlock` group. A single-sentence exercise is one group, not stacked empty dividers.
- `npm test` passed, including the new unscramble CSS/view contract tests.
- `npm run lint` still reports pre-existing repo errors, including existing `any` types in `UnscrambleWordsExView/index.tsx`. This stream did not edit that file.
- Manual QA: completed `UNSCRAMBLE_WORDS` should read as content-sized mint pills; incorrect filled slots hug and stay red; wrapped leftovers (`every day`, `a couch`) stay inside the sentence group after pools hide. Use a local constructor preview or a non-private lesson.
