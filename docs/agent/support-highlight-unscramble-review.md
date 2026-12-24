# support-highlight-unscramble review

## Prerequisites

- [x] All required workstream logs present
- Plan: `docs/agent/support-highlight-unscramble-plan.md`
- Logs: `docs/agent/support-highlight-unscramble-log-ws1.md`, `docs/agent/support-highlight-unscramble-log-ws2.md`
- Re-review after ws1 was re-opened to fix the `leaveMarker` stroke reset.
- Review inspected owned diffs/files only. Unrelated dirty files on `main` (layout, header, i18n, video, first-load) are out of this slug.
- Did not log in. Did not open lesson 52731 / student 5632 / session 55836.

## Per workstream

| ws | Summary | Blockers | Test gaps |
|----|---------|----------|-----------|
| ws1 | Marker sits after Pen; aria/tooltip **Маркер**; `freedraw` + opacity 40 + width ≥4 + `#ffe066`; ink mode splits Pen vs Marker; `BOARD_GRID_APP_STATE.currentItemOpacity: 100`; TextFormatBar «Выделение» and hidden `.selected-shape-actions` untouched. Previous blocker is fixed: `leaveMarker()` restores Pen stroke only when Marker intent was active; other leave paths call `resetBoardInkOpacity` and keep the current shape/tool stroke. Native **P** after Marker still restores opaque Pen stroke. | none | Plan forbade ws1 tests. Manual board QA still required: Marker over HTML lesson text stays readable; Pen button and native **P** then draw opaque ink; eraser still removes marker ink; shape stroke color survives Select / stickers when Marker was never used. |
| ws2 | Empty `.gapDrop` keeps 96px / 112px min-width. Filled and incorrect slots set `min-width: 0` (including 640px). Mint `#a7f3d0` / red `#fee2e2` stay. `.sentenceBlock` matches True/False light border/radius/padding; last group has no extra gap; `overflow: visible`. `index.tsx` untouched. New test is listed in `npm test`. | none | Automated coverage is a CSS/view text contract, which matches the plan. Visual QA still needed: content-sized mint pills, wide empty drops, red incorrect pills hug the word, wrap leftovers stay inside the sentence group, constructor preview shows the same groups. |

## Cross-stream / integration

- Owned paths do not overlap. `package.json` is owned by ws2 and still lists `tests/unscrambleFilledSlotWidth.test.ts`. The same working tree also lists unrelated first-load tests; that is outside this slug.
- No shared runtime: board Marker and unscramble layout do not call each other. Constructor preview reuses `UnscrambleWordsExView`, so ws2 groups show there without a second stream.
- `mergeBoardEditorAppState` spreads saved `appState` then `BOARD_GRID_APP_STATE`, so reloaded scenes start at opacity 100. Existing Marker strokes keep the opacity they were drawn with.
- Native **P** is handled with a capture `keydown` plus `onChange` fallback so Marker intent does not survive a Pen shortcut. `boardLineTool` briefly toggles `freedraw` after line/arrow pick; those picks already call `leaveMarker`, so Marker intent should already be off. Still confirm on a local board that line finalize does not leave the next stroke translucent.
- Teacher hint overlay stays `absolute inset-0` on a `relative inline-flex` wrapper, so content-sized filled pills still have a hit target.
- Guest catalog, fill-gaps min-width, TextFormatBar highlight, native chrome hide, and mobile were not changed.

## Verdict

- ready_for_test

Blockers: 0

Previous blocker (ws1 board stroke reset) is resolved. `leaveMarker()` now restores Pen width/color only when `markerIntentRef` was true. `pickTool`, Select, stickers, and other non-Marker leave paths only force opacity 100.

## Next

- `/test-automated`, `/test-manual`, then `/accept`
- Manual QA must use a local board and a constructor / non-private `UNSCRAMBLE_WORDS` preview. Do not log in to the named private lesson.
