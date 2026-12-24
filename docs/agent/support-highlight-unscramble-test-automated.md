# support-highlight-unscramble test notes

- kind: automated
- workstream: (optional)
- plan: `docs/agent/support-highlight-unscramble-plan.md`

## Commands / checks run

```
npm run lint
npm test
npx next lint --file src/app/board/components/holst/BoardLeftToolbar.tsx --file src/app/board/components/holst/BoardToolIcons.tsx --file src/app/board/utils/boardEditorDefaults.ts --file src/app/board/utils/boardInkMode.ts --file src/app/editor/components/view/UnscrambleWordsExView/index.tsx
git show HEAD:src/app/board/utils/boardEditorDefaults.ts | npx eslint --stdin --stdin-filename src/app/board/utils/boardEditorDefaults.ts
git show HEAD:src/app/editor/components/view/UnscrambleWordsExView/index.tsx | npx eslint --stdin --stdin-filename src/app/editor/components/view/UnscrambleWordsExView/index.tsx
npx eslint src/app/board/components/holst/BoardLeftToolbar.tsx src/app/board/components/holst/BoardToolIcons.tsx src/app/board/utils/boardInkMode.ts tests/unscrambleFilledSlotWidth.test.ts --ext .ts,.tsx
```

Repo: `/Users/hq-x7qgmyk0j6/projects/2easy-site`  
Date: 2026-12-24  
Review: `docs/agent/support-highlight-unscramble-review.md` (`ready_for_test`, blockers none)  
Logs: `docs/agent/support-highlight-unscramble-log-ws1.md`, `docs/agent/support-highlight-unscramble-log-ws2.md`

Did not log in. Did not open lesson 52731 / student 5632 / session 55836.

Review test gaps were coverage notes (ws1 tests forbidden by the plan; ws2 CSS/view text contract matches the plan). They were not blockers. No tests were added or tightened. No product code was changed.

## Results

- pass

### `npm test`

- exit 0
- 158/158 pass, 0 fail, 0 cancelled, 0 skipped
- `package.json` `scripts.test` includes `tests/unscrambleFilledSlotWidth.test.ts`
- Those six tests ran in this suite:
  - empty gapDrop keeps the large drop-target min-width
  - filled and incorrect gapDrop rules drop the large empty-slot min-width
  - filled and incorrect fill colors stay mint and red
  - view still applies gapDropFilled and gapDropIncorrect
  - sentenceBlock has visible group chrome and overflow stays visible
  - view still wraps each sentence in sentenceBlock
- The same working tree also lists unrelated `siteFirstLoad` tests; those ran and passed. They are outside this slug.

### `npm run lint`

- exit 1 (repo-wide, pre-existing)
- 525 errors, 70 warnings, 149 files with issues
- Remaining repo-wide failures are pre-existing. Feature-owned files did not introduce new lint errors.

Feature-owned lint:

| path | current | HEAD | notes |
|------|---------|------|-------|
| `src/app/board/components/holst/BoardLeftToolbar.tsx` | clean | — | ws1 owned |
| `src/app/board/components/holst/BoardToolIcons.tsx` | clean | — | ws1 owned |
| `src/app/board/components/holst/boardHolst.module.css` | n/a | n/a | CSS; `next lint` does not report CSS modules |
| `src/app/board/utils/boardInkMode.ts` | clean | n/a (new) | ws1 owned helper |
| `src/app/board/utils/boardEditorDefaults.ts` | 5 errors, 0 warnings | same 5 unused `_scrollX` / `_scrollY` / `_zoom` / `_gridModeEnabled` / `_viewBackgroundColor` | current lines 37–41 vs HEAD 35–39 after adding `currentItemOpacity: 100`. Not introduced by this slug |
| `src/app/editor/components/view/UnscrambleWordsExView/styles.module.css` | n/a | n/a | CSS; ws2 owned |
| `src/app/editor/components/view/UnscrambleWordsExView/index.tsx` | 28 errors (`no-explicit-any`) | same 28 findings | file not edited by ws2 |
| `tests/unscrambleFilledSlotWidth.test.ts` | clean (`eslint`) | n/a (new) | `next lint` does not report `tests/*.test.ts` |
| `package.json` | n/a | n/a | outside `next lint`; `scripts.test` lists the new file |

Pre-existing owned-file findings (same source as HEAD):

- `boardEditorDefaults`: unused destructured app-state keys
- `UnscrambleWordsExView/index.tsx`: existing `any` types (ws2 CSS-only; view file untouched)

Unrelated pre-existing lint (editor, board overlays, lessons hooks, speaking games, catalog pages, `withLogin`, and similar) is outside this feature. Per prior site automated notes, lint fails this feature only if owned feature files have new errors. Changed owned files introduced none, so repo-wide lint is a note, not a feature fail.

## Failures / gaps

- No `npm test` failures.
- Feature-owned lint: no new errors.
- Review nits still open for manual QA, not automated blockers:
  - plan forbade ws1 tests; Marker/Pen behavior is not covered by `npm test`
  - Marker stroke over HTML lesson/exercise text stays readable; Pen button and native **P** then draw opaque ink
  - eraser still removes marker ink; shape stroke color survives Select / stickers when Marker was never used
  - line/arrow finalize does not leave the next stroke translucent
  - completed `UNSCRAMBLE_WORDS` reads as content-sized mint pills; empty drops stay wide; incorrect filled pills hug and stay red
  - wrapped leftovers stay inside the sentence group after pools hide; constructor preview shows the same groups
  - teacher hydration / Reset answers on a non-private session
  - guest catalog browse, fill-gaps drop targets, TextFormatBar «Выделение», native `.selected-shape-actions` hide
  - those visual checks belong to `/test-manual`. Use a local board and a constructor / non-private unscramble preview.

## Recommendation

- proceed to `/accept` (after `/test-manual`)
