# support-highlight-unscramble log — ws1

- workstream: ws1
- plan: `docs/agent/support-highlight-unscramble-plan.md`
- status: done

## Done

- Added a **Маркер** button immediately after **Перо** on the Holst left rail (`aria-label` and tooltip **Маркер**).
- Marker uses Excalidraw `freedraw` with `currentItemOpacity: 40`, stroke width at least 4, and default yellow `#ffe066`.
- Tracked local ink mode `pen` | `marker` so only the active ink tool looks selected while both use `freedraw`.
- Pen pick, Pen width/color changes, other `pickTool` / place-arm paths, and native **P** reset `currentItemOpacity` to 100 and switch ink mode back to `pen`.
- `BOARD_GRID_APP_STATE` now includes `currentItemOpacity: 100` so reloaded scenes start opaque.
- Optional Marker flyout for thickness (4 / 6 / 8) and highlighter colors. Native `.selected-shape-actions` stays hidden. TextFormatBar «Выделение» was not edited.
- Review fix: `leaveMarker` restores Pen stroke width/color only when Marker intent was active. Other leave paths only reset opacity when it is not 100 and keep the current shape/tool stroke. Native **P** after Marker still restores opaque Pen stroke.

## Files changed

- `src/app/board/components/holst/BoardLeftToolbar.tsx`
- `src/app/board/components/holst/BoardToolIcons.tsx`
- `src/app/board/components/holst/boardHolst.module.css`
- `src/app/board/utils/boardEditorDefaults.ts`
- `src/app/board/utils/boardInkMode.ts`

## Not done / blocked

-

## Notes for review / test

- Manual board check was not run here: implementer was told not to log in and not to open private lesson 52731. Manual QA should use a locally available board.
- Check: Marker sits next to Pen; Marker stroke over HTML lesson/exercise text stays readable; Pen button or native **P** then draws opaque ink.
- Check regression: change a shape stroke color, then Select / stickers / another tool — stroke should stay the chosen shape color when Marker was never used.
- Existing Marker strokes keep the opacity they were drawn with after switching tools. Only new strokes reset.
- `npx tsc --noEmit` reports a pre-existing `applyShapeStyle` appState typing error in `BoardLeftToolbar.tsx`; ws1 did not change that call.
- `next lint` on `boardEditorDefaults.ts` still reports pre-existing unused `_scrollX` / `_scrollY` / `_zoom` / grid vars.
